import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ApolloServer } from 'apollo-server-express';
import swaggerUi from 'swagger-ui-express';
import dotenv from 'dotenv';

import { DatabaseConfig } from './config/database';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { specs } from './docs/openapi';
import exportRoutes from './routes/exportRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import { authenticateToken } from './middleware/auth';
import { apiRateLimit, graphqlRateLimit } from './middleware/rateLimiter';
import { trackApiUsage } from './middleware/analytics';

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3005;

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"]
      }
    }
  }));

  // CORS configuration
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true
  }));

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Analytics tracking middleware
  app.use(trackApiUsage);

  // General API rate limiting
  app.use('/api', apiRateLimit);

  // Initialize databases
  try {
    await DatabaseConfig.initializeNeo4j();
    await DatabaseConfig.initializeRedis();
    console.log('Database connections established');
  } catch (error) {
    console.error('Failed to initialize databases:', error);
    process.exit(1);
  }

  // GraphQL context function
  const getGraphQLContext = ({ req }: { req: express.Request }) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    
    let user = null;
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        user = jwt.verify(token, process.env.JWT_SECRET);
      } catch (error) {
        // Invalid token, user remains null
      }
    }
    
    return { user };
  };

  // Create Apollo Server
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    context: getGraphQLContext,
    introspection: process.env.NODE_ENV !== 'production'
  });

  await apolloServer.start();

  // Apply GraphQL rate limiting
  app.use('/graphql', graphqlRateLimit);

  // Apply GraphQL middleware
  apolloServer.applyMiddleware({ 
    app: app as any, 
    path: '/graphql',
    cors: false // We handle CORS above
  });

  // API Documentation
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Cosmic Explorer Export API Documentation'
  }));

  // REST API routes
  app.use('/api/v1/export', exportRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'export-service',
      version: '1.0.0'
    });
  });

  // API info endpoint
  app.get('/api/v1', (req, res) => {
    res.json({
      name: 'Cosmic Explorer Export API',
      version: '1.0.0',
      description: 'Data export and API service for celestial object data',
      endpoints: {
        graphql: '/graphql',
        rest: '/api/v1',
        documentation: '/api-docs',
        health: '/health'
      },
      features: [
        'Multi-format data export (CSV, JSON, XML)',
        'GraphQL API for flexible querying',
        'REST API for standard operations',
        'Real-time data streaming',
        'Rate limiting and authentication',
        'Batch processing for large datasets'
      ]
    });
  });

  // Error handling middleware
  app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled error:', error);
    
    if (res.headersSent) {
      return next(error);
    }
    
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
    });
  });

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({
      error: 'Not found',
      message: `Route ${req.originalUrl} not found`,
      availableEndpoints: {
        graphql: '/graphql',
        rest: '/api/v1',
        documentation: '/api-docs',
        health: '/health'
      }
    });
  });

  // Graceful shutdown
  const gracefulShutdown = async (signal: string) => {
    console.log(`Received ${signal}. Starting graceful shutdown...`);
    
    try {
      await apolloServer.stop();
      await DatabaseConfig.closeConnections();
      console.log('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Start server
  app.listen(port, () => {
    console.log(`🚀 Export service running on port ${port}`);
    console.log(`📊 GraphQL endpoint: http://localhost:${port}/graphql`);
    console.log(`📚 API documentation: http://localhost:${port}/api-docs`);
    console.log(`🏥 Health check: http://localhost:${port}/health`);
  });
}

// Start the server
startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});