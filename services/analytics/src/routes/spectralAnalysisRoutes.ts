import { Router } from 'express';
import { PhysicalAnalysisController } from '../controllers/physicalAnalysisController';

const router = Router();
const controller = new PhysicalAnalysisController();

/**
 * Spectral analysis routes
 */

// Analyze spectral data
router.post('/analyze', controller.analyzeSpectrum.bind(controller));

// Get spectral line database
router.get('/lines', controller.getSpectralLines.bind(controller));

export default router;