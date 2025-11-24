import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import cors from 'cors'
import config from './config/config.js'
import { runMigrations } from './db/migrations.js'
import authRouter from './routes/auth.js'
import sitesRouter from './routes/sites.js'
import statsRouter from './routes/stats.js'
import trackerRouter from './routes/tracker.js'
import collectRouter from './routes/collect.js'
import { authMiddleware } from './middleware/authMiddleware.js'

const app = express()

// Middlewares globaux
app.use(helmet())
if (config.nodeEnv === 'development') {
  app.use(morgan('combined'))
}
app.use(express.json())

// CORS : autoriser toutes les origins pour /collect et /tracker.js
// Pour /api, on autorise seulement le frontend en dev (ou toutes en dev pour simplifier)
const corsOptions = {
  origin:
    config.nodeEnv === 'development'
      ? true // Toutes origins en dev
      : process.env.FRONTEND_URL || true, // Configurable en prod
  credentials: false
}
app.use(cors(corsOptions))

// Route de santé temporaire
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' })
})

// Monter les routes
// Routes publiques (tracking)
app.use('/', trackerRouter) // /tracker.js
app.use('/', collectRouter) // /collect

// Routes API protégées
app.use('/api/auth', authRouter)
// Stats routes doivent être avant sites routes car plus spécifiques
app.use('/api/sites', statsRouter) // /api/sites/:id/stats/*
app.use('/api/sites', sitesRouter)

// Route de test protégée (temporaire pour tester l'auth)
app.get('/api/protected', authMiddleware, (req, res) => {
  res.json({
    message: 'Protected route accessed successfully',
    user: req.user
  })
})

// Initialiser DB et migrations
async function initServer() {
  try {
    await runMigrations()

    const PORT = config.port
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('Failed to initialize server:', error)
    process.exit(1)
  }
}

initServer()
