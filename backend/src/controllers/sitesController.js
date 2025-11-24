import db from '../db/db.js'
import { randomBytes } from 'crypto'

/**
 * Liste tous les sites d'un utilisateur
 */
export async function listSites(req, res) {
  try {
    const sites = await db.allAsync(
      'SELECT id, name, domain, tracking_id, created_at FROM sites WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    )

    res.json(sites)
  } catch (error) {
    console.error('List sites error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Crée un nouveau site
 */
export async function createSite(req, res) {
  try {
    const { name, domain } = req.body

    // Validation
    if (!name || !domain) {
      return res.status(400).json({ error: 'Name and domain are required' })
    }

    // Générer un tracking_id unique
    const trackingId = `site_${randomBytes(8).toString('hex')}`

    // Insérer le site
    const result = await db.runAsync(
      'INSERT INTO sites (user_id, name, domain, tracking_id, created_at) VALUES (?, ?, ?, ?, datetime("now"))',
      [req.user.id, name, domain, trackingId]
    )

    // Récupérer le site créé (result contient { lastID, changes })
    const site = await db.getAsync(
      'SELECT id, name, domain, tracking_id, created_at FROM sites WHERE id = ?',
      [result.lastID]
    )

    res.status(201).json(site)
  } catch (error) {
    console.error('Create site error:', error)

    // Gérer l'erreur de tracking_id unique (ne devrait pas arriver avec randomBytes)
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'Tracking ID already exists' })
    }

    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Récupère un site par son ID
 */
export async function getSite(req, res) {
  try {
    const { id } = req.params

    const site = await db.getAsync(
      'SELECT id, name, domain, tracking_id, created_at FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    res.json(site)
  } catch (error) {
    console.error('Get site error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Met à jour un site
 */
export async function updateSite(req, res) {
  try {
    const { id } = req.params
    const { name, domain } = req.body

    // Validation
    if (!name || !domain) {
      return res.status(400).json({ error: 'Name and domain are required' })
    }

    // Vérifier que le site existe et appartient à l'utilisateur
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    // Mettre à jour le site
    await db.runAsync(
      'UPDATE sites SET name = ?, domain = ? WHERE id = ?',
      [name, domain, id]
    )

    // Récupérer le site mis à jour
    const updatedSite = await db.getAsync(
      'SELECT id, name, domain, tracking_id, created_at FROM sites WHERE id = ?',
      [id]
    )

    res.json(updatedSite)
  } catch (error) {
    console.error('Update site error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Supprime un site
 */
export async function deleteSite(req, res) {
  try {
    const { id } = req.params

    // Vérifier que le site existe et appartient à l'utilisateur
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    // Supprimer les pageviews associées (cascade si foreign key activée)
    await db.runAsync('DELETE FROM pageviews WHERE site_id = ?', [id])

    // Supprimer le site
    await db.runAsync('DELETE FROM sites WHERE id = ?', [id])

    res.json({ message: 'Site deleted successfully' })
  } catch (error) {
    console.error('Delete site error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
