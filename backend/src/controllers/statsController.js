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

    // visitors_total (distinct visitor_id)
    const visitorsResult = await db.getAsync(
      `SELECT COUNT(DISTINCT visitor_id) as total
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?`,
      [id, from, to]
    )
    const visitors_total = visitorsResult?.total || 0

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
      console.log(
        `[DEBUG] Hourly timeseries (${timeseries.length} points):`,
        timeseries
      )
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

    // top_referrers (inclure "Direct" pour les referrers NULL)
    const topReferrers = await db.allAsync(
      `SELECT 
         COALESCE(referrer_domain, 'Direct') as referrer_domain,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
       GROUP BY COALESCE(referrer_domain, 'Direct')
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

    // countries breakdown
    const countries = await db.allAsync(
      `SELECT 
         COALESCE(ip_country, country, 'Unknown') as country,
         COUNT(*) as views
       FROM pageviews
       WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ?
       GROUP BY COALESCE(ip_country, country, 'Unknown')
       ORDER BY views DESC
       LIMIT 50`,
      [id, from, to]
    )

    res.json({
      top_pages: topPages.map(row => ({
        path: row.path,
        views: row.views
      })),
      top_referrers: topReferrers.map(row => ({
        referrer_domain: row.referrer_domain || 'Direct',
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
      countries: countries.map(row => ({
        country: row.country,
        views: row.views
      }))
    })
  } catch (error) {
    console.error('Get breakdown error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Récupère les événements (pageviews) d'un site avec pagination
 * GET /api/sites/:id/events
 */
export async function getEvents(req, res) {
  try {
    const { id } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const offset = (page - 1) * limit

    // Vérifier que le site existe et appartient à l'utilisateur
    const site = await db.getAsync(
      'SELECT id FROM sites WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    )

    if (!site) {
      return res.status(404).json({ error: 'Site not found' })
    }

    // Récupérer le total d'événements
    const totalResult = await db.getAsync(
      'SELECT COUNT(*) as total FROM pageviews WHERE site_id = ?',
      [id]
    )
    const total = totalResult?.total || 0

    // Récupérer les événements paginés (plus récents en premier)
    const events = await db.allAsync(
      `SELECT 
        id,
        occurred_at,
        url_path,
        referrer,
        referrer_domain,
        device_type,
        os,
        browser,
        session_id,
        visitor_id,
        is_unique_session
      FROM pageviews
      WHERE site_id = ?
      ORDER BY occurred_at DESC
      LIMIT ? OFFSET ?`,
      [id, limit, offset]
    )

    res.json({
      events: events.map(row => ({
        id: row.id,
        occurred_at: row.occurred_at,
        url_path: row.url_path,
        referrer: row.referrer,
        referrer_domain: row.referrer_domain,
        device_type: row.device_type,
        os: row.os,
        browser: row.browser,
        session_id: row.session_id,
        visitor_id: row.visitor_id,
        is_unique_session: row.is_unique_session === 1
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get events error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
