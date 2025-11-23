import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { TokenService } from '../services/tokenService';
import { LoginRequest, RegisterRequest, ApiResponse, AuthTokens } from '@cosmic-explorer/types';
import { z } from 'zod';

// Validation schemas
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(30, 'Username must be less than 30 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().optional(),
  lastName: z.string().optional()
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      // Validate request body
      const validatedData = registerSchema.parse(req.body) as RegisterRequest;

      // Create user
      const user = await UserService.createUser(validatedData);

      // Generate tokens
      const tokens = await TokenService.generateTokens(user);

      const response: ApiResponse<{ user: Omit<typeof user, 'passwordHash'>; tokens: AuthTokens }> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            preferences: user.preferences,
            profile: user.profile,
            createdAt: user.createdAt,
            lastLoginAt: user.lastLoginAt,
            isActive: user.isActive
          },
          tokens
        },
        message: 'User registered successfully',
        timestamp: new Date().toISOString()
      };

      res.status(201).json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      
      const response: ApiResponse = {
        success: false,
        message: errorMessage,
        data: null,
        timestamp: new Date().toISOString()
      };

      // Handle validation errors
      if (error instanceof z.ZodError) {
        response.message = error.errors.map(e => e.message).join(', ');
        res.status(400).json(response);
        return;
      }

      // Handle duplicate user errors
      if (errorMessage.includes('already exists') || errorMessage.includes('already taken')) {
        res.status(409).json(response);
        return;
      }

      res.status(500).json(response);
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      // Validate request body
      const validatedData = loginSchema.parse(req.body) as LoginRequest;

      // Authenticate user
      const user = await UserService.authenticateUser(validatedData.email, validatedData.password);
      
      if (!user) {
        const response: ApiResponse = {
          success: false,
          message: 'Invalid email or password',
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(401).json(response);
        return;
      }

      // Generate tokens
      const tokens = await TokenService.generateTokens(user);

      const response: ApiResponse<{ user: Omit<typeof user, 'passwordHash'>; tokens: AuthTokens }> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            preferences: user.preferences,
            profile: user.profile,
            createdAt: user.createdAt,
            lastLoginAt: user.lastLoginAt,
            isActive: user.isActive
          },
          tokens
        },
        message: 'Login successful',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      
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

  static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      // Validate request body
      const { refreshToken } = refreshTokenSchema.parse(req.body);

      // Refresh tokens
      const tokens = await TokenService.refreshAccessToken(refreshToken);

      const response: ApiResponse<{ tokens: AuthTokens }> = {
        success: true,
        data: { tokens },
        message: 'Token refreshed successfully',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
      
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

      res.status(401).json(response);
    }
  }

  static async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      
      if (userId) {
        await TokenService.revokeRefreshToken(userId);
      }

      const response: ApiResponse = {
        success: true,
        data: null,
        message: 'Logout successful',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Logout failed',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }

  static async me(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      
      if (!userId) {
        const response: ApiResponse = {
          success: false,
          message: 'User not authenticated',
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(401).json(response);
        return;
      }

      const user = await UserService.findUserById(userId);
      
      if (!user) {
        const response: ApiResponse = {
          success: false,
          message: 'User not found',
          data: null,
          timestamp: new Date().toISOString()
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<{ user: Omit<typeof user, 'passwordHash'> }> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            preferences: user.preferences,
            profile: user.profile,
            createdAt: user.createdAt,
            lastLoginAt: user.lastLoginAt,
            isActive: user.isActive
          }
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to get user information',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }
}