import { z } from 'zod';

// Validation schema for coordinates
export const coordinatesSchema = z.object({
  rightAscension: z.number().min(0).max(360),
  declination: z.number().min(-90).max(90),
  distance: z.number().min(0)
});

// Validation schema for physical properties
export const physicalPropertiesSchema = z.object({
  mass: z.number().positive().optional(),
  radius: z.number().positive().optional(),
  density: z.number().positive().optional(),
  gravity: z.number().positive().optional(),
  temperature: z.number().positive().optional(),
  luminosity: z.number().positive().optional(),
  rotationPeriod: z.number().positive().optional()
});

// Validation schema for element composition
export const elementCompositionSchema = z.object({
  element: z.string().min(1),
  percentage: z.number().min(0).max(100)
});

// Validation schema for atmospheric composition
export const atmosphericCompositionSchema = z.object({
  elements: z.array(elementCompositionSchema),
  pressure: z.number().positive().optional(),
  density: z.number().positive().optional()
});

// Validation schema for chemical composition
export const chemicalCompositionSchema = z.object({
  elements: z.array(elementCompositionSchema),
  atmosphere: atmosphericCompositionSchema.optional(),
  spectralClass: z.string().optional()
});

// Validation schema for orbital data
export const orbitalDataSchema = z.object({
  semiMajorAxis: z.number().positive(),
  eccentricity: z.number().min(0).max(1),
  inclination: z.number().min(0).max(180),
  orbitalPeriod: z.number().positive(),
  periapsis: z.number().positive().optional(),
  apoapsis: z.number().positive().optional()
});

// Validation schema for discovery info
export const discoveryInfoSchema = z.object({
  discoveredBy: z.string().optional(),
  discoveryDate: z.coerce.date().optional(),
  relatedMissions: z.array(z.string())
});

// Validation schema for visualization data
export const visualizationDataSchema = z.object({
  thumbnailUrl: z.string().url(),
  modelUrl: z.string().url().optional(),
  textureUrls: z.array(z.string().url()),
  color: z.string().optional(),
  brightness: z.number().optional()
});

// Main celestial object validation schema
export const celestialObjectSchema = z.object({
  name: z.string().min(1),
  alternativeNames: z.array(z.string()),
  type: z.enum(['planet', 'star', 'galaxy', 'nebula', 'comet', 'asteroid', 'black_hole', 'quasar', 'moon', 'dwarf_planet']),
  classification: z.string().optional(),
  coordinates: coordinatesSchema,
  physicalProperties: physicalPropertiesSchema,
  chemicalComposition: chemicalCompositionSchema.optional(),
  orbitalData: orbitalDataSchema.optional(),
  discoveryInfo: discoveryInfoSchema,
  visualizationData: visualizationDataSchema
});

// Update schema (partial)
export const celestialObjectUpdateSchema = celestialObjectSchema.partial();

// Filter schema
export const celestialObjectFilterSchema = z.object({
  query: z.string().optional(),
  type: z.enum(['planet', 'star', 'galaxy', 'nebula', 'comet', 'asteroid', 'black_hole', 'quasar', 'moon', 'dwarf_planet']).optional(),
  minDistance: z.number().min(0).optional(),
  maxDistance: z.number().min(0).optional(),
  minMass: z.number().min(0).optional(),
  maxMass: z.number().min(0).optional(),
  discoveryDateRange: z.object({
    start: z.coerce.date(),
    end: z.coerce.date()
  }).optional()
});

export type CelestialObjectInput = z.infer<typeof celestialObjectSchema>;
export type CelestialObjectUpdate = z.infer<typeof celestialObjectUpdateSchema>;
export type CelestialObjectFilterInput = z.infer<typeof celestialObjectFilterSchema>;
