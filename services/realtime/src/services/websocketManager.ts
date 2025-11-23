import { Server, Socket } from 'socket.io';
import { RedisManager } from '../config/redis';
import { RateLimiter } from '../middleware/rateLimiter';
import { SocketAuthenticator, AuthenticatedSocket } from '../middleware/auth';
import { Position, Coordinates } from '@cosmic-explorer/types';

interface ClientSubscription {
  objectId: string;
  lastUpdate: number;
}

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  subscriptions: Set<string>;
}

export class WebSocketManager {
  private io: Server;
  private redis: RedisManager;
  private rateLimiter: RateLimiter;
  private authenticator: SocketAuthenticator;
  private connectedClients: Map<string, AuthenticatedSocket> = new Map();
  private objectSubscriptions: Map<string, Set<string>> = new Map();

  constructor(io: Server, redis: RedisManager) {
    this.io = io;
    this.redis = redis;
    this.authenticator = new SocketAuthenticator();
    this.rateLimiter = new RateLimiter(
      {
        windowMs: 60000, // 1 minute
        maxRequests: 100, // 100 requests per minute
        keyGenerator: (socket) => `socket_rate:${socket.userId || socket.handshake.address}`
      },
      redis
    );
    
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware(): void {
    // Authentication middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      await this.authenticator.authenticate(socket, next);
    });

    // Rate limiting middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      const rateLimitResult = await this.rateLimiter.isAllowed(socket);
      
      if (!rateLimitResult.allowed) {
        return next(new Error('Rate limit exceeded'));
      }
      
      socket.emit('rate_limit', {
        remaining: rateLimitResult.remaining,
        resetTime: rateLimitResult.resetTime
      });
      
      next();
    });
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      this.handleConnection(socket);
    });
  }

  private handleConnection(socket: AuthenticatedSocket): void {
    console.log(`Client connected: ${socket.id}, User: ${socket.userId}, Role: ${socket.userRole}`);
    
    // Initialize client state
    socket.subscriptions = new Set();
    this.connectedClients.set(socket.id, socket);

    // Send initial connection info
    socket.emit('connected', {
      clientId: socket.id,
      userId: socket.userId,
      role: socket.userRole,
      timestamp: new Date().toISOString()
    });

    // Setup event handlers for this socket
    this.setupSocketEventHandlers(socket);
  }

  private setupSocketEventHandlers(socket: AuthenticatedSocket): void {
    // Subscribe to object position updates
    socket.on('subscribe', async (data: { objectId: string }) => {
      await this.handleSubscription(socket, data.objectId);
    });

    // Unsubscribe from object position updates
    socket.on('unsubscribe', async (data: { objectId: string }) => {
      await this.handleUnsubscription(socket, data.objectId);
    });

    // Subscribe to multiple objects
    socket.on('subscribe_bulk', async (data: { objectIds: string[] }) => {
      for (const objectId of data.objectIds) {
        await this.handleSubscription(socket, objectId);
      }
    });

    // Get current subscriptions
    socket.on('get_subscriptions', () => {
      socket.emit('subscriptions', {
        objectIds: Array.from(socket.subscriptions),
        count: socket.subscriptions.size
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      this.handleDisconnection(socket);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  }

  private async handleSubscription(socket: AuthenticatedSocket, objectId: string): Promise<void> {
    if (!socket.subscriptions.has(objectId)) {
      socket.subscriptions.add(objectId);
      
      // Add to object subscription mapping
      if (!this.objectSubscriptions.has(objectId)) {
        this.objectSubscriptions.set(objectId, new Set());
      }
      this.objectSubscriptions.get(objectId)!.add(socket.id);

      // Send current cached position if available
      const cachedPosition = await this.redis.get<Position>(`position:${objectId}`);
      if (cachedPosition) {
        socket.emit('position_update', cachedPosition);
      }

      console.log(`Client ${socket.id} subscribed to object ${objectId}`);
      socket.emit('subscribed', { objectId });
    }
  }

  private async handleUnsubscription(socket: AuthenticatedSocket, objectId: string): Promise<void> {
    if (socket.subscriptions.has(objectId)) {
      socket.subscriptions.delete(objectId);
      
      // Remove from object subscription mapping
      const subscribers = this.objectSubscriptions.get(objectId);
      if (subscribers) {
        subscribers.delete(socket.id);
        if (subscribers.size === 0) {
          this.objectSubscriptions.delete(objectId);
        }
      }

      console.log(`Client ${socket.id} unsubscribed from object ${objectId}`);
      socket.emit('unsubscribed', { objectId });
    }
  }

  private handleDisconnection(socket: AuthenticatedSocket): void {
    console.log(`Client disconnected: ${socket.id}`);
    
    // Clean up subscriptions
    for (const objectId of socket.subscriptions) {
      const subscribers = this.objectSubscriptions.get(objectId);
      if (subscribers) {
        subscribers.delete(socket.id);
        if (subscribers.size === 0) {
          this.objectSubscriptions.delete(objectId);
        }
      }
    }
    
    this.connectedClients.delete(socket.id);
  }

  // Broadcast position update to subscribed clients
  async broadcastPositionUpdate(position: Position): Promise<void> {
    const subscribers = this.objectSubscriptions.get(position.objectId);
    
    if (subscribers && subscribers.size > 0) {
      // Cache the position
      await this.redis.set(`position:${position.objectId}`, position, 300); // 5 minutes TTL
      
      // Broadcast to all subscribed clients
      for (const socketId of subscribers) {
        const socket = this.connectedClients.get(socketId);
        if (socket && socket.connected) {
          socket.emit('position_update', position);
        }
      }
      
      console.log(`Broadcasted position update for ${position.objectId} to ${subscribers.size} clients`);
    }
  }

  // Get connection statistics
  getStats(): {
    connectedClients: number;
    totalSubscriptions: number;
    objectSubscriptions: Record<string, number>;
  } {
    const objectSubscriptions: Record<string, number> = {};
    for (const [objectId, subscribers] of this.objectSubscriptions) {
      objectSubscriptions[objectId] = subscribers.size;
    }

    let totalSubscriptions = 0;
    for (const socket of this.connectedClients.values()) {
      totalSubscriptions += socket.subscriptions.size;
    }

    return {
      connectedClients: this.connectedClients.size,
      totalSubscriptions,
      objectSubscriptions
    };
  }

  // Broadcast system message to all connected clients
  broadcastSystemMessage(message: string, type: 'info' | 'warning' | 'error' = 'info'): void {
    this.io.emit('system_message', {
      message,
      type,
      timestamp: new Date().toISOString()
    });
  }

  // Graceful shutdown
  async shutdown(): Promise<void> {
    console.log('Shutting down WebSocket manager...');
    
    // Notify all clients of impending shutdown
    this.broadcastSystemMessage('Server is shutting down for maintenance', 'warning');
    
    // Close all connections
    this.io.close();
    
    // Clear all mappings
    this.connectedClients.clear();
    this.objectSubscriptions.clear();
    
    console.log('WebSocket manager shutdown complete');
  }
}
