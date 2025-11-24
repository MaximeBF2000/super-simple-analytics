import db from '../db/db.js'
import { parseDateRange } from '../utils/dateRange.js'

/**
 * Récupère les stats overview d'un site
 * GET /api/sites/:id/stats/overview
 */
export async function getOverview(req, res) {
  try {
    const { id } = req.params
    const { from, to, hoursDiff } = parseDateRange(req)

    // Vérifier que le site existe et appartient à l'utilisateur
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    // pageviews_total
    // Utiliser >= et <= au lieu de BETWEEN pour être plus explicite
    const pageviewsResult = await db.getAsync(
      `SELECT COUNT(*) as total 
       FROM pageviews 
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?`,
      [id, from, to]
    )
    const pageviews_total = pageviewsResult?.total || 0

    // sessions_total (SUM de is_unique_session)
    const sessionsResult = await db.getAsync(
      `SELECT SUM(is_unique_session) as total 
       FROM pageviews 
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?`,
      [id, from, to]
    )
    const sessions_total = sessionsResult?.total || 0

    // visitors_total (pour V1 = sessions_total)
    const visitors_total = sessions_total

    // timeseries : par heure si intervalle ≤ 48h, sinon par jour
    // Utiliser hoursDiff calculé dans parseDateRange
    let timeseries

    console.log(`[DEBUG] hoursDiff: ${hoursDiff}, from: ${from}, to: ${to}`)

    if (hoursDiff <= 48) {
      // Grouper par heure
      timeseries = await db.allAsync(
        `SELECT 
           strftime('%Y-%m-%d %H:00:00', occurred_at) as date,
           COUNT(*) as pageviews
         FROM pageviews
         WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
         GROUP BY strftime('%Y-%m-%d %H:00:00', occurred_at)
         ORDER BY date ASC`,
        [id, from, to]
      )
      console.log(`[DEBUG] Hourly timeseries (${timeseries.length} points):`, timeseries)
    } else {
      // Grouper par jour
      timeseries = await db.allAsync(
        `SELECT 
           date(occurred_at) as date,
           COUNT(*) as pageviews
         FROM pageviews
         WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
         GROUP BY date(occurred_at)
         ORDER BY date ASC`,
        [id, from, to]
      )
    }

    res.json({
      pageviews_total,
      sessions_total,
      visitors_total,
      timeseries: timeseries.map(row => ({
        date: row.date,
        pageviews: row.pageviews
      }))
    })
  } catch (error) {
    console.error('Get overview error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Récupère les stats breakdown d'un site
 * GET /api/sites/:id/stats/breakdown
 */
export async function getBreakdown(req, res) {
  try {
    const { id } = req.params
    const { from, to } = parseDateRange(req)

    // Vérifier que le site existe et appartient à l'utilisateur
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    // top_pages
    const topPages = await db.allAsync(
      `SELECT 
         url_path as path,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
       GROUP BY url_path
       ORDER BY views DESC
       LIMIT 50`,
      [id, from, to]
    )

    // top_referrers (inclure "Unknown" pour les referrers NULL)
    const topReferrers = await db.allAsync(
      `SELECT 
         COALESCE(referrer_domain, 'Unknown') as referrer_domain,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
       GROUP BY COALESCE(referrer_domain, 'Unknown')
       ORDER BY views DESC
       LIMIT 50`,
      [id, from, to]
    )

    // devices
    const devices = await db.allAsync(
      `SELECT 
         device_type as type,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
       GROUP BY device_type
       ORDER BY views DESC`,
      [id, from, to]
    )

    // os
    const os = await db.allAsync(
      `SELECT 
         os,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ? AND os IS NOT NULL
       GROUP BY os
       ORDER BY views DESC
       LIMIT 20`,
      [id, from, to]
    )

    // browsers
    const browsers = await db.allAsync(
      `SELECT 
         browser,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ? AND browser IS NOT NULL
       GROUP BY browser
       ORDER BY views DESC
       LIMIT 20`,
      [id, from, to]
    )

    // countries (pour V1, retourner tableau vide)
    const countries = []

    res.json({
      top_pages: topPages.map(row => ({
        path: row.path,
        views: row.views
      })),
      top_referrers: topReferrers.map(row => ({
        referrer_domain: row.referrer_domain,
        views: row.views
      })),
      devices: devices.map(row => ({
        type: row.type || 'unknown',
        views: row.views
      })),
      os: os.map(row => ({
        name: row.os || 'unknown',
        views: row.views
      })),
      browsers: browsers.map(row => ({
        name: row.browser || 'unknown',
        views: row.views
      })),
      countries
    })
  } catch (error) {
    console.error('Get breakdown error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

