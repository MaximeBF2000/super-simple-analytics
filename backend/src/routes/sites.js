import express from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { listSites, createSite, getSite, updateSite, deleteSite } from '../controllers/sitesController.js'

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authMiddleware);

// GET /api/sites
router.get('/', listSites);

// POST /api/sites
router.post('/', createSite);

// GET /api/sites/:id
router.get('/:id', getSite)

// PUT /api/sites/:id
router.put('/:id', updateSite)

// DELETE /api/sites/:id
router.delete('/:id', deleteSite)

export default router;

