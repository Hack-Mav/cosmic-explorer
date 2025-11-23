import { DatabaseConfig } from '../config/database';
import { PasswordUtils } from '../utils/password';
import { User, RegisterRequest, UserRole, UserPreferences, UserProfile } from '@cosmic-explorer/types';
import { v4 as uuidv4 } from 'uuid';

export class UserService {
  static async createUser(userData: RegisterRequest): Promise<User> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      // Validate password strength
      const passwordValidation = PasswordUtils.validatePasswordStrength(userData.password);
      if (!passwordValidation.isValid) {
        throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
      }

      // Check if user already exists
      const existingUser = await this.findUserByEmail(userData.email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Check if username is taken
      const existingUsername = await this.findUserByUsername(userData.username);
      if (existingUsername) {
        throw new Error('Username is already taken');
      }

      // Hash password
      const hashedPassword = await PasswordUtils.hashPassword(userData.password);

      // Create user in Neo4j
      const userId = uuidv4();
      const now = new Date();

      const defaultPreferences: UserPreferences = {
        language: 'en',
        theme: 'dark',
        notifications: {
          email: true,
          push: false,
          discoveries: true,
          tours: true
        }
      };

      const defaultProfile: UserProfile = {
        firstName: userData.firstName,
        lastName: userData.lastName,
        researchInterests: []
      };

      const result = await session.run(
        `
        CREATE (u:User {
          id: $userId,
          email: $email,
          username: $username,
          passwordHash: $passwordHash,
          role: $role,
          preferences: $preferences,
          profile: $profile,
          createdAt: datetime($createdAt),
          isActive: true
        })
        RETURN u
        `,
        {
          userId,
          email: userData.email.toLowerCase(),
          username: userData.username,
          passwordHash: hashedPassword,
          role: 'registered' as UserRole,
          preferences: JSON.stringify(defaultPreferences),
          profile: JSON.stringify(defaultProfile),
          createdAt: now.toISOString()
        }
      );

      if (result.records.length === 0) {
        throw new Error('Failed to create user');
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
        isActive: userNode.isActive
      };
    } finally {
      await session.close();
    }
  }

  static async findUserByEmail(email: string): Promise<User | null> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      const result = await session.run(
        'MATCH (u:User {email: $email}) RETURN u',
        { email: email.toLowerCase() }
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

  static async findUserByUsername(username: string): Promise<User | null> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      const result = await session.run(
        'MATCH (u:User {username: $username}) RETURN u',
        { username }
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

  static async findUserById(userId: string): Promise<User | null> {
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

  static async authenticateUser(email: string, password: string): Promise<User | null> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      const result = await session.run(
        'MATCH (u:User {email: $email}) RETURN u',
        { email: email.toLowerCase() }
      );

      if (result.records.length === 0) {
        return null;
      }

      const userNode = result.records[0].get('u').properties;
      
      // Verify password
      const isValidPassword = await PasswordUtils.verifyPassword(password, userNode.passwordHash);
      if (!isValidPassword) {
        return null;
      }

      // Check if user is active
      if (!userNode.isActive) {
        throw new Error('User account is deactivated');
      }

      // Update last login time
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.lastLoginAt = datetime($lastLoginAt)',
        { 
          userId: userNode.id, 
          lastLoginAt: new Date().toISOString() 
        }
      );

      return {
        id: userNode.id,
        email: userNode.email,
        username: userNode.username,
        role: userNode.role,
        preferences: JSON.parse(userNode.preferences),
        profile: JSON.parse(userNode.profile),
        createdAt: new Date(userNode.createdAt),
        lastLoginAt: new Date(),
        isActive: userNode.isActive
      };
    } finally {
      await session.close();
    }
  }

  static async updateUserLastLogin(userId: string): Promise<void> {
    const driver = DatabaseConfig.getNeo4jDriver();
    const session = driver.session();

    try {
      await session.run(
        'MATCH (u:User {id: $userId}) SET u.lastLoginAt = datetime($lastLoginAt)',
        { 
          userId, 
          lastLoginAt: new Date().toISOString() 
        }
      );
    } finally {
      await session.close();
    }
  }
}