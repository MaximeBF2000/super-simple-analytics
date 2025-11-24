import db from '../db/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';

/**
 * Login : authentifie un utilisateur et retourne un JWT
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Validation basique
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Récupérer l'utilisateur par email
    const user = await db.getAsync(
      'SELECT id, email, password_hash FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Vérifier le mot de passe
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Générer le JWT
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
      },
      config.jwtSecret,
      { expiresIn: '7d' } // Token valide 7 jours
    );

    // Retourner le token et les infos utilisateur (sans le password_hash)
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Logout : pour JWT stateless, on ne fait rien côté serveur
 * Le client doit simplement supprimer le token
 */
export function logout(req, res) {
  // Pour JWT stateless, pas de logique serveur nécessaire
  // Le client supprime simplement le token du localStorage
  res.json({ message: 'Logged out successfully' });
}

