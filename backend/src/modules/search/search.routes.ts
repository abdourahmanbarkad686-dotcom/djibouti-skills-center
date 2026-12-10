import { Router } from 'express';
import { searchController } from './search.controller.js';

const router = Router();

// Public — no auth required so the search bar works on the public nav too
router.get('/', searchController.search);

export { router as searchRouter };