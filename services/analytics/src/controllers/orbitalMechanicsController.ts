import { Request, Response } from 'express';
import { OrbitalMechanicsService, OrbitalElements, GravitationalBody } from '../services/orbitalMechanicsService';
import { z } from 'zod';

const orbitalMechanicsService = new OrbitalMechanicsService();

/**
 * Request schemas for validation
 */
const OrbitalElementsSchema = z.object({
  semiMajorAxis: z.number().positive(),
  eccentricity: z.number().min(0).max(0.99),
  inclination: z.number().min(0).max(180),
  longitudeOfAscendingNode: z.number().min(0).max(360),
  argumentOfPeriapsis: z.number().min(0).max(360),
  meanAnomalyAtEpoch: z.number().min(0).max(360),
  epoch: z.string().datetime()
});

const TrajectoryPredictionSchema = z.object({
  elements: OrbitalElementsSchema,
  centralMass: z.number().positive(),
  durationDays: z.number().positive().max(36500), // Max 100 years
  timeStepDays: z.number().positive().max(365).optional()
});

const NBodySimulationSchema = z.object({
  bodies: z.array(z.object({
    id: z.string(),
    name: z.string(),
    mass: z.number().positive(),
    position: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number()
    }),
    velocity: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number()
    })
  })).min(2).max(10), // Limit to reasonable number of bodies
  timeStepSeconds: z.number().positive().max(86400), // Max 1 day
  durationSeconds: z.number().positive().max(31536000) // Max 1 year
});

const OrbitalPeriodSchema = z.object({
  semiMajorAxis: z.number().positive(),
  centralMass: z.number().positive()
});

/**
 * Controller for orbital mechanics simulation endpoints
 */
