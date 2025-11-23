import { Request, Response } from 'express';
import { RBACService, Permission } from '../middleware/rbacMiddleware';
import { UserRole, ApiResponse } from '@cosmic-explorer/types';
import { z } from 'zod';

// Validation schemas
const checkPermissionSchema = z.object({
  resource: z.string().min(1, 'Resource is required'),
  action: z.string().min(1, 'Action is required')
});

const checkPermissionsSchema = z.object({
  permissions: z.array(z.object({
    resource: z.string().min(1, 'Resource is required'),
    action: z.string().min(1, 'Action is required')
  })).min(1, 'At least one permission is required'),
  requireAll: z.boolean().optional().default(false)
});

export class RBACController {
  /**
   * Get all permissions for the current user's role
   */
  static async getUserPermissions(req: Request, res: Response): Promise<void> {
    try {
      const userRole = (req.user?.role as UserRole) || 'guest';
      const permissions = RBACService.getRolePermissions(userRole);

      const response: ApiResponse<{ role: UserRole; permissions: Permission[] }> = {
        success: true,
        data: {
          role: userRole,
          permissions
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to get user permissions',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }

  /**
   * Check if the current user has a specific permission
   */
  static async checkPermission(req: Request, res: Response): Promise<void> {
    try {
      const { resource, action } = checkPermissionSchema.parse(req.body);
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      const hasPermission = RBACService.hasPermission(userRole, resource, action);

      const response: ApiResponse<{ hasPermission: boolean; role: UserRole; resource: string; action: string }> = {
        success: true,
        data: {
          hasPermission,
          role: userRole,
          resource,
          action
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Permission check failed';
      
      const response: ApiResponse = {
        success: false,
        message: errorMessage,
        data: null,
        timestamp: new Date().toISOString()
      };

      if (error instanceof z.ZodError) {
        response.message = error.errors.map(e => e.message).join(', ');
        res.status(400).json(response);
        return;
      }

      res.status(500).json(response);
    }
  }

  /**
   * Check if the current user has multiple permissions
   */
  static async checkPermissions(req: Request, res: Response): Promise<void> {
    try {
      const { permissions, requireAll } = checkPermissionsSchema.parse(req.body);
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      const hasPermissions = requireAll 
        ? RBACService.hasAllPermissions(userRole, permissions)
        : RBACService.hasAnyPermission(userRole, permissions);

      const permissionResults = permissions.map(permission => ({
        resource: permission.resource,
        action: permission.action,
        hasPermission: RBACService.hasPermission(userRole, permission.resource, permission.action)
      }));

      const response: ApiResponse<{ 
        hasPermissions: boolean; 
        role: UserRole; 
        requireAll: boolean;
        results: typeof permissionResults;
      }> = {
        success: true,
        data: {
          hasPermissions,
          role: userRole,
          requireAll,
          results: permissionResults
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Permissions check failed';
      
      const response: ApiResponse = {
        success: false,
        message: errorMessage,
        data: null,
        timestamp: new Date().toISOString()
      };

      if (error instanceof z.ZodError) {
        response.message = error.errors.map(e => e.message).join(', ');
        res.status(400).json(response);
        return;
      }

      res.status(500).json(response);
    }
  }

  /**
   * Get all available roles and their permissions (admin only)
   */
  static async getAllRolesPermissions(req: Request, res: Response): Promise<void> {
    try {
      const roles: UserRole[] = ['guest', 'registered', 'researcher', 'admin'];
      
      const rolesWithPermissions = roles.map(role => ({
        role,
        permissions: RBACService.getRolePermissions(role)
      }));

      const response: ApiResponse<{ roles: typeof rolesWithPermissions }> = {
        success: true,
        data: {
          roles: rolesWithPermissions
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to get roles and permissions',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }

  /**
   * Check if current user's role is higher or equal to specified role
   */
  static async checkRoleLevel(req: Request, res: Response): Promise<void> {
    try {
      const { role: requiredRole } = req.params;
      
      if (!['guest', 'registered', 'researcher', 'admin'].includes(requiredRole)) {
        const response: ApiResponse = {
          success: false,
          message: 'Invalid role specified',
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(400).json(response);
        return;
      }

      const userRole = (req.user?.role as UserRole) || 'guest';
      const hasRequiredRole = RBACService.isRoleHigherOrEqual(userRole, requiredRole as UserRole);

      const response: ApiResponse<{ 
        hasRequiredRole: boolean; 
        userRole: UserRole; 
        requiredRole: UserRole;
      }> = {
        success: true,
        data: {
          hasRequiredRole,
          userRole,
          requiredRole: requiredRole as UserRole
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Role level check failed',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }
}