import { DatabaseConfig } from '../config/database';
import { User, UserPreferences, UserProfile, Language, Theme } from '@cosmic-explorer/types';

export interface UpdatePreferencesRequest {
  language?: Language;
  theme?: Theme;
  defaultView?: {
    position: {
      rightAscension: number;
      declination: number;
      distance: number;
    };
    zoom: number;
    orientation: {
      x: number;
      y: number;
      z: number;
      w: number;
    };
  };
  notifications?: {
    email?: boolean;
    push?: boolean;
    discoveries?: boolean;
    tours?: boolean;
  };
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  institution?: string;
  researchInterests?: string[];
  bio?: string;
  website?: string;
}

export class ProfileService {
  static async getUserProfile(userId: string): Promise<User | null> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      const result = await session.run(
        'MATCH (u:User {id: $userId}) RETURN u',
        { userId }
      );

      if (result.records.length === 0) {
        return null;
      }

      const userNode = result.records[0].get('u').properties;
      
      return {
        id: userNode.id,
        email: userNode.email,
        username: userNode.username,
        role: userNode.role,
        preferences: JSON.parse(userNode.preferences),
        profile: JSON.parse(userNode.profile),
        createdAt: new Date(userNode.createdAt),
        lastLoginAt: userNode.lastLoginAt ? new Date(userNode.lastLoginAt) : undefined,
        isActive: userNode.isActive
      };
    } finally {
      await session.close();
    }
  }

  static async updateUserPreferences(userId: string, preferences: UpdatePreferencesRequest): Promise<UserPreferences> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      // Get current user data
      const currentUser = await this.getUserProfile(userId);
      if (!currentUser) {
        throw new Error('User not found');
      }

      // Merge with existing preferences
      const updatedPreferences: UserPreferences = {
        ...currentUser.preferences,
        ...preferences,
        notifications: {
          email: currentUser.preferences.notifications?.email ?? true,
          push: currentUser.preferences.notifications?.push ?? true,
          discoveries: currentUser.preferences.notifications?.discoveries ?? true,
          tours: currentUser.preferences.notifications?.tours ?? true,
          ...preferences.notifications
        }
      };

      // Update in database
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.preferences = $preferences',
        { 
          userId, 
          preferences: JSON.stringify(updatedPreferences)
        }
      );

      return updatedPreferences;
    } finally {
      await session.close();
    }
  }

  static async updateUserProfile(userId: string, profileData: UpdateProfileRequest): Promise<UserProfile> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      // Get current user data
      const currentUser = await this.getUserProfile(userId);
      if (!currentUser) {
        throw new Error('User not found');
      }

      // Validate website URL if provided
      if (profileData.website && profileData.website.trim()) {
        const websiteUrl = profileData.website.trim();
        if (!this.isValidUrl(websiteUrl)) {
          throw new Error('Invalid website URL format');
        }
      }

      // Validate research interests
      if (profileData.researchInterests) {
        if (profileData.researchInterests.length > 20) {
          throw new Error('Maximum 20 research interests allowed');
        }
        
        for (const interest of profileData.researchInterests) {
          if (interest.length > 100) {
            throw new Error('Research interest must be less than 100 characters');
          }
        }
      }

      // Merge with existing profile
      const updatedProfile: UserProfile = {
        ...currentUser.profile,
        ...profileData,
        researchInterests: profileData.researchInterests || currentUser.profile.researchInterests
      };

      // Update in database
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.profile = $profile',
        { 
          userId, 
          profile: JSON.stringify(updatedProfile)
        }
      );

      return updatedProfile;
    } finally {
      await session.close();
    }
  }

  static async updateUsername(userId: string, newUsername: string): Promise<void> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      // Validate username
      if (!newUsername || newUsername.length < 3 || newUsername.length > 30) {
        throw new Error('Username must be between 3 and 30 characters');
      }

      if (!/^[a-zA-Z0-9_-]+$/.test(newUsername)) {
        throw new Error('Username can only contain letters, numbers, underscores, and hyphens');
      }

      // Check if username is already taken
      const existingUser = await session.run(
        'MATCH (u:User {username: $username}) WHERE u.id <> $userId RETURN u',
        { username: newUsername, userId }
      );

      if (existingUser.records.length > 0) {
        throw new Error('Username is already taken');
      }

      // Update username
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.username = $username',
        { userId, username: newUsername }
      );
    } finally {
      await session.close();
    }
  }

  static async deactivateUser(userId: string): Promise<void> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.isActive = false',
        { userId }
      );

      // Also revoke all refresh tokens for this user
      const redisClient = DatabaseConfig.getRedisClient();
      const refreshTokenKey = `refresh_token:${userId}`;
      await redisClient.del(refreshTokenKey);
    } finally {
      await session.close();
    }
  }

  static async reactivateUser(userId: string): Promise<void> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.isActive = true',
        { userId }
      );
    } finally {
      await session.close();
    }
  }

  static async getUserStats(userId: string): Promise<{
    observationsCount: number;
    toursCount: number;
    publicToursCount: number;
    joinDate: Date;
    lastLoginAt?: Date;
  }> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      const result = await session.run(`
        MATCH (u:User {id: $userId})
        OPTIONAL MATCH (u)-[:CREATED]->(obs:Observation)
        OPTIONAL MATCH (u)-[:CREATED]->(tour:Tour)
        OPTIONAL MATCH (u)-[:CREATED]->(publicTour:Tour {isPublic: true})
        RETURN 
          u.createdAt as joinDate,
          u.lastLoginAt as lastLoginAt,
          count(DISTINCT obs) as observationsCount,
          count(DISTINCT tour) as toursCount,
          count(DISTINCT publicTour) as publicToursCount
      `, { userId });

      if (result.records.length === 0) {
        throw new Error('User not found');
      }

      const record = result.records[0];
      
      return {
        observationsCount: record.get('observationsCount').toNumber(),
        toursCount: record.get('toursCount').toNumber(),
        publicToursCount: record.get('publicToursCount').toNumber(),
        joinDate: new Date(record.get('joinDate')),
        lastLoginAt: record.get('lastLoginAt') ? new Date(record.get('lastLoginAt')) : undefined
      };
    } finally {
      await session.close();
    }
  }

  private static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}