export class OrbitalMechanicsController {
  /**
   * Calculate orbital period using Kepler's Third Law
   * POST /api/v1/analytics/orbital/period
   */
  public async calculateOrbitalPeriod(req: Request, res: Response): Promise<void> {
    try {
      const validation = OrbitalPeriodSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for orbital period calculation',
          errors: validation.error.errors
        });
        return;
      }

      const { semiMajorAxis, centralMass } = validation.data;

      const period = orbitalMechanicsService.calculateOrbitalPeriod(semiMajorAxis, centralMass);
      const meanMotion = orbitalMechanicsService.calculateMeanMotion(semiMajorAxis, centralMass);

      res.json({
        success: true,
        data: {
          orbitalPeriod: period,
          meanMotion,
          parameters: { semiMajorAxis, centralMass },
          units: {
            period: 'days',
            meanMotion: 'degrees/day',
            semiMajorAxis: 'AU',
            centralMass: 'kg'
          }
        }
      });
    } catch (error) {
      console.error('Error calculating orbital period:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Predict orbital trajectory
   * POST /api/v1/analytics/orbital/trajectory
   */
  public async predictTrajectory(req: Request, res: Response): Promise<void> {
    try {
      const validation = TrajectoryPredictionSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for trajectory prediction',
          errors: validation.error.errors
        });
        return;
      }

      const { elements, centralMass, durationDays, timeStepDays = 1 } = validation.data;

      // Convert epoch string to Date
      const orbitalElements: OrbitalElements = {
        ...elements,
        epoch: new Date(elements.epoch)
      };

      const trajectory = orbitalMechanicsService.predictTrajectory(
        orbitalElements,
        centralMass,
        durationDays,
        timeStepDays
      );

      res.json({
        success: true,
        data: {
          trajectory,
          parameters: {
            elements: orbitalElements,
            centralMass,
            durationDays,
            timeStepDays
          },
          metadata: {
            numPositions: trajectory.positions.length,
            startTime: trajectory.positions[0]?.timestamp,
            endTime: trajectory.positions[trajectory.positions.length - 1]?.timestamp
          }
        }
      });
    } catch (error) {
      console.error('Error predicting trajectory:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Simulate N-body gravitational system
   * POST /api/v1/analytics/orbital/n-body
   */
  public async simulateNBodySystem(req: Request, res: Response): Promise<void> {
    try {
      const validation = NBodySimulationSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid parameters for N-body simulation',
          errors: validation.error.errors
        });
        return;
      }

      const { bodies, timeStepSeconds, durationSeconds } = validation.data;

      const simulation = orbitalMechanicsService.simulateNBodySystem(
        bodies as GravitationalBody[],
        timeStepSeconds,
        durationSeconds
      );

      // Convert Map to object for JSON serialization
      const trajectoriesObj: Record<string, any> = {};
      for (const [bodyId, trajectory] of simulation.trajectories) {
        trajectoriesObj[bodyId] = trajectory;
      }

      res.json({
        success: true,
        data: {
          finalBodies: simulation.bodies,
          trajectories: trajectoriesObj,
          energyConservation: simulation.energyConservation,
          parameters: {
            timeStep: simulation.timeStep,
            totalTime: simulation.totalTime,
            numBodies: bodies.length,
            numSteps: simulation.energyConservation.length
          },
          metadata: {
            energyDrift: this.calculateEnergyDrift(simulation.energyConservation),
            simulationQuality: this.assessSimulationQuality(simulation.energyConservation)
          }
        }
      });
    } catch (error) {
      console.error('Error simulating N-body system:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Solve Kepler's equation for eccentric anomaly
   * POST /api/v1/analytics/orbital/keplers-equation
   */
  public async solveKeplersEquation(req: Request, res: Response): Promise<void> {
    try {
      const { meanAnomaly, eccentricity, tolerance = 1e-8 } = req.body;

      if (typeof meanAnomaly !== 'number' || typeof eccentricity !== 'number') {
        res.status(400).json({
          success: false,
          message: 'Mean anomaly and eccentricity must be numbers'
        });
        return;
      }

      if (eccentricity < 0 || eccentricity >= 1) {
        res.status(400).json({
          success: false,
          message: 'Eccentricity must be between 0 and 1 (exclusive)'
        });
        return;
      }

      const eccentricAnomaly = orbitalMechanicsService.solveKeplersEquation(
        meanAnomaly,
        eccentricity,
        tolerance
      );

      const trueAnomaly = orbitalMechanicsService.calculateTrueAnomaly(
        eccentricAnomaly,
        eccentricity
      );

      res.json({
        success: true,
        data: {
          meanAnomaly,
          eccentricAnomaly,
          trueAnomaly,
          eccentricity,
          units: {
            angles: 'degrees'
          }
        }
      });
    } catch (error) {
      console.error('Error solving Kepler\'s equation:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Calculate orbital velocity at given position
   * POST /api/v1/analytics/orbital/velocity
   */
  public async calculateOrbitalVelocity(req: Request, res: Response): Promise<void> {
    try {
      const { semiMajorAxis, radius, centralMass } = req.body;

      if (!semiMajorAxis || !radius || !centralMass) {
        res.status(400).json({
          success: false,
          message: 'Semi-major axis, radius, and central mass are required'
        });
        return;
      }

      const velocity = orbitalMechanicsService.calculateOrbitalVelocity(
        semiMajorAxis,
        radius,
        centralMass
      );

      res.json({
        success: true,
        data: {
          orbitalVelocity: velocity,
          parameters: { semiMajorAxis, radius, centralMass },
          units: {
            velocity: 'm/s',
            semiMajorAxis: 'AU',
            radius: 'AU',
            centralMass: 'kg'
          }
        }
      });
    } catch (error) {
      console.error('Error calculating orbital velocity:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Calculate Hill sphere and Roche limit
   * POST /api/v1/analytics/orbital/gravitational-influence
   */
  public async calculateGravitationalInfluence(req: Request, res: Response): Promise<void> {
    try {
      const { semiMajorAxis, bodyMass, centralMass, bodyRadius } = req.body;

      if (!semiMajorAxis || !bodyMass || !centralMass) {
        res.status(400).json({
          success: false,
          message: 'Semi-major axis, body mass, and central mass are required'
        });
        return;
      }

      const hillSphere = orbitalMechanicsService.calculateHillSphere(
        semiMajorAxis,
        bodyMass,
        centralMass
      );

      let rocheLimit = null;
      if (bodyRadius) {
        rocheLimit = orbitalMechanicsService.calculateRocheLimit(
          bodyRadius,
          centralMass,
          bodyMass
        );
      }

      res.json({
        success: true,
        data: {
          hillSphere,
          rocheLimit,
          parameters: { semiMajorAxis, bodyMass, centralMass, bodyRadius },
          units: {
            hillSphere: 'm',
            rocheLimit: 'm',
            semiMajorAxis: 'AU',
            bodyMass: 'kg',
            centralMass: 'kg',
            bodyRadius: 'km'
          }
        }
      });
    } catch (error) {
      console.error('Error calculating gravitational influence:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }

  /**
   * Calculate energy drift in simulation
   */
  private calculateEnergyDrift(energyValues: number[]): number {
    if (energyValues.length < 2) return 0;
    
    const initialEnergy = energyValues[0];
    const finalEnergy = energyValues[energyValues.length - 1];
    
    return Math.abs((finalEnergy - initialEnergy) / initialEnergy);
  }

  /**
   * Assess simulation quality based on energy conservation
   */
  private assessSimulationQuality(energyValues: number[]): string {
    const drift = this.calculateEnergyDrift(energyValues);
    
    if (drift < 1e-6) return 'excellent';
    if (drift < 1e-4) return 'good';
    if (drift < 1e-2) return 'acceptable';
    return 'poor';
  }
}