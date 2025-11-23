import { Router } from 'express';
import { PhysicalAnalysisController } from '../controllers/physicalAnalysisController';

const router = Router();
const controller = new PhysicalAnalysisController();

/**
 * Physical analysis routes
 */

// Analyze physical properties of a celestial object
router.post('/analyze', controller.analyzeObject.bind(controller));

// Calculate gravitational force between objects
router.post('/gravitational-force', controller.calculateGravitationalForce.bind(controller));

// Calculate escape velocity
router.post('/escape-velocity', controller.calculateEscapeVelocity.bind(controller));

// Get physical constants reference
router.get('/constants', controller.getPhysicalConstants.bind(controller));

export default router;