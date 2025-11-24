import db from './db.js'
import {
  parseUserAgent,
  extractReferrerDomain
} from '../utils/deviceDetector.js'
import crypto from 'crypto'
import geoip from 'geoip-lite'

// Generate a random user agent based on device type, OS, and browser
function generateUserAgent(deviceType, os, browser) {
  const userAgents = {
    desktop: {
      'Windows 10/11': {
        Chrome: [
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'
        ],
        Firefox: [
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0'
        ],
        Edge: [
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0'
        ]
      },
      macOS: {
        Chrome: [
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36'
        ],
        Safari: [
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
        ],
        Firefox: [
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0'
        ]
      },
      Linux: {
        Chrome: [
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36'
        ],
        Firefox: [
          'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0'
        ]
      }
    },
    mobile: {
      Android: {
        Chrome: [
          'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
          'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36',
          'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36'
        ],
        'Samsung Internet': [
          'Mozilla/5.0 (Linux; Android 13; SAMSUNG SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36'
        ]
      },
      iOS: {
        Safari: [
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
          'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
        ],
        Chrome: [
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1'
        ]
      }
    },
    tablet: {
      iOS: {
        Safari: [
          'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
          'Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'
        ]
      },
      Android: {
        Chrome: [
          'Mozilla/5.0 (Linux; Android 13; SM-X906B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Linux; Android 12; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36'
        ]
      }
    }
  }

  const deviceAgents = userAgents[deviceType]
  if (!deviceAgents) return generateFallbackUserAgent(deviceType, os, browser)

  const osAgents = deviceAgents[os]
  if (!osAgents) return generateFallbackUserAgent(deviceType, os, browser)

  const browserAgents = osAgents[browser]
  if (!browserAgents || browserAgents.length === 0) {
    return generateFallbackUserAgent(deviceType, os, browser)
  }

  return browserAgents[Math.floor(Math.random() * browserAgents.length)]
}

function generateFallbackUserAgent(deviceType, os, browser) {
  if (deviceType === 'mobile') {
    return 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  } else if (deviceType === 'tablet') {
    return 'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1'
  } else {
    return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  }
}

// Generate realistic screen dimensions based on device type
function generateScreenDimensions(deviceType) {
  const dimensions = {
    desktop: [
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1536, height: 864 },
      { width: 1680, height: 1050 }
    ],
    mobile: [
      { width: 390, height: 844 }, // iPhone
      { width: 393, height: 852 },
      { width: 360, height: 800 }, // Android
      { width: 375, height: 667 },
      { width: 414, height: 896 },
      { width: 428, height: 926 }
    ],
    tablet: [
      { width: 768, height: 1024 }, // iPad
      { width: 810, height: 1080 },
      { width: 820, height: 1180 },
      { width: 1024, height: 1366 }
    ]
  }

  const options = dimensions[deviceType] || dimensions.desktop
  return options[Math.floor(Math.random() * options.length)]
}

// Generate realistic URL paths
function generateUrlPath() {
  const paths = [
    '/',
    '/home',
    '/about',
    '/contact',
    '/pricing',
    '/features',
    '/blog',
    '/blog/post-1',
    '/blog/post-2',
    '/blog/post-3',
    '/products',
    '/products/item-1',
    '/products/item-2',
    '/services',
    '/faq',
    '/docs',
    '/docs/getting-started',
    '/docs/api',
    '/login',
    '/signup',
    '/dashboard',
    '/settings',
    '/help',
    '/support',
    '/terms',
    '/privacy'
  ]

  // Sometimes add query parameters
  const path = paths[Math.floor(Math.random() * paths.length)]
  const queries = [
    '',
    '?ref=google',
    '?utm_source=newsletter',
    '?utm_campaign=summer',
    '?source=social',
    '?plan=pro',
    '?trial=true'
  ]

  return (
    path +
    (Math.random() > 0.7
      ? queries[Math.floor(Math.random() * queries.length)]
      : '')
  )
}

