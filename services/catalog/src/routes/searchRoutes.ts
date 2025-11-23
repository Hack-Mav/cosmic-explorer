import { Router } from 'express';
import { SearchController } from '../controllers/searchController';

const router = Router();
const searchController = new SearchController();

// Autocomplete search
router.get('/autocomplete', searchController.autocomplete);

// Advanced search with filters
router.get('/advanced', searchController.advancedSearch);

// Get filter suggestions
router.get('/filters', searchController.getFilterSuggestions);

// Clear cache (admin only - should add auth middleware in production)
router.post('/cache/clear', searchController.clearCache);

export default router;
