import jwt from 'jsonwebtoken';
import config from '../config/config.js';

/**
 * Middleware d'authentification JWT
 * Vérifie le token dans le header Authorization: Bearer <token>
 * Attache req.user = { id, email } si valide
 */
export function authMiddleware(req, res, next) {
  try {
    // Récupérer le token depuis le header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7); // Enlever "Bearer "

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Vérifier et décoder le token
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      
      // Attacher les infos utilisateur à la requête
      req.user = {
        id: decoded.userId,
        email: decoded.email,
      };
      
      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired' });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Invalid token' });
      }
      throw error;
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ error: 'Authentication error' });
  }
}

