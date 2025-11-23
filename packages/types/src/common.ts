// Common types used across the platform

export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
  timestamp: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
  requestId: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Coordinates {
  rightAscension: number;
  declination: number;
  distance: number;
}

export interface Position3D {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface ViewState {
  position: Coordinates;
  zoom: number;
  orientation: Quaternion;
}

export interface TimeRange {
  start: Date;
  end: Date;
}

export type ObjectType = 
  | 'planet'
  | 'star' 
  | 'galaxy'
  | 'nebula'
  | 'comet'
  | 'asteroid'
  | 'black_hole'
  | 'quasar'
  | 'moon'
  | 'dwarf_planet';

export type UserRole = 'guest' | 'registered' | 'researcher' | 'admin';

export type ExportFormat = 'csv' | 'json' | 'xml';

export type Language = 'en' | 'es' | 'fr' | 'de' | 'zh';

export type Theme = 'light' | 'dark';