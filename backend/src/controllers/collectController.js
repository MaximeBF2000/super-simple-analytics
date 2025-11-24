import crypto from 'crypto'
import geoip from 'geoip-lite'
import db from '../db/db.js'
import {
  parseUserAgent,
  extractReferrerDomain
} from '../utils/deviceDetector.js'

/**
 * Reçoit et stocke un hit de tracking
 */
export async function collectHit(req, res) {
  try {
    const {
      tracking_id,
      url_path,
      referrer,
      session_id,
      session_started_at,
      visitor_id,
      timezone,
      language,
      screen_width,
      screen_height,
      timezone_offset
    } = req.body

    // Validation basique
    if (!tracking_id || !session_id || !visitor_id) {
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
    const ipAddress = getClientIp(req)
    const ipHash = hashIp(ipAddress, userAgent)
    const geo = ipAddress ? geoip.lookup(ipAddress) : null

    const geoCountry = geo?.country || null
    const geoRegion = geo?.region || null
    const geoCity = geo?.city || null
    const geoLat = Array.isArray(geo?.ll) ? geo.ll[0] : null
    const geoLon = Array.isArray(geo?.ll) ? geo.ll[1] : null

    // Nettoyer les informations venant du client
    const sanitizedScreenWidth =
      typeof screen_width === 'number' && screen_width > 0 ? screen_width : null
    const sanitizedScreenHeight =
      typeof screen_height === 'number' && screen_height > 0
        ? screen_height
        : null
    const sanitizedTimezone =
      typeof timezone === 'string' && timezone.length <= 64 ? timezone : null
    const sanitizedLanguage =
      typeof language === 'string' && language.length <= 16 ? language : null
    const sanitizedTzOffset =
      typeof timezone_offset === 'number'
        ? timezone_offset
        : new Date().getTimezoneOffset()

    const sessionStartedAt = parseDateOrNull(session_started_at)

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
        user_agent, device_type, os, browser,
        session_id, visitor_id, session_started_at,
        language, timezone, timezone_offset,
        screen_width, screen_height,
        is_unique_session, ip_hash, ip_country, ip_region, ip_city,
        latitude, longitude, country
      ) VALUES (?, datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        visitor_id || null,
        sessionStartedAt,
        sanitizedLanguage,
        sanitizedTimezone,
        sanitizedTzOffset,
        sanitizedScreenWidth,
        sanitizedScreenHeight,
        isUniqueSession,
        ipHash,
        geoCountry,
        geoRegion,
        geoCity,
        geoLat,
        geoLon,
        geoCountry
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

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) {
    const ip = forwarded.split(',')[0].trim()
    if (ip) return normalizeIp(ip)
  }
  return normalizeIp(req.socket?.remoteAddress || req.ip || '')
}

function normalizeIp(ip) {
  if (!ip) return null
  // Supprimer IPv6 prefix ::ffff:
  return ip.replace(/^::ffff:/, '')
}

function hashIp(ip, userAgent) {
  if (!ip) return null
  const day = new Date().toISOString().slice(0, 10)
  const payload = `${ip}|${userAgent || ''}|${day}`
  return crypto.createHash('sha256').update(payload).digest('hex')
}

function parseDateOrNull(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString()
}
