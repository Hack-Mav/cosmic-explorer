import { Server } from 'socket.io';
import { createServer } from 'http';
import { io as ClientIO, Socket as ClientSocket } from 'socket.io-client';
import { WebSocketManager } from '../../src/services/websocketManager';
import { RedisManager } from '../../src/config/redis';
import { Position, CelestialObject } from '@cosmic-explorer/types';

describe('WebSocket Performance Tests', () => {
  let server: any;
  let io: Server;
  let wsManager: WebSocketManager;
  let redis: RedisManager;
  let clients: ClientSocket[] = [];
  const TEST_PORT = 3005;

  beforeAll(async () => {
    // Setup test server
    server = createServer();
    io = new Server(server);
    
    // Setup Redis (mock for testing)
    redis = new RedisManager();
    await redis.connect();
    
    // Setup WebSocket manager
    wsManager = new WebSocketManager(io, redis);
    
    // Start server
    await new Promise<void>((resolve) => {
      server.listen(TEST_PORT, resolve);
    });
  });

  afterAll(async () => {
    // Disconnect all clients
    for (const client of clients) {
      client.disconnect();
    }
    clients = [];
    
    // Shutdown services
    await wsManager.shutdown();
    await redis.disconnect();
    
    // Close server
    await new Promise<void>((resolve) => {
      server.close(resolve);
    });
  });

  describe('Connection Handling Under Load', () => {
    test('should handle 100 concurrent connections', async () => {
      const connectionCount = 100;
      const connectionPromises: Promise<ClientSocket>[] = [];
      
      // Create connection promises
      for (let i = 0; i < connectionCount; i++) {
        connectionPromises.push(createTestClient(i));
      }
      
      // Measure connection time
      const startTime = Date.now();
      const newClients = await Promise.all(connectionPromises);
      const connectionTime = Date.now() - startTime;
      
      // Add to clients array for cleanup
      clients.push(...newClients);
      
      // Verify all connections successful
      expect(newClients.length).toBe(connectionCount);
      
      // Check connection performance (should be under 5 seconds for 100 connections)
      expect(connectionTime).toBeLessThan(5000);
      
      // Verify server stats
      const stats = wsManager.getStats();
      expect(stats.connectedClients).toBe(connectionCount);
      
      console.log(`Connected ${connectionCount} clients in ${connectionTime}ms`);
    }, 10000);

    test('should handle rapid connect/disconnect cycles', async () => {
      const cycles = 10;
      const clientsPerCycle = 20;
      
      for (let cycle = 0; cycle < cycles; cycle++) {
        const cycleClients: ClientSocket[] = [];
        
        // Connect clients
        for (let i = 0; i < clientsPerCycle; i++) {
          const client = await createTestClient(cycle * clientsPerCycle + i);
          cycleClients.push(client);
        }
        
        // Wait a moment
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Disconnect clients
        for (const client of cycleClients) {
          client.disconnect();
        }
        
        // Wait for disconnections to process
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // Verify no memory leaks (all clients disconnected)
      const stats = wsManager.getStats();
      expect(stats.connectedClients).toBe(0);
      
      console.log(`Completed ${cycles} connect/disconnect cycles`);
    }, 15000);

    test('should handle authentication under load', async () => {
      const authClientCount = 50;
      const authPromises: Promise<boolean>[] = [];
      
      for (let i = 0; i < authClientCount; i++) {
        authPromises.push(createAuthenticatedClient(i));
      }
      
      const startTime = Date.now();
      const authResults = await Promise.all(authPromises);
      const authTime = Date.now() - startTime;
      
      // Verify all authentications successful
      const successfulAuths = authResults.filter(result => result).length;
      expect(successfulAuths).toBe(authClientCount);
      
      // Auth should be fast (under 2 seconds for 50 clients)
      expect(authTime).toBeLessThan(2000);
      
      console.log(`Authenticated ${authClientCount} clients in ${authTime}ms`);
    }, 10000);
  });

  describe('Message Broadcasting Performance', () => {
    test('should broadcast position updates efficiently', async () => {
      const clientCount = 50;
      const updateCount = 100;
      
      // Create test clients
      const testClients: ClientSocket[] = [];
      for (let i = 0; i < clientCount; i++) {
        const client = await createTestClient(i);
        testClients.push(client);
      }
      
      // Subscribe all clients to test object
      for (const client of testClients) {
        await subscribeToObject(client, 'test-object-1');
      }
      
      // Setup message counters
      const messageCounts = new Map<ClientSocket, number>();
      for (const client of testClients) {
        messageCounts.set(client, 0);
        client.on('position_update', () => {
          const count = messageCounts.get(client) || 0;
          messageCounts.set(client, count + 1);
        });
      }
      
      // Broadcast position updates
      const startTime = Date.now();
      for (let i = 0; i < updateCount; i++) {
        const position = createTestPosition('test-object-1', i);
        await wsManager.broadcastPositionUpdate(position);
      }
      
      // Wait for all messages to be delivered
      await new Promise(resolve => setTimeout(resolve, 1000));
      const broadcastTime = Date.now() - startTime;
      
      // Verify all clients received all updates
      for (const [client, count] of messageCounts) {
        expect(count).toBe(updateCount);
      }
      
      // Broadcasting should be efficient (under 1 second for 100 updates to 50 clients)
      expect(broadcastTime).toBeLessThan(1000);
      
      // Cleanup
      for (const client of testClients) {
        client.disconnect();
      }
      
      console.log(`Broadcast ${updateCount} updates to ${clientCount} clients in ${broadcastTime}ms`);
    }, 15000);

    test('should handle bulk subscriptions efficiently', async () => {
      const clientCount = 20;
      const objectsPerClient = 50;
      
      // Create test clients
      const testClients: ClientSocket[] = [];
      for (let i = 0; i < clientCount; i++) {
        const client = await createTestClient(i);
        testClients.push(client);
      }
      
      // Subscribe each client to multiple objects
      const startTime = Date.now();
      const subscriptionPromises: Promise<void>[] = [];
      
      for (let clientIndex = 0; clientIndex < testClients.length; clientIndex++) {
        const client = testClients[clientIndex];
        const objectIds = Array.from({ length: objectsPerClient }, (_, i) => `bulk-object-${clientIndex}-${i}`);
        
        subscriptionPromises.push(
          new Promise<void>((resolve) => {
            client.emit('subscribe_bulk', { objectIds });
            setTimeout(resolve, 100); // Small delay to prevent overwhelming
          })
        );
      }
      
      await Promise.all(subscriptionPromises);
      const subscriptionTime = Date.now() - startTime;
      
      // Verify subscriptions
      const stats = wsManager.getStats();
      expect(stats.totalSubscriptions).toBe(clientCount * objectsPerClient);
      
      // Subscriptions should be fast (under 2 seconds for 1000 total subscriptions)
      expect(subscriptionTime).toBeLessThan(2000);
      
      // Cleanup
      for (const client of testClients) {
        client.disconnect();
      }
      
      console.log(`Processed ${clientCount * objectsPerClient} subscriptions in ${subscriptionTime}ms`);
    }, 10000);
  });

  describe('Rate Limiting Performance', () => {
    test('should enforce rate limits without blocking legitimate traffic', async () => {
      const clientCount = 10;
      const requestsPerClient = 20;
      
      // Create test clients
      const testClients: ClientSocket[] = [];
      for (let i = 0; i < clientCount; i++) {
        const client = await createTestClient(i);
        testClients.push(client);
      }
      
      // Track rate limit responses
      const rateLimitCounts = new Map<ClientSocket, number>();
      const successfulRequests = new Map<ClientSocket, number>();
      
      for (const client of testClients) {
        rateLimitCounts.set(client, 0);
        successfulRequests.set(client, 0);
        
        client.on('rate_limit', () => {
          const count = rateLimitCounts.get(client) || 0;
          rateLimitCounts.set(client, count + 1);
        });
        
        client.on('subscribed', () => {
          const count = successfulRequests.get(client) || 0;
          successfulRequests.set(client, count + 1);
        });
      }
      
      // Make rapid subscription requests
      const startTime = Date.now();
      for (const client of testClients) {
        for (let i = 0; i < requestsPerClient; i++) {
          client.emit('subscribe', { objectId: `rate-limit-test-${i}` });
        }
      }
      
      // Wait for rate limiting to take effect
      await new Promise(resolve => setTimeout(resolve, 2000));
      const testTime = Date.now() - startTime;
      
      // Verify rate limiting is working
      let totalRateLimits = 0;
      let totalSuccessful = 0;
      
      for (const [client, count] of rateLimitCounts) {
        totalRateLimits += count;
      }
      
      for (const [client, count] of successfulRequests) {
        totalSuccessful += count;
      }
      
      // Some requests should be rate limited
      expect(totalRateLimits).toBeGreaterThan(0);
      // But not all requests should be blocked
      expect(totalSuccessful).toBeGreaterThan(0);
      
      // Rate limiting should not significantly impact performance
      expect(testTime).toBeLessThan(3000);
      
      // Cleanup
      for (const client of testClients) {
        client.disconnect();
      }
      
      console.log(`Rate limiting test: ${totalSuccessful} successful, ${totalRateLimits} rate limited in ${testTime}ms`);
    }, 10000);
  });

  describe('Memory and Resource Management', () => {
    test('should not leak memory during extended operation', async () => {
      const iterations = 5;
      const clientsPerIteration = 20;
      
      for (let iteration = 0; iteration < iterations; iteration++) {
        const iterationClients: ClientSocket[] = [];
        
        // Create clients
        for (let i = 0; i < clientsPerIteration; i++) {
          const client = await createTestClient(iteration * clientsPerIteration + i);
          iterationClients.push(client);
        }
        
        // Subscribe to objects
        for (const client of iterationClients) {
          await subscribeToObject(client, `memory-test-${iteration}`);
        }
        
        // Send some messages
        for (let i = 0; i < 10; i++) {
          const position = createTestPosition(`memory-test-${iteration}`, i);
          await wsManager.broadcastPositionUpdate(position);
        }
        
        // Wait a moment
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Disconnect all clients
        for (const client of iterationClients) {
          client.disconnect();
        }
        
        // Wait for cleanup
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Verify cleanup
        const stats = wsManager.getStats();
        if (iteration === iterations - 1) {
          // After final iteration, should be clean
          expect(stats.connectedClients).toBe(0);
        }
      }
      
      console.log(`Memory leak test completed with ${iterations} iterations`);
    }, 30000);

    test('should handle large numbers of subscriptions efficiently', async () => {
      const clientCount = 30;
      const subscriptionsPerClient = 100;
      
      // Create test clients
      const testClients: ClientSocket[] = [];
      for (let i = 0; i < clientCount; i++) {
        const client = await createTestClient(i);
        testClients.push(client);
      }
      
      // Subscribe to many objects
      const startTime = Date.now();
      for (const client of testClients) {
        for (let i = 0; i < subscriptionsPerClient; i++) {
          await subscribeToObject(client, `large-subscription-${i}`);
        }
      }
      const subscriptionTime = Date.now() - startTime;
      
      // Verify all subscriptions created
      const stats = wsManager.getStats();
      expect(stats.totalSubscriptions).toBe(clientCount * subscriptionsPerClient);
      
      // Test broadcasting to many subscribers
      const broadcastStartTime = Date.now();
      const position = createTestPosition('large-subscription-0', 0);
      await wsManager.broadcastPositionUpdate(position);
      const broadcastTime = Date.now() - broadcastStartTime;
      
      // Broadcasting should remain efficient even with many subscribers
      expect(broadcastTime).toBeLessThan(1000);
      
      // Cleanup
      for (const client of testClients) {
        client.disconnect();
      }
      
      console.log(`Handled ${clientCount * subscriptionsPerClient} subscriptions in ${subscriptionTime}ms, broadcast in ${broadcastTime}ms`);
    }, 20000);
  });
});

// Helper functions
async function createTestClient(id: number): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const client = ClientIO(`http://localhost:${TEST_PORT}`, {
      auth: {
        token: `test-token-${id}`
      }
    });
    
    client.on('connect', () => resolve(client));
    client.on('connect_error', reject);
    
    // Timeout after 5 seconds
    setTimeout(() => reject(new Error('Connection timeout')), 5000);
  });
}

