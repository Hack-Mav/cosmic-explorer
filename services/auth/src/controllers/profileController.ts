import { Request, Response } from 'express';
import { ProfileService, UpdatePreferencesRequest, UpdateProfileRequest } from '../services/profileService';
import { ApiResponse, Language, Theme } from '@cosmic-explorer/types';
import { z } from 'zod';

// Validation schemas
const updatePreferencesSchema = z.object({
  language: z.enum(['en', 'es', 'fr', 'de', 'zh']).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  defaultView: z.object({
    position: z.object({
      rightAscension: z.number(),
      declination: z.number(),
      distance: z.number()
    }),
    zoom: z.number(),
    orientation: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number(),
      w: z.number()
    })
  }).optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    discoveries: z.boolean().optional(),
    tours: z.boolean().optional()
  }).optional()
});

const updateProfileSchema = z.object({
  firstName: z.string().max(50, 'First name must be less than 50 characters').optional(),
  lastName: z.string().max(50, 'Last name must be less than 50 characters').optional(),
  institution: z.string().max(200, 'Institution name must be less than 200 characters').optional(),
  researchInterests: z.array(z.string().max(100, 'Research interest must be less than 100 characters')).max(20, 'Maximum 20 research interests allowed').optional(),
  bio: z.string().max(1000, 'Bio must be less than 1000 characters').optional(),
  website: z.string().url('Invalid website URL').optional()
});

const updateUsernameSchema = z.object({
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
});

export class ProfileController {
  /**
   * Get current user's profile
   */
  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      const user = await ProfileService.getUserProfile(userId);
      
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
        message: 'Failed to get user profile',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }

  /**
   * Update user preferences
   */
  static async updatePreferences(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      const validatedData = updatePreferencesSchema.parse(req.body) as UpdatePreferencesRequest;
      
      const updatedPreferences = await ProfileService.updateUserPreferences(userId, validatedData);

      const response: ApiResponse<{ preferences: typeof updatedPreferences }> = {
        success: true,
        data: { preferences: updatedPreferences },
        message: 'Preferences updated successfully',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update preferences';
      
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
   * Update user profile
   */
  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      const validatedData = updateProfileSchema.parse(req.body) as UpdateProfileRequest;
      
      const updatedProfile = await ProfileService.updateUserProfile(userId, validatedData);

      const response: ApiResponse<{ profile: typeof updatedProfile }> = {
        success: true,
        data: { profile: updatedProfile },
        message: 'Profile updated successfully',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update profile';
      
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
   * Update username
   */
  static async updateUsername(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      const { username } = updateUsernameSchema.parse(req.body);
      
      await ProfileService.updateUsername(userId, username);

      const response: ApiResponse<{ username: string }> = {
        success: true,
        data: { username },
        message: 'Username updated successfully',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update username';
      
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

      // Handle username already taken error
      if (errorMessage.includes('already taken')) {
        res.status(409).json(response);
        return;
      }

      res.status(500).json(response);
    }
  }

  /**
   * Get user statistics
   */
  static async getUserStats(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      const stats = await ProfileService.getUserStats(userId);

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to get user statistics',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }

  /**
   * Deactivate user account
   */
  static async deactivateAccount(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      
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

      await ProfileService.deactivateUser(userId);

      const response: ApiResponse = {
        success: true,
        data: null,
        message: 'Account deactivated successfully',
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to deactivate account',
        data: null,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(response);
    }
  }
}