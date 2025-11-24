import express from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { getOverview, getBreakdown, getEvents, getMapData } from '../controllers/statsController.js'

const router = express.Router()

// Toutes les routes nécessitent une authentification
router.use(authMiddleware)

// GET /api/sites/:id/stats/overview
router.get('/:id/stats/overview', getOverview)

// GET /api/sites/:id/stats/breakdown
router.get('/:id/stats/breakdown', getBreakdown)

// GET /api/sites/:id/stats/map
router.get('/:id/stats/map', getMapData)

// GET /api/sites/:id/events
router.get('/:id/events', getEvents)

export default router

