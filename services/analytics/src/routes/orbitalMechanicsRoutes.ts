import { Router } from 'express';
import { OrbitalMechanicsController } from '../controllers/orbitalMechanicsController';

const router = Router();
const controller = new OrbitalMechanicsController();

/**
 * Orbital mechanics simulation routes
 */

// Calculate orbital period using Kepler's Third Law
router.post('/period', controller.calculateOrbitalPeriod.bind(controller));

// Predict orbital trajectory
router.post('/trajectory', controller.predictTrajectory.bind(controller));

// Simulate N-body gravitational system
router.post('/n-body', controller.simulateNBodySystem.bind(controller));

// Solve Kepler's equation
router.post('/keplers-equation', controller.solveKeplersEquation.bind(controller));

// Calculate orbital velocity
router.post('/velocity', controller.calculateOrbitalVelocity.bind(controller));

// Calculate gravitational influence (Hill sphere, Roche limit)
router.post('/gravitational-influence', controller.calculateGravitationalInfluence.bind(controller));

export default router;