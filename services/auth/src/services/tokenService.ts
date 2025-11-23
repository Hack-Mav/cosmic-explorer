import { DatabaseConfig } from '../config/database';
import { JwtUtils } from '../utils/jwt';
import { User, AuthTokens } from '@cosmic-explorer/types';

export class TokenService {
  private static readonly REFRESH_TOKEN_PREFIX = 'refresh_token:';
  private static readonly REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

  static async generateTokens(user: Pick<User, 'id' | 'email' | 'role'>): Promise<AuthTokens> {
    const accessToken = JwtUtils.generateAccessToken(user);
    const refreshToken = JwtUtils.generateRefreshToken(user);
    
    // Store refresh token in Redis
    const redisClient = DatabaseConfig.getRedisClient();
    const refreshTokenKey = `${this.REFRESH_TOKEN_PREFIX}${user.id}`;
    
    await redisClient.setEx(refreshTokenKey, this.REFRESH_TOKEN_TTL, refreshToken);

    return {
      accessToken,
      refreshToken,
      expiresAt: JwtUtils.getTokenExpiry(accessToken)
    };
  }

  static async refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
    try {
      // Verify refresh token
      const payload = JwtUtils.verifyRefreshToken(refreshToken);
      
      // Check if refresh token exists in Redis
      const redisClient = DatabaseConfig.getRedisClient();
      const refreshTokenKey = `${this.REFRESH_TOKEN_PREFIX}${payload.userId}`;
      const storedToken = await redisClient.get(refreshTokenKey);
      
      if (!storedToken || storedToken !== refreshToken) {
        throw new Error('Invalid refresh token');
      }

      // Generate new tokens
      const user = {
        id: payload.userId,
        email: payload.email,
        role: payload.role as any
      };

      return this.generateTokens(user);
    } catch (error) {
      throw new Error('Failed to refresh token: ' + (error as Error).message);
    }
  }

  static async revokeRefreshToken(userId: string): Promise<void> {
    const redisClient = DatabaseConfig.getRedisClient();
    const refreshTokenKey = `${this.REFRESH_TOKEN_PREFIX}${userId}`;
    
    await redisClient.del(refreshTokenKey);
  }

  static async revokeAllUserTokens(userId: string): Promise<void> {
    await this.revokeRefreshToken(userId);
    // In a production system, you might also want to maintain a blacklist of access tokens
    // or implement token versioning to invalidate all existing access tokens
  }

  static async isRefreshTokenValid(userId: string, refreshToken: string): Promise<boolean> {
    try {
      const redisClient = DatabaseConfig.getRedisClient();
      const refreshTokenKey = `${this.REFRESH_TOKEN_PREFIX}${userId}`;
      const storedToken = await redisClient.get(refreshTokenKey);
      
      return storedToken === refreshToken;
    } catch (error) {
      return false;
    }
  }
}