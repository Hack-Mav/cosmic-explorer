import { Request, Response, NextFunction } from 'express';
import { JwtUtils, JwtPayload } from '../utils/jwt';
import { ApiResponse } from '@cosmic-explorer/types';

// Extend Express Request interface to include user data
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const response: ApiResponse = {
        success: false,
        message: 'Access token is required',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(401).json(response);
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    try {
      const payload = JwtUtils.verifyAccessToken(token);
      req.user = payload;
      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Invalid or expired access token',
        data: null,
        timestamp: new Date().toISOString()
      };
      res.status(401).json(response);
      return;
    }
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      message: 'Authentication failed',
      data: null,
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
};

export const optionalAuthMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue as guest
      next();
      return;
    }

    const token = authHeader.substring(7);
    
    try {
      const payload = JwtUtils.verifyAccessToken(token);
      req.user = payload;
    } catch (error) {
      // Invalid token, continue as guest
      // Don't throw error for optional auth
    }
    
    next();
  } catch (error) {
    // Continue as guest on any error
    next();
  }
};