// Generate realistic referrers
function generateReferrer() {
  const referrers = [
    null, // Direct traffic (30% chance)
    'https://www.google.com/search?q=analytics',
    'https://www.google.com/search?q=web+analytics',
    'https://www.google.com/search?q=privacy+friendly+analytics',
    'https://www.bing.com/search?q=analytics',
    'https://duckduckgo.com/?q=analytics',
    'https://www.reddit.com/r/webdev',
    'https://www.reddit.com/r/analytics',
    'https://news.ycombinator.com/item?id=123456',
    'https://twitter.com/user/status/123456',
    'https://www.linkedin.com/feed/update/123456',
    'https://www.facebook.com/',
    'https://github.com/',
    'https://stackoverflow.com/questions/123456',
    'https://medium.com/@user/article',
    'https://dev.to/user/article',
    'https://example.com/',
    'https://another-site.com/blog/post'
  ]

  return referrers[Math.floor(Math.random() * referrers.length)]
}

// Generate realistic timezone
function generateTimezone() {
  const timezones = [
    'America/New_York',
    'America/Los_Angeles',
    'America/Chicago',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Asia/Dubai',
    'Australia/Sydney',
    'America/Toronto',
    'America/Mexico_City',
    'Europe/Madrid',
    'Europe/Rome',
    'Asia/Singapore',
    'America/Sao_Paulo'
  ]

  return timezones[Math.floor(Math.random() * timezones.length)]
}

// Generate timezone offset (in minutes)
function generateTimezoneOffset(timezone) {
  // Rough estimates for common timezones
  const offsets = {
    'America/New_York': -300, // EST/EDT
    'America/Los_Angeles': -480, // PST/PDT
    'America/Chicago': -360, // CST/CDT
    'Europe/London': 0, // GMT/BST
    'Europe/Paris': 60, // CET/CEST
    'Europe/Berlin': 60,
    'Asia/Tokyo': 540,
    'Asia/Shanghai': 480,
    'Asia/Dubai': 240,
    'Australia/Sydney': 660,
    'America/Toronto': -300,
    'America/Mexico_City': -360,
    'Europe/Madrid': 60,
    'Europe/Rome': 60,
    'Asia/Singapore': 480,
    'America/Sao_Paulo': -180
  }

  return offsets[timezone] || 0
}

// Generate realistic language
function generateLanguage() {
  const languages = [
    'en-US',
    'en-GB',
    'fr-FR',
    'de-DE',
    'es-ES',
    'it-IT',
    'pt-BR',
    'ja-JP',
    'zh-CN',
    'ko-KR',
    'ru-RU',
    'nl-NL',
    'pl-PL',
    'sv-SE',
    'da-DK',
    'no-NO'
  ]

  return languages[Math.floor(Math.random() * languages.length)]
}

// Generate realistic IP address (for geo lookup)
function generateRandomIP() {
  // Generate random IPs from different countries
  const ipRanges = [
    { start: '8.8.8.0', end: '8.8.8.255' }, // US
    { start: '1.1.1.0', end: '1.1.1.255' }, // US
    { start: '185.199.108.0', end: '185.199.108.255' }, // Various
    { start: '151.101.0.0', end: '151.101.255.255' }, // Various
    { start: '172.217.0.0', end: '172.217.255.255' }, // Google
    { start: '104.16.0.0', end: '104.16.255.255' }, // Cloudflare
    { start: '13.107.42.0', end: '13.107.42.255' }, // Microsoft
    { start: '192.30.252.0', end: '192.30.252.255' } // GitHub
  ]

  const range = ipRanges[Math.floor(Math.random() * ipRanges.length)]
  const startParts = range.start.split('.').map(Number)
  const endParts = range.end.split('.').map(Number)

  const ip = startParts
    .map((start, i) => {
      const end = endParts[i]
      return Math.floor(Math.random() * (end - start + 1)) + start
    })
    .join('.')

  return ip
}

// Generate visitor ID (following the pattern from tracking.md)
function generateVisitorId() {
  const timestamp = Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000 // Random time in last 30 days
  const random = crypto.randomBytes(4).toString('hex')
  return `vis_${timestamp}_${random}`
}

// Generate session ID (following the pattern from tracking.md)
function generateSessionId() {
  const timestamp = Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000
  const random = crypto.randomBytes(4).toString('hex')
  return `sess_${timestamp}_${random}`
}

