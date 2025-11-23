import { Router } from 'express';
import { ExportController } from '../controllers/exportController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { exportRateLimit, downloadRateLimit } from '../middleware/rateLimiter';

const router = Router();
const exportController = new ExportController();

// Create new export job
router.post(
  '/',
  authenticateToken,
  requireRole('researcher'),
  exportRateLimit,
  exportController.createExport.bind(exportController)
);

// Get export job status
router.get(
  '/:jobId',
  authenticateToken,
  exportController.getExportStatus.bind(exportController)
);

// Download completed export
router.get(
  '/:jobId/download',
  authenticateToken,
  downloadRateLimit,
  exportController.downloadExport.bind(exportController)
);

// Get user's export history
router.get(
  '/user/history',
  authenticateToken,
  exportController.getUserExports.bind(exportController)
);

export default router;