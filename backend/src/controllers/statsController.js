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

    // unique_pages_per_session: average number of distinct pages per session
    const uniquePagesPerSessionResult = await db.getAsync(
      `SELECT 
        CASE 
          WHEN COUNT(DISTINCT session_id) > 0 
          THEN CAST(SUM(page_count) AS REAL) / COUNT(DISTINCT session_id)
          ELSE 0
        END as avg_pages
      FROM (
        SELECT 
          session_id,
          COUNT(DISTINCT url_path) as page_count
        FROM pageviews
        WHERE site_id = ? AND occurred_at >= ? AND occurred_at <= ? 
          AND session_id IS NOT NULL
        GROUP BY session_id
      )`,
      [id, from, to]
    )
    const unique_pages_per_session = uniquePagesPerSessionResult?.avg_pages || 0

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
      unique_pages_per_session,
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

    // Build WHERE clause with filters
    const filters = []
    const params = []

    // Always filter by site_id
    filters.push('site_id = ?')
    params.push(id)

    // Date range filter
    if (req.query.from && req.query.to) {
      filters.push('occurred_at >= ? AND occurred_at <= ?')
      params.push(req.query.from, req.query.to)
    }

    // Device type filter
    if (req.query.device_type) {
      filters.push('device_type = ?')
      params.push(req.query.device_type)
    }

    // OS filter
    if (req.query.os) {
      filters.push('os = ?')
      params.push(req.query.os)
    }

    // Location filter (city or country)
    if (req.query.location) {
      filters.push('(ip_city LIKE ? OR ip_country LIKE ?)')
      const locationPattern = `%${req.query.location}%`
      params.push(locationPattern, locationPattern)
    }

    // Visitor ID filter
    if (req.query.visitor_id) {
      filters.push('visitor_id LIKE ?')
      params.push(`%${req.query.visitor_id}%`)
    }

    const whereClause = `WHERE ${filters.join(' AND ')}`

    // Récupérer le total d'événements avec filtres
    const totalParams = [...params]
    const totalResult = await db.getAsync(
      `SELECT COUNT(*) as total FROM pageviews ${whereClause}`,
      totalParams
    )
    const total = totalResult?.total || 0

    // Récupérer les événements paginés (plus récents en premier)
    const eventsParams = [...params, limit, offset]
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
        is_unique_session,
        ip_city,
        ip_country
      FROM pageviews
      ${whereClause}
      ORDER BY occurred_at DESC
      LIMIT ? OFFSET ?`,
      eventsParams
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
        is_unique_session: row.is_unique_session === 1,
        ip_city: row.ip_city,
        ip_country: row.ip_country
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

/**
 * Récupère les données de géolocalisation pour la vue Map
 * GET /api/sites/:id/stats/map
 */
export async function getMapData(req, res) {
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

    // Récupérer les pageviews avec géolocalisation (latitude et longitude non null)
    const locations = await db.allAsync(
      `SELECT 
        latitude,
        longitude,
        ip_city,
        ip_country,
        ip_region,
        device_type,
        os,
        browser,
        occurred_at,
        url_path,
        visitor_id
      FROM pageviews
      WHERE site_id = ? 
        AND occurred_at >= ? 
        AND occurred_at <= ?
        AND latitude IS NOT NULL 
        AND longitude IS NOT NULL
      ORDER BY occurred_at DESC`,
      [id, from, to]
    )

    res.json({
      locations: locations.map(row => ({
        latitude: row.latitude,
        longitude: row.longitude,
        city: row.ip_city,
        country: row.ip_country,
        region: row.ip_region,
        device_type: row.device_type,
        os: row.os,
        browser: row.browser,
        occurred_at: row.occurred_at,
        url_path: row.url_path,
        visitor_id: row.visitor_id
      }))
    })
  } catch (error) {
    console.error('Get map data error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
