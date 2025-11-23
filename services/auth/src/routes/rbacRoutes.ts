import { Router } from 'express';
import { RBACController } from '../controllers/rbacController';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware';
import { requireAdmin } from '../middleware/rbacMiddleware';

const router = Router();

// Routes that work with optional authentication (guest users can check their permissions)
router.get('/permissions', optionalAuthMiddleware, RBACController.getUserPermissions);
router.post('/check-permission', optionalAuthMiddleware, RBACController.checkPermission);
router.post('/check-permissions', optionalAuthMiddleware, RBACController.checkPermissions);
router.get('/check-role/:role', optionalAuthMiddleware, RBACController.checkRoleLevel);

// Admin-only routes
router.get('/roles', authMiddleware, requireAdmin, RBACController.getAllRolesPermissions);

export { router as rbacRoutes };