import express, { Request, Response } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import cron from 'node-cron';

// Import services
import { RedisManager } from './config/redis';
import { WebSocketManager } from './services/websocketManager';
import { ExternalDataFetcher } from './services/externalDataFetcher';
import { DataTransformer } from './services/dataTransformer';
import { DataSyncScheduler } from './services/dataSyncScheduler';
import { CacheManager } from './services/cacheManager';
import { CacheWarmer } from './services/cacheWarmer';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3001",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3004;

// Initialize services
let redisManager: RedisManager;
let wsManager: WebSocketManager;
let dataFetcher: ExternalDataFetcher;
let dataTransformer: DataTransformer;
let syncScheduler: DataSyncScheduler;
let cacheManager: CacheManager;
let cacheWarmer: CacheWarmer;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', async (req: Request, res: Response) => {
  try {
    const redisConnected = redisManager ? true : false;
    const wsStats = wsManager ? wsManager.getStats() : null;
    const cacheStats = cacheManager ? await cacheManager.getCacheStats() : null;
    
    res.json({ 
      status: 'healthy', 
      service: 'realtime-service',
      timestamp: new Date().toISOString(),
      services: {
        redis: redisConnected,
        websocket: wsStats,
        cache: cacheStats
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// API Routes
app.get('/api/realtime/status', (req: Request, res: Response) => {
  if (!wsManager) {
    return res.status(503).json({ error: 'WebSocket manager not initialized' });
  }
  
  const stats = wsManager.getStats();
  res.json({
    message: 'Real-time service is running',
    ...stats
  });
});

app.get('/api/realtime/jobs', async (req: Request, res: Response) => {
  if (!syncScheduler) {
    return res.status(503).json({ error: 'Sync scheduler not initialized' });
  }
  
  try {
    const jobs = syncScheduler.getAllJobs();
    res.json({ jobs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

app.post('/api/realtime/jobs/:jobId/run', async (req: Request, res: Response) => {
  if (!syncScheduler) {
    return res.status(503).json({ error: 'Sync scheduler not initialized' });
  }
  
  try {
    const { jobId } = req.params;
    const result = await syncScheduler.forceRunJob(jobId);
    res.json({ result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to run job' });
  }
});

app.get('/api/realtime/cache/stats', async (req: Request, res: Response) => {
  if (!cacheManager) {
    return res.status(503).json({ error: 'Cache manager not initialized' });
  }
  
  try {
    const stats = await cacheManager.getDetailedStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cache stats' });
  }
});

app.post('/api/realtime/cache/warmup', async (req: Request, res: Response) => {
  if (!cacheWarmer) {
    return res.status(503).json({ error: 'Cache warmer not initialized' });
  }
  
  try {
    const { objectIds } = req.body;
    const result = await cacheWarmer.forceWarmup(objectIds);
    res.json({ result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to warm cache' });
  }
});

app.get('/api/realtime/sources/health', async (req: Request, res: Response) => {
  if (!dataFetcher) {
    return res.status(503).json({ error: 'Data fetcher not initialized' });
  }
  
  try {
    const health = await dataFetcher.checkDataSourcesHealth();
    res.json(health);
  } catch (error) {
    res.status(500).json({ error: 'Failed to check data sources health' });
  }
});

// Initialize all services
async function initializeServices() {
  try {
    console.log('Initializing real-time service...');
    
    // Initialize Redis
    redisManager = new RedisManager();
    await redisManager.connect();
    console.log('✅ Redis connected');
    
    // Initialize cache manager
    cacheManager = new CacheManager(redisManager);
    console.log('✅ Cache manager initialized');
    
    // Initialize data services
    dataFetcher = new ExternalDataFetcher();
    dataTransformer = new DataTransformer();
    console.log('✅ Data services initialized');
    
    // Initialize WebSocket manager
    wsManager = new WebSocketManager(io, redisManager);
    console.log('✅ WebSocket manager initialized');
    
    // Initialize sync scheduler
    syncScheduler = new DataSyncScheduler(redisManager, dataFetcher, dataTransformer, wsManager);
    console.log('✅ Sync scheduler initialized');
    
    // Initialize cache warmer
    cacheWarmer = new CacheWarmer(redisManager, cacheManager);
    await cacheWarmer.startScheduledWarmup();
    console.log('✅ Cache warmer initialized');
    
    // Setup periodic health checks
    cron.schedule('*/5 * * * *', async () => {
      try {
        const health = await dataFetcher.checkDataSourcesHealth();
        console.log('Data sources health check:', health);
      } catch (error) {
        console.error('Health check failed:', error);
      }
    });
    
    console.log('🚀 Real-time service fully initialized');
  } catch (error) {
    console.error('Failed to initialize services:', error);
    process.exit(1);
  }
}

// Graceful shutdown
async function shutdown() {
  console.log('Shutting down real-time service...');
  
  try {
    if (syncScheduler) {
      await syncScheduler.shutdown();
    }
    
    if (cacheWarmer) {
      await cacheWarmer.shutdown();
    }
    
    if (cacheManager) {
      await cacheManager.shutdown();
    }
    
    if (wsManager) {
      await wsManager.shutdown();
    }
    
    if (redisManager) {
      await redisManager.disconnect();
    }
    
    server.close(() => {
      console.log('✅ Real-time service shutdown complete');
      process.exit(0);
    });
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  shutdown();
});

// Start server
async function startServer() {
  await initializeServices();
  
  server.listen(PORT, () => {
    console.log(`🌐 Real-time service running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`📈 Status: http://localhost:${PORT}/api/realtime/status`);
  });
}

// Start the server
startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

export default app;