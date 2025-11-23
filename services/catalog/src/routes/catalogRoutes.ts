import { Router } from 'express';
import { CatalogController } from '../controllers/catalogController';

const router = Router();
const catalogController = new CatalogController();

// CRUD routes
router.post('/objects', catalogController.createObject);
router.get('/objects', catalogController.getObjects);
router.get('/objects/:id', catalogController.getObject);
router.put('/objects/:id', catalogController.updateObject);
router.delete('/objects/:id', catalogController.deleteObject);

// Spatial query routes
router.get('/nearby', catalogController.findNearby);

// Search routes
router.get('/search', catalogController.searchByName);

export default router;
