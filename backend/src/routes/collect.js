import express from 'express'
import rateLimit from 'express-rate-limit'
import { collectHit } from '../controllers/collectController.js'

const router = express.Router()

// Rate limiting pour /collect
// Permet 100 requêtes par IP par minute
const collectRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requêtes max par IP
  message: 'Too many requests',
  standardHeaders: true,
  legacyHeaders: false,
})

// POST /collect
router.post('/collect', collectRateLimit, collectHit)

export default router

