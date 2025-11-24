import db from '../db/db.js'
import { parseUserAgent, extractReferrerDomain } from '../utils/deviceDetector.js'

/**
 * Reçoit et stocke un hit de tracking
 */
export async function collectHit(req, res) {
  try {
    const { tracking_id, url_path, referrer, session_id } = req.body

    // Validation basique
    if (!tracking_id) {
      return res.status(204).send() // 204 No Content pour ne pas révéler d'info
    }

    // Récupérer le site par tracking_id
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE tracking_id = ?',
      [tracking_id]
    )

    if (!site) {
      return res.status(204).send() // 204 si tracking_id invalide (ne pas révéler)
    }

    // Extraire les métadonnées
    const userAgent = req.headers['user-agent'] || ''
    const { deviceType, os, browser } = parseUserAgent(userAgent)
    const referrerDomain = extractReferrerDomain(referrer)

    // Déterminer si c'est une session unique
    // Pour V1 : on vérifie si on a déjà un pageview avec ce session_id pour ce site
    // (on ne limite pas à la journée pour simplifier)
    let isUniqueSession = 0
    if (session_id) {
      const existingSession = await db.getAsync(
        'SELECT id FROM pageviews WHERE site_id = ? AND session_id = ? LIMIT 1',
        [site.id, session_id]
      )
      
      if (!existingSession) {
        isUniqueSession = 1
      }
    }

    // Insérer le pageview
    await db.runAsync(
      `INSERT INTO pageviews (
        site_id, occurred_at, url_path, referrer, referrer_domain,
        user_agent, device_type, os, browser, session_id, is_unique_session
      ) VALUES (?, datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        site.id,
        url_path || '/',
        referrer || null,
        referrerDomain || null,
        userAgent || null,
        deviceType,
        os || null,
        browser || null,
        session_id || null,
        isUniqueSession
      ]
    )

    // Retourner 204 No Content
    res.status(204).send()
  } catch (error) {
    console.error('Collect hit error:', error)
    // Retourner 204 même en cas d'erreur pour ne pas révéler d'info
    res.status(204).send()
  }
}

