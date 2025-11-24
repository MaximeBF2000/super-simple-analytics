/**
 * Parse le user-agent pour extraire des informations détaillées
 */
export function parseUserAgent(userAgent) {
  if (!userAgent) {
    return {
      deviceType: 'unknown',
      os: 'unknown',
      browser: 'unknown'
    }
  }

  const ua = userAgent.toLowerCase()

  // Device Type
  let deviceType = 'desktop'
  if (ua.includes('tablet') || ua.includes('ipad')) {
    deviceType = 'tablet'
  } else if (
    ua.includes('mobile') ||
    ua.includes('android') ||
    ua.includes('iphone') ||
    ua.includes('ipod')
  ) {
    deviceType = 'mobile'
  }

  // OS Detection
  let os = 'unknown'
  if (ua.includes('windows')) {
    if (ua.includes('windows nt 10.0')) os = 'Windows 10/11'
    else if (ua.includes('windows nt 6.3')) os = 'Windows 8.1'
    else if (ua.includes('windows nt 6.2')) os = 'Windows 8'
    else if (ua.includes('windows nt 6.1')) os = 'Windows 7'
    else os = 'Windows'
  } else if (ua.includes('mac os x') || ua.includes('macintosh')) {
    const match = ua.match(/mac os x (\d+)[._](\d+)/)
    if (match) {
      os = `macOS ${match[1]}.${match[2]}`
    } else {
      os = 'macOS'
    }
  } else if (ua.includes('linux')) {
    os = 'Linux'
  } else if (ua.includes('android')) {
    const match = ua.match(/android (\d+\.?\d*)/)
    if (match) {
      os = `Android ${match[1]}`
    } else {
      os = 'Android'
    }
  } else if (
    ua.includes('iphone') ||
    ua.includes('ipad') ||
    ua.includes('ipod')
  ) {
    const match = ua.match(/os (\d+)[._](\d+)/)
    if (match) {
      os = `iOS ${match[1]}.${match[2]}`
    } else {
      os = 'iOS'
    }
  }

  // Browser Detection
  let browser = 'unknown'
  if (ua.includes('edg/')) {
    browser = 'Edge'
  } else if (ua.includes('chrome/') && !ua.includes('edg/')) {
    const match = ua.match(/chrome\/(\d+)/)
    if (match) {
      browser = `Chrome ${match[1]}`
    } else {
      browser = 'Chrome'
    }
  } else if (ua.includes('firefox/')) {
    const match = ua.match(/firefox\/(\d+)/)
    if (match) {
      browser = `Firefox ${match[1]}`
    } else {
      browser = 'Firefox'
    }
  } else if (ua.includes('safari/') && !ua.includes('chrome/')) {
    browser = 'Safari'
  } else if (ua.includes('opera/') || ua.includes('opr/')) {
    browser = 'Opera'
  }

  return {
    deviceType,
    os,
    browser
  }
}

/**
 * Déduit le type d'appareil à partir du user-agent (compatibilité)
 */
export function detectDeviceType(userAgent) {
  return parseUserAgent(userAgent).deviceType
}

/**
 * Extrait le domaine depuis une URL de referrer
 */
export function extractReferrerDomain(referrer) {
  if (!referrer) return null

  try {
    const url = new URL(referrer)
    return url.hostname
  } catch (e) {
    // Si l'URL est invalide, essayer d'extraire manuellement
    const match = referrer.match(/^https?:\/\/([^\/]+)/)
    return match ? match[1] : null
  }
}
