import { Router } from 'express';
import { AnalyticsController } from '../controllers/analyticsController';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = Router();
const analyticsController = new AnalyticsController();

// System-wide usage metrics (admin only)
router.get(
  '/usage',
  authenticateToken,
  requireRole('admin'),
  analyticsController.getUsageMetrics.bind(analyticsController)
);

// Export-specific metrics (admin only)
router.get(
  '/exports',
  authenticateToken,
  requireRole('admin'),
  analyticsController.getExportMetrics.bind(analyticsController)
);

// System health status (admin only)
router.get(
  '/health',
  authenticateToken,
  requireRole('admin'),
  analyticsController.getSystemHealth.bind(analyticsController)
);

// User-specific statistics
router.get(
  '/user/:userId?',
  authenticateToken,
  analyticsController.getUserStats.bind(analyticsController)
);

export default router;