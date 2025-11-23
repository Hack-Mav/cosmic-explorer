import { z } from 'zod';
import { OBJECT_TYPES, USER_ROLES } from './constants';

// Coordinate validation schemas
export const coordinateSchema = z.object({
  rightAscension: z.number().min(0).max(360),
  declination: z.number().min(-90).max(90),
  distance: z.number().positive(),
});

// Physical properties validation
export const physicalPropertiesSchema = z.object({
  mass: z.number().positive().optional(),
  radius: z.number().positive().optional(),
  density: z.number().positive().optional(),
  gravity: z.number().positive().optional(),
  temperature: z.number().positive().optional(),
  luminosity: z.number().positive().optional(),
  rotationPeriod: z.number().positive().optional(),
});

// Celestial object validation
export const celestialObjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  alternativeNames: z.array(z.string()).default([]),
  type: z.enum(Object.values(OBJECT_TYPES) as [string, ...string[]]),
  classification: z.string().optional(),
  coordinates: coordinateSchema,
  physicalProperties: physicalPropertiesSchema,
  discoveryInfo: z.object({
    discoveredBy: z.string().optional(),
    discoveryDate: z.date().optional(),
    relatedMissions: z.array(z.string()).default([]),
  }),
  lastUpdated: z.date(),
});

// User validation schemas
export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  username: z.string().min(3).max(50),
  role: z.enum(Object.values(USER_ROLES) as [string, ...string[]]),
  preferences: z.object({
    language: z.string().default('en'),
    theme: z.enum(['light', 'dark']).default('dark'),
  }),
  createdAt: z.date(),
  lastLoginAt: z.date().optional(),
});

// API request validation
export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

export const searchFilterSchema = z.object({
  query: z.string().optional(),
  type: z.enum(Object.values(OBJECT_TYPES) as [string, ...string[]]).optional(),
  minDistance: z.number().positive().optional(),
  maxDistance: z.number().positive().optional(),
});

// Export types
export type Coordinates = z.infer<typeof coordinateSchema>;
export type PhysicalProperties = z.infer<typeof physicalPropertiesSchema>;
export type CelestialObject = z.infer<typeof celestialObjectSchema>;
export type User = z.infer<typeof userSchema>;
export type PaginationParams = z.infer<typeof paginationSchema>;
export type SearchFilter = z.infer<typeof searchFilterSchema>;