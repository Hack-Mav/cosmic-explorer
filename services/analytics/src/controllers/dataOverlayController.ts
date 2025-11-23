import { Request, Response } from 'express';
import { DataOverlayService, OverlayGenerationParams } from '../services/dataOverlayService';
import { z } from 'zod';

const dataOverlayService = new DataOverlayService();

/**
 * Request schemas for validation
 */
const Position3DSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number()
});

const OverlayParamsSchema = z.object({
  resolution: z.number().int().min(10).max(200), // Reasonable grid resolution
  bounds: z.object({
    min: Position3DSchema,
    max: Position3DSchema
  }),
  timeStep: z.number().positive().optional(),
  physicalParams: z.record(z.number()).optional()
});

const RadiationBeltSchema = z.object({
  planetMass: z.number().positive(),
  planetRadius: z.number().positive(),
  magneticMoment: z.number().positive(),
  params: OverlayParamsSchema
});

const MagneticFieldSchema = z.object({
  planetMass: z.number().positive(),
  planetRadius: z.number().positive(),
  magneticMoment: z.number().positive(),
  tiltAngle: z.number().min(-90).max(90),
  params: OverlayParamsSchema
});

const TemperatureMapSchema = z.object({
  planetRadius: z.number().positive(),
  solarDistance: z.number().positive(),
  albedo: z.number().min(0).max(1),
  atmospherePresent: z.boolean(),
  params: OverlayParamsSchema
});

/**
 * Controller for data overlay generation endpoints
 */
