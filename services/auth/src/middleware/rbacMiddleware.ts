import { Request, Response, NextFunction } from 'express';
import { UserRole, ApiResponse } from '@cosmic-explorer/types';

export interface Permission {
  resource: string;
  action: string;
}

export interface RolePermissions {
  [key: string]: Permission[];
}

// Define permissions for each role
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  guest: [
    { resource: 'celestial-objects', action: 'read' },
    { resource: 'tours', action: 'read' },
    { resource: 'public-content', action: 'read' }
  ],
  registered: [
    // Inherit guest permissions
    { resource: 'celestial-objects', action: 'read' },
    { resource: 'tours', action: 'read' },
    { resource: 'public-content', action: 'read' },
    // Additional registered user permissions
    { resource: 'observations', action: 'create' },
    { resource: 'observations', action: 'read' },
    { resource: 'observations', action: 'update' },
    { resource: 'observations', action: 'delete' },
    { resource: 'tours', action: 'create' },
    { resource: 'tours', action: 'update' },
    { resource: 'user-profile', action: 'read' },
    { resource: 'user-profile', action: 'update' },
    { resource: 'user-preferences', action: 'read' },
    { resource: 'user-preferences', action: 'update' }
  ],
  researcher: [
    // Inherit registered user permissions
    { resource: 'celestial-objects', action: 'read' },
    { resource: 'tours', action: 'read' },
    { resource: 'public-content', action: 'read' },
    { resource: 'observations', action: 'create' },
    { resource: 'observations', action: 'read' },
    { resource: 'observations', action: 'update' },
    { resource: 'observations', action: 'delete' },
    { resource: 'tours', action: 'create' },
    { resource: 'tours', action: 'update' },
    { resource: 'user-profile', action: 'read' },
    { resource: 'user-profile', action: 'update' },
    { resource: 'user-preferences', action: 'read' },
    { resource: 'user-preferences', action: 'update' },
    // Additional researcher permissions
    { resource: 'analytics', action: 'read' },
    { resource: 'analytics', action: 'create' },
    { resource: 'data-export', action: 'create' },
    { resource: 'data-export', action: 'read' },
    { resource: 'api-access', action: 'read' },
    { resource: 'advanced-search', action: 'read' },
    { resource: 'simulation-tools', action: 'read' },
    { resource: 'simulation-tools', action: 'create' }
  ],
  admin: [
    // Inherit researcher permissions
    { resource: 'celestial-objects', action: 'read' },
    { resource: 'tours', action: 'read' },
    { resource: 'public-content', action: 'read' },
    { resource: 'observations', action: 'create' },
    { resource: 'observations', action: 'read' },
    { resource: 'observations', action: 'update' },
    { resource: 'observations', action: 'delete' },
    { resource: 'tours', action: 'create' },
    { resource: 'tours', action: 'update' },
    { resource: 'user-profile', action: 'read' },
    { resource: 'user-profile', action: 'update' },
    { resource: 'user-preferences', action: 'read' },
    { resource: 'user-preferences', action: 'update' },
    { resource: 'analytics', action: 'read' },
    { resource: 'analytics', action: 'create' },
    { resource: 'data-export', action: 'create' },
    { resource: 'data-export', action: 'read' },
    { resource: 'api-access', action: 'read' },
    { resource: 'advanced-search', action: 'read' },
    { resource: 'simulation-tools', action: 'read' },
    { resource: 'simulation-tools', action: 'create' },
    // Additional admin permissions
    { resource: 'celestial-objects', action: 'create' },
    { resource: 'celestial-objects', action: 'update' },
    { resource: 'celestial-objects', action: 'delete' },
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'update' },
    { resource: 'users', action: 'delete' },
    { resource: 'system-settings', action: 'read' },
    { resource: 'system-settings', action: 'update' },
    { resource: 'data-sources', action: 'read' },
    { resource: 'data-sources', action: 'create' },
    { resource: 'data-sources', action: 'update' },
    { resource: 'data-sources', action: 'delete' },
    { resource: 'system-monitoring', action: 'read' },
    { resource: 'user-moderation', action: 'read' },
    { resource: 'user-moderation', action: 'update' },
    { resource: 'content-moderation', action: 'read' },
    { resource: 'content-moderation', action: 'update' },
    { resource: 'content-moderation', action: 'delete' }
  ]
};

export class RBACService {
  /**
   * Check if a user role has permission to perform an action on a resource
   */
  static hasPermission(userRole: UserRole, resource: string, action: string): boolean {
    const permissions = ROLE_PERMISSIONS[userRole] || [];
    return permissions.some(permission => 
      permission.resource === resource && permission.action === action
    );
  }

  /**
   * Check if a user role has any of the specified permissions
   */
  static hasAnyPermission(userRole: UserRole, requiredPermissions: Permission[]): boolean {
    return requiredPermissions.some(permission => 
      this.hasPermission(userRole, permission.resource, permission.action)
    );
  }

  /**
   * Check if a user role has all of the specified permissions
   */
  static hasAllPermissions(userRole: UserRole, requiredPermissions: Permission[]): boolean {
    return requiredPermissions.every(permission => 
      this.hasPermission(userRole, permission.resource, permission.action)
    );
  }

  /**
   * Get all permissions for a user role
   */
  static getRolePermissions(userRole: UserRole): Permission[] {
    return ROLE_PERMISSIONS[userRole] || [];
  }

  /**
   * Check if one role is higher than another in the hierarchy
   */
  static isRoleHigherOrEqual(userRole: UserRole, requiredRole: UserRole): boolean {
    const roleHierarchy: Record<UserRole, number> = {
      guest: 0,
      registered: 1,
      researcher: 2,
      admin: 3
    };

    return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
  }
}

/**
 * Middleware to require specific permissions
 */
export const requirePermission = (resource: string, action: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      if (!RBACService.hasPermission(userRole, resource, action)) {
        const response: ApiResponse = {
          success: false,
          message: `Insufficient permissions. Required: ${action} on ${resource}`,
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(403).json(response);
        return;
      }

      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Permission check failed',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Middleware to require any of the specified permissions
 */
export const requireAnyPermission = (permissions: Permission[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      if (!RBACService.hasAnyPermission(userRole, permissions)) {
        const permissionStrings = permissions.map(p => `${p.action} on ${p.resource}`);
        const response: ApiResponse = {
          success: false,
          message: `Insufficient permissions. Required any of: ${permissionStrings.join(', ')}`,
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(403).json(response);
        return;
      }

      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Permission check failed',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Middleware to require all of the specified permissions
 */
export const requireAllPermissions = (permissions: Permission[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      if (!RBACService.hasAllPermissions(userRole, permissions)) {
        const permissionStrings = permissions.map(p => `${p.action} on ${p.resource}`);
        const response: ApiResponse = {
          success: false,
          message: `Insufficient permissions. Required all of: ${permissionStrings.join(', ')}`,
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(403).json(response);
        return;
      }

      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Permission check failed',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Middleware to require minimum role level
 */
export const requireRole = (minimumRole: UserRole) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const userRole = (req.user?.role as UserRole) || 'guest';
      
      if (!RBACService.isRoleHigherOrEqual(userRole, minimumRole)) {
        const response: ApiResponse = {
          success: false,
          message: `Insufficient role. Required minimum: ${minimumRole}`,
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(403).json(response);
        return;
      }

      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Role check failed',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Middleware to require admin role
 */
export const requireAdmin = requireRole('admin');

/**
 * Middleware to require researcher role or higher
 */
export const requireResearcher = requireRole('researcher');

/**
 * Middleware to require registered user or higher
 */
export const requireRegistered = requireRole('registered');