import { Router } from 'express';
import { DataOverlayController } from '../controllers/dataOverlayController';

const router = Router();
const controller = new DataOverlayController();

/**
 * Data overlay generation routes
 */

// Generate radiation belt overlay
router.post('/radiation-belt', controller.generateRadiationBelt.bind(controller));

// Generate magnetic field overlay
router.post('/magnetic-field', controller.generateMagneticField.bind(controller));

// Generate temperature map overlay
router.post('/temperature-map', controller.generateTemperatureMap.bind(controller));

// Generate multiple overlays for a celestial object
router.post('/multi-layer', controller.generateMultiLayerOverlay.bind(controller));

// Get overlay generation presets
router.get('/presets', controller.getOverlayPresets.bind(controller));

// Validate overlay generation parameters
router.post('/validate', controller.validateParameters.bind(controller));

export default router;