import { Router } from 'express';
import { SyncController } from '../controllers/syncController';

const router = Router();
const syncController = new SyncController();

// Manual sync endpoints (should be protected with admin auth in production)
router.post('/nasa', syncController.syncNASA);
router.post('/esa', syncController.syncESA);
router.post('/mpc', syncController.syncMPC);
router.post('/all', syncController.syncAll);

// Get sync status
router.get('/status', syncController.getSyncStatus);

export default router;