// Hash IP (same logic as collectController)
function hashIp(ip, userAgent, date) {
  if (!ip) return null
  const day = date.toISOString().slice(0, 10)
  const payload = `${ip}|${userAgent || ''}|${day}`
  return crypto.createHash('sha256').update(payload).digest('hex')
}

// Generate a random date within the last N days
function generateRandomDate(daysBack = 30) {
  const now = new Date()
  const daysAgo = Math.floor(Math.random() * daysBack)
  const hoursAgo = Math.floor(Math.random() * 24)
  const minutesAgo = Math.floor(Math.random() * 60)
  const secondsAgo = Math.floor(Math.random() * 60)

  const date = new Date(now)
  date.setDate(date.getDate() - daysAgo)
  date.setHours(date.getHours() - hoursAgo)
  date.setMinutes(date.getMinutes() - minutesAgo)
  date.setSeconds(date.getSeconds() - secondsAgo)

  return date
}

// Main seed function
async function seedPageviews(siteTrackingId, numberOfPageviews) {
  console.log(`\n🌱 Starting seed for site ID: ${siteTrackingId}`)
  console.log(`📊 Generating ${numberOfPageviews} pageviews...\n`)

  // Verify site exists
  const site = await db.getAsync(
    'SELECT id, name, tracking_id FROM sites WHERE tracking_id = ?',
    [siteTrackingId]
  )
  if (!site) {
    console.error(`❌ Site with tracking ID ${siteTrackingId} not found!`)
    process.exit(1)
  }

  console.log(`✓ Found site: ${site.name} (${site.tracking_id})\n`)

  // Device/OS/Browser combinations
  const deviceConfigs = [
    {
      deviceType: 'desktop',
      os: 'Windows 10/11',
      browser: 'Chrome',
      weight: 35
    },
    {
      deviceType: 'desktop',
      os: 'Windows 10/11',
      browser: 'Firefox',
      weight: 8
    },
    { deviceType: 'desktop', os: 'Windows 10/11', browser: 'Edge', weight: 7 },
    { deviceType: 'desktop', os: 'macOS', browser: 'Chrome', weight: 15 },
    { deviceType: 'desktop', os: 'macOS', browser: 'Safari', weight: 10 },
    { deviceType: 'desktop', os: 'macOS', browser: 'Firefox', weight: 3 },
    { deviceType: 'desktop', os: 'Linux', browser: 'Chrome', weight: 5 },
    { deviceType: 'desktop', os: 'Linux', browser: 'Firefox', weight: 2 },
    { deviceType: 'mobile', os: 'Android', browser: 'Chrome', weight: 8 },
    {
      deviceType: 'mobile',
      os: 'Android',
      browser: 'Samsung Internet',
      weight: 2
    },
    { deviceType: 'mobile', os: 'iOS', browser: 'Safari', weight: 4 },
    { deviceType: 'mobile', os: 'iOS', browser: 'Chrome', weight: 1 },
    { deviceType: 'tablet', os: 'iOS', browser: 'Safari', weight: 0.5 },
    { deviceType: 'tablet', os: 'Android', browser: 'Chrome', weight: 0.5 }
  ]

  // Create weighted selection array
  const weightedConfigs = []
  deviceConfigs.forEach(config => {
    for (let i = 0; i < config.weight * 10; i++) {
      weightedConfigs.push(config)
    }
  })

  // Track sessions to determine is_unique_session
  const seenSessions = new Set()
  let inserted = 0
  const batchSize = 100

  // Generate pageviews
  for (let i = 0; i < numberOfPageviews; i++) {
    if (i > 0 && i % batchSize === 0) {
      console.log(
        `  Progress: ${i}/${numberOfPageviews} (${Math.round(
          (i / numberOfPageviews) * 100
        )}%)`
      )
    }

    // Select random device config
    const config =
      weightedConfigs[Math.floor(Math.random() * weightedConfigs.length)]

    // Generate user agent
    const userAgent = generateUserAgent(
      config.deviceType,
      config.os,
      config.browser
    )

    // Generate date (spread over last 30 days)
    const occurredAt = generateRandomDate(30)

    // Generate URL path
    const urlPath = generateUrlPath()

    // Generate referrer
    const referrer = generateReferrer()
    const referrerDomain = extractReferrerDomain(referrer)

    // Generate visitor and session IDs
    const visitorId = generateVisitorId()
    const sessionId = generateSessionId()

    // Check if this is a unique session
    const sessionKey = `${site.id}_${sessionId}`
    const isUniqueSession = seenSessions.has(sessionKey) ? 0 : 1
    if (isUniqueSession === 1) {
      seenSessions.add(sessionKey)
    }

    // Generate session start time (same day as occurred_at, random time)
    const sessionStartedAt = new Date(occurredAt)
    sessionStartedAt.setHours(Math.floor(Math.random() * 24))
    sessionStartedAt.setMinutes(Math.floor(Math.random() * 60))

    // Generate screen dimensions
    const screen = generateScreenDimensions(config.deviceType)

    // Generate timezone and language
    const timezone = generateTimezone()
    const timezoneOffset = generateTimezoneOffset(timezone)
    const language = generateLanguage()

    // Generate IP and geo data
    const ip = generateRandomIP()
    const geo = geoip.lookup(ip)
    const ipHash = hashIp(ip, userAgent, occurredAt)

    // Parse user agent to get device info (double-check)
    const parsed = parseUserAgent(userAgent)

    // Insert pageview
    await db.runAsync(
      `INSERT INTO pageviews (
        site_id, occurred_at, url_path, referrer, referrer_domain,
        user_agent, device_type, os, browser,
        session_id, visitor_id, session_started_at,
        language, timezone, timezone_offset,
        screen_width, screen_height,
        is_unique_session, ip_hash, ip_country, ip_region, ip_city,
        latitude, longitude, country
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        site.id,
        occurredAt.toISOString(),
        urlPath,
        referrer,
        referrerDomain,
        userAgent,
        parsed.deviceType || config.deviceType,
        parsed.os || config.os,
        parsed.browser || config.browser,
        sessionId,
        visitorId,
        sessionStartedAt.toISOString(),
        language,
        timezone,
        timezoneOffset,
        screen.width,
        screen.height,
        isUniqueSession,
        ipHash,
        geo?.country || null,
        geo?.region || null,
        geo?.city || null,
        Array.isArray(geo?.ll) ? geo.ll[0] : null,
        Array.isArray(geo?.ll) ? geo.ll[1] : null,
        geo?.country || null
      ]
    )

    inserted++
  }

  console.log(`\n✅ Successfully inserted ${inserted} pageviews!`)
  console.log(`📈 Unique sessions: ${seenSessions.size}`)

  // Get some stats
  const stats = await db.getAsync(
    `SELECT 
      COUNT(*) as total,
      COUNT(DISTINCT visitor_id) as unique_visitors,
      COUNT(DISTINCT session_id) as unique_sessions,
      COUNT(DISTINCT url_path) as unique_pages
    FROM pageviews 
    WHERE site_id = ?`,
    [site.id]
  )

  console.log(`\n📊 Statistics:`)
  console.log(`   Total pageviews: ${stats.total}`)
  console.log(`   Unique visitors: ${stats.unique_visitors}`)
  console.log(`   Unique sessions: ${stats.unique_sessions}`)
  console.log(`   Unique pages: ${stats.unique_pages}\n`)
}

// Main execution
async function main() {
  let scriptName = process.argv[2]
  let siteTrackingId = process.argv[3] || null
  let numberOfPageviews = process.argv[4] || '1000'

  if (scriptName !== 'fill_specific_site_with_pageviews') {
    console.error(
      '❌ Invalid seed name. Use: --name=fill_specific_site_with_pageviews'
    )
    process.exit(1)
  }

  if (!siteTrackingId) {
    console.error('❌ Missing required argument: --site-id')
    process.exit(1)
  }

  numberOfPageviews = parseInt(numberOfPageviews, 10)
  if (isNaN(numberOfPageviews) || numberOfPageviews < 1) {
    console.error('❌ Invalid number-of-pageviews. Must be a positive number.')
    process.exit(1)
  }

  try {
    await seedPageviews(siteTrackingId, numberOfPageviews)
    process.exit(0)
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }
}

// Run if executed directly
main()
