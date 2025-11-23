import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import physicalAnalysisRoutes from './routes/physicalAnalysisRoutes';
import spectralAnalysisRoutes from './routes/spectralAnalysisRoutes';
import orbitalMechanicsRoutes from './routes/orbitalMechanicsRoutes';
import dataOverlayRoutes from './routes/dataOverlayRoutes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increased limit for spectral data
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'analytics-service',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API routes
app.use('/api/v1/analytics/physical', physicalAnalysisRoutes);
app.use('/api/v1/analytics/spectral', spectralAnalysisRoutes);
app.use('/api/v1/analytics/orbital', orbitalMechanicsRoutes);
app.use('/api/v1/analytics/overlay', dataOverlayRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Cosmic Explorer Analytics Service',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      physical: '/api/v1/analytics/physical',
      spectral: '/api/v1/analytics/spectral',
      orbital: '/api/v1/analytics/orbital',
      overlay: '/api/v1/analytics/overlay'
    }
  });
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Analytics service running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Physical analysis: http://localhost:${PORT}/api/v1/analytics/physical`);
  console.log(`Spectral analysis: http://localhost:${PORT}/api/v1/analytics/spectral`);
  console.log(`Orbital mechanics: http://localhost:${PORT}/api/v1/analytics/orbital`);
  console.log(`Data overlays: http://localhost:${PORT}/api/v1/analytics/overlay`);
});

export default app;