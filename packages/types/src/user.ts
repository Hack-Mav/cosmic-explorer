import { UserRole, Language, Theme, ViewState } from './common';

export interface UserPreferences {
  language: Language;
  theme: Theme;
  defaultView?: ViewState;
  notifications?: {
    email: boolean;
    push: boolean;
    discoveries: boolean;
    tours: boolean;
  };
}

export interface UserProfile {
  firstName?: string;
  lastName?: string;
  institution?: string;
  researchInterests: string[];
  bio?: string;
  website?: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  preferences: UserPreferences;
  profile: UserProfile;
  createdAt: Date;
  lastLoginAt?: Date;
  isActive: boolean;
}

export interface Annotation {
  id: string;
  text: string;
  position: {
    x: number;
    y: number;
  };
  createdAt: Date;
}

export interface Observation {
  id: string;
  userId: string;
  objectId: string;
  timestamp: Date;
  viewState: ViewState;
  notes: string;
  annotations: Annotation[];
  isPublic: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TourWaypoint {
  id: string;
  objectId: string;
  order: number;
  duration: number; // in seconds
  description: string;
  viewState: ViewState;
}

export interface Tour {
  id: string;
  title: string;
  description: string;
  createdBy: string;
  waypoints: TourWaypoint[];
  isPublic: boolean;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: number; // in minutes
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
}