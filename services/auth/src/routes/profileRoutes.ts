import { Router } from 'express';
import { ProfileController } from '../controllers/profileController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// All profile routes require authentication
router.use(authMiddleware);

// Profile management routes
router.get('/', ProfileController.getProfile);
router.put('/preferences', ProfileController.updatePreferences);
router.put('/profile', ProfileController.updateProfile);
router.put('/username', ProfileController.updateUsername);
router.get('/stats', ProfileController.getUserStats);
router.post('/deactivate', ProfileController.deactivateAccount);

export { router as profileRoutes };