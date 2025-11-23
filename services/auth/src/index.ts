import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { DatabaseConfig } from './config/database';
import { authRoutes } from './routes/authRoutes';
import { rbacRoutes } from './routes/rbacRoutes';
import { profileRoutes } from './routes/profileRoutes';
import { ApiResponse } from '@cosmic-explorer/types';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'auth-service',
    timestamp: new Date().toISOString() 
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/rbac', rbacRoutes);
app.use('/api/profile', profileRoutes);

// 404 handler
app.use('*', (req, res) => {
  const response: ApiResponse = {
    success: false,
    data: null,
    message: 'Endpoint not found',
    timestamp: new Date().toISOString()
  };
  res.status(404).json(response);
});

// Global error handler
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', error);
  
  const response: ApiResponse = {
    success: false,
    data: null,
    message: 'Internal server error',
    timestamp: new Date().toISOString()
  };
  
  res.status(500).json(response);
});

// Initialize database connections and start server
async function startServer() {
  try {
    // Initialize database connections
    await DatabaseConfig.initializeNeo4j();
    await DatabaseConfig.initializeRedis();
    
    console.log('Database connections established');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`Auth service running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await DatabaseConfig.closeConnections();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await DatabaseConfig.closeConnections();
  process.exit(0);
});

startServer();

export default app;