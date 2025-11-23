import { CelestialObject, CelestialObjectFilter, Position } from './celestial';
import { User, Observation, Tour } from './user';
import { ExportFormat, PaginatedResponse } from './common';

// API Request/Response types

export interface SearchObjectsRequest {
  filter?: CelestialObjectFilter;
  pagination?: {
    page: number;
    limit: number;
  };
  sort?: {
    field: keyof CelestialObject;
    direction: 'asc' | 'desc';
  };
}

export interface SearchObjectsResponse extends PaginatedResponse<CelestialObject> {}

export interface GetObjectRequest {
  id: string;
  includePositions?: boolean;
  timeRange?: {
    start: Date;
    end: Date;
  };
}

export interface GetObjectResponse {
  object: CelestialObject;
  positions?: Position[];
}

export interface SaveObservationRequest {
  objectId: string;
  viewState: {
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
  notes: string;
  annotations?: Array<{
    text: string;
    position: { x: number; y: number };
  }>;
  tags?: string[];
  isPublic?: boolean;
}

export interface CreateTourRequest {
  title: string;
  description: string;
  waypoints: Array<{
    objectId: string;
    order: number;
    duration: number;
    description: string;
    viewState: {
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
  }>;
  isPublic?: boolean;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  tags?: string[];
}

export interface ExportDataRequest {
  format: ExportFormat;
  filter?: CelestialObjectFilter;
  fields?: string[];
  includePositions?: boolean;
}

export interface ExportDataResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  downloadUrl?: string;
  estimatedCompletion?: Date;
}

export interface WebSocketMessage {
  type: 'position_update' | 'notification' | 'system_message';
  data: any;
  timestamp: Date;
}

export interface PositionUpdateMessage extends WebSocketMessage {
  type: 'position_update';
  data: {
    objectId: string;
    position: Position;
  };
}

export interface NotificationMessage extends WebSocketMessage {
  type: 'notification';
  data: {
    title: string;
    message: string;
    level: 'info' | 'warning' | 'error';
  };
}

// GraphQL Types
export interface GraphQLQuery {
  query: string;
  variables?: Record<string, any>;
}

export interface GraphQLResponse<T = any> {
  data?: T;
  errors?: Array<{
    message: string;
    locations?: Array<{
      line: number;
      column: number;
    }>;
    path?: string[];
  }>;
}