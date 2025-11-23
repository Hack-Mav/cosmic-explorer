import { Request, Response } from 'express';
import { PhysicalAnalysisService } from '../services/physicalAnalysisService';
import { SpectralAnalysisService } from '../services/spectralAnalysisService';
import { CelestialObject } from '@cosmic-explorer/types';
import { z } from 'zod';

const physicalAnalysisService = new PhysicalAnalysisService();
const spectralAnalysisService = new SpectralAnalysisService();

/**
 * Request schemas for validation
 */
const AnalyzeObjectSchema = z.object({
  object: z.object({
    id: z.string(),
    name: z.string(),
    physicalProperties: z.object({
      mass: z.number().positive().optional(),
      radius: z.number().positive().optional(),
      density: z.number().positive().optional(),
      gravity: z.number().positive().optional(),
      temperature: z.number().positive().optional(),
      luminosity: z.number().positive().optional(),
      rotationPeriod: z.number().positive().optional()
    })
  })
});

const SpectralAnalysisSchema = z.object({
  wavelengths: z.array(z.number().positive()),
  intensities: z.array(z.number().min(0).max(1)),
  composition: z.object({
    elements: z.array(z.object({
      element: z.string(),
      percentage: z.number().min(0).max(100)
    }))
  }).optional()
});

const GravitationalForceSchema = z.object({
  mass1: z.number().positive(),
  mass2: z.number().positive(),
  distance: z.number().positive()
});

/**
 * Controller for physical property analysis endpoints
 */
export class PhysicalAnalysisController {
  /**
   * Analyze physical properties of a celestial object
   * POST /api/v1/analytics/physical/analyze
   */
  public async analyzeObject(req: Request, res: Response): Promise<void> {
    try {
      const validation = AnalyzeObjectSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid request data',
          errors: validation.error.errors
        });
        return;
      }

      const { object } = validation.data;
      
      // Convert to CelestialObject format (simplified for analysis)
      const celestialObject: Partial<CelestialObject> = {
        id: object.id,
        name: object.name,
        physicalProperties: object.physicalProperties
      };

      const analysis = physicalAnalysisService.analyzePhysicalProperties(celestialObject as CelestialObject);

      res.json({
        success: true,
        data: {
          objectId: object.id,
          objectName: object.name,
          analysis,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error analyzing object:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Analyze spectral data
   * POST /api/v1/analytics/spectral/analyze
   */
  public async analyzeSpectrum(req: Request, res: Response): Promise<void> {
    try {
      const validation = SpectralAnalysisSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid spectral data',
          errors: validation.error.errors
        });
        return;
      }

      const { wavelengths, intensities, composition } = validation.data;

      const analysis = spectralAnalysisService.analyzeSpectrum(
        wavelengths,
        intensities,
        composition
      );

      res.json({
        success: true,
        data: {
          analysis,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error analyzing spectrum:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Calculate gravitational force between objects
   * POST /api/v1/analytics/gravitational-force
   */
  public async calculateGravitationalForce(req: Request, res: Response): Promise<void> {
    try {
      const validation = GravitationalForceSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for gravitational force calculation',
          errors: validation.error.errors
        });
        return;
      }

      const { mass1, mass2, distance } = validation.data;

      const force = physicalAnalysisService.calculateGravitationalForce(mass1, mass2, distance);
      const tidalForce = physicalAnalysisService.calculateTidalForce(mass1, mass2, distance, 1000); // Assume 1km radius for tidal calc

      res.json({
        success: true,
        data: {
          gravitationalForce: force,
          tidalForce,
          parameters: { mass1, mass2, distance },
          units: {
            force: 'N (Newtons)',
            tidalForce: 'N/m (Newtons per meter)',
            mass: 'kg',
            distance: 'm'
          },
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error calculating gravitational force:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Get physical constants reference
   * GET /api/v1/analytics/constants
   */
  public async getPhysicalConstants(req: Request, res: Response): Promise<void> {
    try {
      const { PHYSICAL_CONSTANTS } = await import('../services/physicalAnalysisService');
      
      res.json({
        success: true,
        data: {
          constants: PHYSICAL_CONSTANTS,
          descriptions: {
            GRAVITATIONAL_CONSTANT: 'Universal gravitational constant (m³ kg⁻¹ s⁻²)',
            SOLAR_MASS: 'Mass of the Sun (kg)',
            SOLAR_RADIUS: 'Radius of the Sun (m)',
            SOLAR_LUMINOSITY: 'Luminosity of the Sun (W)',
            EARTH_MASS: 'Mass of Earth (kg)',
            EARTH_RADIUS: 'Radius of Earth (m)',
            STEFAN_BOLTZMANN: 'Stefan-Boltzmann constant (W m⁻² K⁻⁴)',
            SPEED_OF_LIGHT: 'Speed of light in vacuum (m/s)'
          }
        }
      });
    } catch (error) {
      console.error('Error getting physical constants:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Get spectral line database
   * GET /api/v1/analytics/spectral/lines
   */
  public async getSpectralLines(req: Request, res: Response): Promise<void> {
    try {
      const { SPECTRAL_LINE_DATABASE } = await import('../services/spectralAnalysisService');
      
      // Optional filtering by element
      const element = req.query.element as string;
      let lines = SPECTRAL_LINE_DATABASE;
      
      if (element) {
        lines = lines.filter(line => line.element.toLowerCase() === element.toLowerCase());
      }

      res.json({
        success: true,
        data: {
          spectralLines: lines,
          totalLines: lines.length,
          elements: [...new Set(SPECTRAL_LINE_DATABASE.map(line => line.element))].sort()
        }
      });
    } catch (error) {
      console.error('Error getting spectral lines:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Calculate escape velocity for an object
   * POST /api/v1/analytics/escape-velocity
   */
  public async calculateEscapeVelocity(req: Request, res: Response): Promise<void> {
    try {
      const { mass, radius } = req.body;
      
      if (!mass || !radius || mass <= 0 || radius <= 0) {
        res.status(400).json({
          success: false,
          message: 'Valid mass (kg) and radius (km) are required'
        });
        return;
      }

      const escapeVelocity = physicalAnalysisService.calculateEscapeVelocity(mass, radius);
      const surfaceArea = physicalAnalysisService.calculateSurfaceArea(radius);
      const volume = physicalAnalysisService.calculateVolume(radius);

      res.json({
        success: true,
        data: {
          escapeVelocity,
          surfaceArea,
          volume,
          parameters: { mass, radius },
          units: {
            escapeVelocity: 'm/s',
            surfaceArea: 'm²',
            volume: 'm³',
            mass: 'kg',
            radius: 'km'
          },
          comparisons: {
            earthEscapeVelocity: 11180, // m/s
            lightSpeed: 299792458 // m/s
          }
        }
      });
    } catch (error) {
      console.error('Error calculating escape velocity:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
}