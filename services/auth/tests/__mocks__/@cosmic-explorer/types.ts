// Mock types for testing
export type UserRole = 'guest' | 'registered' | 'researcher' | 'admin';

export interface ApiResponse<T = any> {
  data?: T;
  success: boolean;
  message?: string;
  timestamp: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  preferences: any;
  profile: any;
  createdAt: Date;
  lastLoginAt?: Date;
  isActive: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
}