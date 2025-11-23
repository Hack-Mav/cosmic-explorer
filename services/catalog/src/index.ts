import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { DatabaseConfig } from './config/database';
import catalogRoutes from './routes/catalogRoutes';
import searchRoutes from './routes/searchRoutes';
import syncRoutes from './routes/syncRoutes';
import { errorHandler } from './middleware/errorHandler';
import { ExternalDataService } from './services/externalDataService';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'catalog-service',
    timestamp: new Date().toISOString() 
  });
});

// API routes
app.use('/api/catalog', catalogRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/sync', syncRoutes);

// Error handling middleware
app.use(errorHandler);

// Initialize database and start server
const startServer = async () => {
  try {
    // Initialize Neo4j connection
    await DatabaseConfig.initializeNeo4j();
    
    // Initialize Redis connection (optional - service will work without it)
    try {
      await DatabaseConfig.initializeRedis();
      console.log('Database connections initialized (Neo4j + Redis)');
    } catch (redisError) {
      console.warn('Redis connection failed, continuing without cache:', redisError);
      console.log('Database connections initialized (Neo4j only)');
    }

    // Initialize external data service and schedule auto-refresh
    const autoRefreshEnabled = process.env.AUTO_REFRESH_ENABLED === 'true';
    const refreshInterval = parseInt(process.env.REFRESH_INTERVAL_MINUTES || '60');
    
    if (autoRefreshEnabled) {
      const externalDataService = new ExternalDataService();
      externalDataService.scheduleAutoRefresh(refreshInterval);
      console.log(`Auto-refresh enabled: syncing every ${refreshInterval} minutes`);
    }

    // Start server
    app.listen(PORT, () => {
      console.log(`Catalog service running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing connections...');
  await DatabaseConfig.closeConnections();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing connections...');
  await DatabaseConfig.closeConnections();
  process.exit(0);
});

// Start the server
startServer();

export default app;