export class DataOverlayController {
  /**
   * Generate radiation belt overlay
   * POST /api/v1/analytics/overlay/radiation-belt
   */
  public async generateRadiationBelt(req: Request, res: Response): Promise<void> {
    try {
      const validation = RadiationBeltSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for radiation belt generation',
          errors: validation.error.errors
        });
        return;
      }

      const { planetMass, planetRadius, magneticMoment, params } = validation.data;

      const overlay = dataOverlayService.generateRadiationBeltOverlay(
        planetMass,
        planetRadius,
        magneticMoment,
        params
      );

      res.json({
        success: true,
        data: overlay,
        performance: {
          gridPoints: overlay.data.length,
          generationTime: Date.now() - overlay.metadata.generatedAt.getTime()
        }
      });
    } catch (error) {
      console.error('Error generating radiation belt overlay:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Generate magnetic field overlay
   * POST /api/v1/analytics/overlay/magnetic-field
   */
  public async generateMagneticField(req: Request, res: Response): Promise<void> {
    try {
      const validation = MagneticFieldSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for magnetic field generation',
          errors: validation.error.errors
        });
        return;
      }

      const { planetMass, planetRadius, magneticMoment, tiltAngle, params } = validation.data;

      const overlay = dataOverlayService.generateMagneticFieldOverlay(
        planetMass,
        planetRadius,
        magneticMoment,
        tiltAngle,
        params
      );

      res.json({
        success: true,
        data: overlay,
        performance: {
          gridPoints: overlay.data.length,
          fieldLines: overlay.additionalData?.fieldLines?.length || 0,
          generationTime: Date.now() - overlay.metadata.generatedAt.getTime()
        }
      });
    } catch (error) {
      console.error('Error generating magnetic field overlay:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Generate temperature map overlay
   * POST /api/v1/analytics/overlay/temperature-map
   */
  public async generateTemperatureMap(req: Request, res: Response): Promise<void> {
    try {
      const validation = TemperatureMapSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for temperature map generation',
          errors: validation.error.errors
        });
        return;
      }

      const { planetRadius, solarDistance, albedo, atmospherePresent, params } = validation.data;

      const overlay = dataOverlayService.generateTemperatureMapOverlay(
        planetRadius,
        solarDistance,
        albedo,
        atmospherePresent,
        params
      );

      res.json({
        success: true,
        data: overlay,
        performance: {
          gridPoints: overlay.data.length,
          generationTime: Date.now() - overlay.metadata.generatedAt.getTime()
        }
      });
    } catch (error) {
      console.error('Error generating temperature map overlay:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Generate multiple overlays for a celestial object
   * POST /api/v1/analytics/overlay/multi-layer
   */
  public async generateMultiLayerOverlay(req: Request, res: Response): Promise<void> {
    try {
      const { 
        planetMass, 
        planetRadius, 
        magneticMoment, 
        tiltAngle = 0,
        solarDistance, 
        albedo = 0.3, 
        atmospherePresent = false,
        overlayTypes,
        params 
      } = req.body;

      if (!Array.isArray(overlayTypes) || overlayTypes.length === 0) {
        res.status(400).json({
          success: false,
          message: 'overlayTypes must be a non-empty array'
        });
        return;
      }

      const validTypes = ['radiation_belt', 'magnetic_field', 'temperature_map'];
      const invalidTypes = overlayTypes.filter(type => !validTypes.includes(type));
      
      if (invalidTypes.length > 0) {
        res.status(400).json({
          success: false,
          message: `Invalid overlay types: ${invalidTypes.join(', ')}`,
          validTypes
        });
        return;
      }

      const overlays: any = {};
      const startTime = Date.now();

      // Generate requested overlays
      for (const overlayType of overlayTypes) {
        try {
          switch (overlayType) {
            case 'radiation_belt':
              if (planetMass && planetRadius && magneticMoment) {
                overlays.radiationBelt = dataOverlayService.generateRadiationBeltOverlay(
                  planetMass, planetRadius, magneticMoment, params
                );
              }
              break;
            
            case 'magnetic_field':
              if (planetMass && planetRadius && magneticMoment) {
                overlays.magneticField = dataOverlayService.generateMagneticFieldOverlay(
                  planetMass, planetRadius, magneticMoment, tiltAngle, params
                );
              }
              break;
            
            case 'temperature_map':
              if (planetRadius && solarDistance) {
                overlays.temperatureMap = dataOverlayService.generateTemperatureMapOverlay(
                  planetRadius, solarDistance, albedo, atmospherePresent, params
                );
              }
              break;
          }
        } catch (overlayError) {
          console.error(`Error generating ${overlayType}:`, overlayError);
          overlays[overlayType] = {
            error: overlayError instanceof Error ? overlayError.message : 'Generation failed'
          };
        }
      }

      const totalTime = Date.now() - startTime;

      res.json({
        success: true,
        data: {
          overlays,
          metadata: {
            requestedTypes: overlayTypes,
            generatedTypes: Object.keys(overlays).filter(key => !overlays[key].error),
            totalGenerationTime: totalTime,
            parameters: {
              planetMass,
              planetRadius,
              magneticMoment,
              tiltAngle,
              solarDistance,
              albedo,
              atmospherePresent
            }
          }
        }
      });
    } catch (error) {
      console.error('Error generating multi-layer overlay:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Get overlay generation presets for common celestial objects
   * GET /api/v1/analytics/overlay/presets
   */
  public async getOverlayPresets(req: Request, res: Response): Promise<void> {
    try {
      const presets = {
        earth: {
          planetMass: 5.972e24,
          planetRadius: 6371,
          magneticMoment: 8.0e22,
          tiltAngle: 11.5,
          solarDistance: 1.0,
          albedo: 0.31,
          atmospherePresent: true,
          description: 'Earth-like parameters'
        },
        mars: {
          planetMass: 6.39e23,
          planetRadius: 3390,
          magneticMoment: 0, // Mars has no global magnetic field
          tiltAngle: 0,
          solarDistance: 1.52,
          albedo: 0.25,
          atmospherePresent: true,
          description: 'Mars parameters'
        },
        jupiter: {
          planetMass: 1.898e27,
          planetRadius: 69911,
          magneticMoment: 1.55e27,
          tiltAngle: 9.6,
          solarDistance: 5.2,
          albedo: 0.343,
          atmospherePresent: true,
          description: 'Jupiter parameters with strong magnetic field'
        },
        venus: {
          planetMass: 4.867e24,
          planetRadius: 6052,
          magneticMoment: 0, // Venus has no significant magnetic field
          tiltAngle: 0,
          solarDistance: 0.72,
          albedo: 0.77,
          atmospherePresent: true,
          description: 'Venus parameters with thick atmosphere'
        },
        mercury: {
          planetMass: 3.301e23,
          planetRadius: 2440,
          magneticMoment: 3.3e19,
          tiltAngle: 0,
          solarDistance: 0.39,
          albedo: 0.068,
          atmospherePresent: false,
          description: 'Mercury parameters'
        }
      };

      const defaultParams = {
        resolution: 50,
        bounds: {
          min: { x: -20000000, y: -20000000, z: -20000000 }, // 20,000 km
          max: { x: 20000000, y: 20000000, z: 20000000 }
        }
      };

      res.json({
        success: true,
        data: {
          presets,
          defaultParams,
          supportedOverlayTypes: ['radiation_belt', 'magnetic_field', 'temperature_map'],
          usage: {
            example: 'Use preset parameters with /multi-layer endpoint',
            note: 'Adjust resolution based on performance requirements'
          }
        }
      });
    } catch (error) {
      console.error('Error getting overlay presets:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Validate overlay generation parameters
   * POST /api/v1/analytics/overlay/validate
   */
  public async validateParameters(req: Request, res: Response): Promise<void> {
    try {
      const { overlayType, parameters } = req.body;

      if (!overlayType) {
        res.status(400).json({
          success: false,
          message: 'overlayType is required'
        });
        return;
      }

      const validationResults: any = {
        overlayType,
        valid: true,
        warnings: [],
        errors: []
      };

      // Validate based on overlay type
      switch (overlayType) {
        case 'radiation_belt':
          const rbValidation = RadiationBeltSchema.safeParse(parameters);
          if (!rbValidation.success) {
            validationResults.valid = false;
            validationResults.errors = rbValidation.error.errors;
          }
          break;

        case 'magnetic_field':
          const mfValidation = MagneticFieldSchema.safeParse(parameters);
          if (!mfValidation.success) {
            validationResults.valid = false;
            validationResults.errors = mfValidation.error.errors;
          }
          break;

        case 'temperature_map':
          const tmValidation = TemperatureMapSchema.safeParse(parameters);
          if (!tmValidation.success) {
            validationResults.valid = false;
            validationResults.errors = tmValidation.error.errors;
          }
          break;

        default:
          validationResults.valid = false;
          validationResults.errors.push({
            message: `Unknown overlay type: ${overlayType}`,
            validTypes: ['radiation_belt', 'magnetic_field', 'temperature_map']
          });
      }

      // Performance warnings
      if (parameters?.params?.resolution > 100) {
        validationResults.warnings.push('High resolution may impact performance');
      }

      res.json({
        success: true,
        data: validationResults
      });
    } catch (error) {
      console.error('Error validating parameters:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
}