async function createAuthenticatedClient(id: number): Promise<boolean> {
  return new Promise((resolve) => {
    const client = ClientIO(`http://localhost:${TEST_PORT}`, {
      auth: {
        token: `valid-auth-token-${id}`
      }
    });
    
    let authenticated = false;
    
    client.on('connect', () => {
      authenticated = true;
      client.disconnect();
      resolve(true);
    });
    
    client.on('connect_error', () => {
      resolve(false);
    });
    
    setTimeout(() => {
      if (!authenticated) {
        client.disconnect();
        resolve(false);
      }
    }, 2000);
  });
}

async function subscribeToObject(client: ClientSocket, objectId: string): Promise<void> {
  return new Promise((resolve) => {
    client.emit('subscribe', { objectId });
    client.on('subscribed', () => resolve());
    setTimeout(resolve, 1000); // Timeout after 1 second
  });
}

function createTestPosition(objectId: string, index: number): Position {
  return {
    objectId,
    coordinates: {
      rightAscension: (index * 10) % 360,
      declination: (index * 5 - 90) % 180,
      distance: 10 + (index % 100)
    },
    timestamp: new Date(),
    velocity: {
      x: Math.random() * 0.1,
      y: Math.random() * 0.1,
      z: Math.random() * 0.1
    }
  };
}
