# Tracking & Identity Model

This document summarises what we collect for every pageview, how we generate visitor/session identifiers, and where the data lands in SQLite.

## Overview

SuperSimpleAnalytics uses a privacy-first approach to tracking:
- No cookies required (uses localStorage only)
- No PII (Personally Identifiable Information) collected
- IP addresses are hashed immediately and never stored in clear text
- All tracking happens client-side with minimal server-side processing

## Client‑side data collection

The injected `tracker.js` script is responsible for collecting anonymous context before sending it to `/collect`.

### Identity Management

| Concern | Details |
| --- | --- |
| Visitor identity | Stored in `localStorage` under `supersimpleanalytics:visitor_id`. Generated once with format `vis_<timestamp>_<random>` and reused to link visits across days/browsers (same device). This provides a stable identifier for unique visitor counting. |
| Session identity | Stored in `localStorage` under `supersimpleanalytics:session`. A session expires after **30 minutes** of inactivity (`SESSION_TTL_MS = 30 * 60 * 1000`). When expired or on first visit, we issue a new `sess_<timestamp>_<random>` identifier and record the `startedAt` timestamp (ISO format). The session object also includes an `expiresAt` timestamp that gets refreshed on each pageview. |
| Page context | `url_path` (path + query string), `referrer` (full URL string from `document.referrer`). |
| User environment | `language` (from `navigator.language`), `timezone` (from `Intl.DateTimeFormat().resolvedOptions().timeZone`), `timezone_offset` (from `new Date().getTimezoneOffset()`), `screen_width` and `screen_height` (from `window.screen`). |

### Payload Structure

The client sends the following JSON payload to `/collect`:

```json
{
  "tracking_id": "site_ABC123",
  "url_path": "/pricing?plan=pro",
  "referrer": "https://example.com/",
  "visitor_id": "vis_1721837465000_ps0abc123",
  "session_id": "sess_1721837465000_qwe987xyz",
  "session_started_at": "2025-11-24T16:03:45.123Z",
  "language": "en-US",
  "timezone": "Europe/Paris",
  "timezone_offset": -60,
  "screen_width": 1440,
  "screen_height": 900
}
```

**Required fields:**
- `tracking_id`: Must be provided via `data-tracking-id` attribute on the script tag
- `session_id`: Always generated/retrieved from localStorage
- `visitor_id`: Always generated/retrieved from localStorage

**Optional fields:**
- All other fields may be `null` if unavailable (e.g., screen dimensions on some devices, timezone in older browsers)

## Server‑side enrichment

Inside `collectController.js`, the following enrichments are applied to each pageview:

### 1. Device Fingerprinting

User-Agent parsing via `deviceDetector.js` utilities:
- **device_type**: `"mobile"`, `"tablet"`, `"desktop"`, or `"unknown"`
- **os**: Detailed OS detection (e.g., `"Windows 10/11"`, `"macOS 14.0"`, `"iOS 17.0"`, `"Android 13"`, `"Linux"`)
- **browser**: Browser detection with version when available (e.g., `"Chrome 120"`, `"Firefox 121"`, `"Safari"`, `"Edge"`)

### 2. Referrer Parsing

- **referrer_domain**: Extracted from the full referrer URL using `extractReferrerDomain()`
- Falls back to `null` if referrer is empty or invalid (treated as "Direct" traffic in breakdowns)

### 3. Session Uniqueness

- **is_unique_session**: Set to `1` when we first encounter a `(site_id, session_id)` pair in the database
- Set to `0` for subsequent pageviews with the same session_id
- Used to calculate total sessions: `SUM(is_unique_session)`

### 4. Visitor Tracking

- **visitor_id**: Persisted as-is from client (opaque token)
- Used for unique visitor counting: `COUNT(DISTINCT visitor_id)`
- Provides better accuracy than session-based counting for long-term analytics

### 5. IP Hashing (Privacy Protection)

- **IP extraction**: Reads from `req.ip` or `x-forwarded-for` header (handles reverse proxies)
- **IP normalization**: Removes IPv6 prefix `::ffff:` if present
- **Hashing**: `SHA256(IP + userAgent + date_du_jour)` → stored in `ip_hash`
- **Important**: The clear IP is **never** stored in the database, only the hash
- The hash can be used for privacy-safe unique visitor counting if needed

### 6. Geolocation (GeoIP)

Using `geoip-lite` library (local database, no external API calls):
- **ip_country**: ISO country code (e.g., `"US"`, `"FR"`)
- **ip_region**: Region/state name (e.g., `"California"`, `"Île-de-France"`)
- **ip_city**: City name (e.g., `"San Francisco"`, `"Paris"`)
- **latitude**: Decimal latitude coordinate
- **longitude**: Decimal longitude coordinate
- **country**: Duplicate of `ip_country` for backward compatibility

**Note**: Geolocation accuracy depends on the geoip-lite database. It's typically accurate to city level for most IPs, but may be less precise for some regions or VPN users.

### 7. Data Sanitization

All client-provided data is sanitized:
- Screen dimensions: Must be positive integers
- Timezone: Max 64 characters
- Language: Max 16 characters
- Dates: Validated and converted to ISO format

## Database schema (table `pageviews`)

The `pageviews` table stores one row per pageview hit. Here's the complete schema:

### Core Fields

| Column | Type | Purpose |
| --- | --- | --- |
| `id` | INTEGER PK | Primary key, auto-increment |
| `site_id` | INTEGER FK | Foreign key to `sites.id` |
| `occurred_at` | DATETIME | Timestamp of the pageview (UTC) |
| `url_path` | TEXT | Full path + query string (e.g., `/pricing?plan=pro`) |
| `referrer` | TEXT | Full referrer URL (or NULL) |
| `referrer_domain` | TEXT | Extracted domain from referrer (or NULL) |
| `user_agent` | TEXT | Raw user-agent string |

### Device & Browser Fields

| Column | Type | Purpose |
| --- | --- | --- |
| `device_type` | TEXT | `"mobile"`, `"tablet"`, `"desktop"`, or `"unknown"` |
| `os` | TEXT | Operating system (e.g., `"Windows 10/11"`, `"macOS 14.0"`) |
| `browser` | TEXT | Browser name with version (e.g., `"Chrome 120"`) |

### Identity Fields

| Column | Type | Purpose |
| --- | --- | --- |
| `visitor_id` | TEXT | Stable anonymous visitor ID from client (`vis_<timestamp>_<random>`) |
| `session_id` | TEXT | Session token refreshed after 30min idle (`sess_<timestamp>_<random>`) |
| `session_started_at` | DATETIME | ISO timestamp for the start of the current session |
| `is_unique_session` | INTEGER | `1` if first pageview of session, `0` otherwise |

### Client Context Fields

| Column | Type | Purpose |
| --- | --- | --- |
| `language` | TEXT | Browser language (e.g., `"en-US"`, `"fr-FR"`) |
| `timezone` | TEXT | IANA timezone (e.g., `"Europe/Paris"`, `"America/New_York"`) |
| `timezone_offset` | INTEGER | Timezone offset in minutes (from UTC) |
| `screen_width` | INTEGER | Screen width in pixels |
| `screen_height` | INTEGER | Screen height in pixels |

### Privacy & Geo Fields

| Column | Type | Purpose |
| --- | --- | --- |
| `ip_hash` | TEXT | SHA256 hash of `IP + userAgent + date` (privacy-safe) |
| `ip_country` | TEXT | ISO country code from geoip-lite |
| `ip_region` | TEXT | Region/state name from geoip-lite |
| `ip_city` | TEXT | City name from geoip-lite |
| `latitude` | REAL | Decimal latitude coordinate |
| `longitude` | REAL | Decimal longitude coordinate |
| `country` | TEXT | Duplicate of `ip_country` (backward compatibility) |

### Database Indexes

For optimal query performance, the following indexes are created:

- `idx_pageviews_site_occurred` on `(site_id, occurred_at)` - for time-based queries
- `idx_pageviews_site_url` on `(site_id, url_path)` - for top pages queries
- `idx_pageviews_site_referrer` on `(site_id, referrer_domain)` - for referrer breakdowns
- `idx_pageviews_site_session` on `(site_id, session_id)` - for session uniqueness checks
- `idx_pageviews_site_visitor` on `(site_id, visitor_id)` - for unique visitor counting

## Downstream usage

### Metrics Calculation

- **pageviews_total**: `COUNT(*)` filtered by `site_id` and date range
- **sessions_total**: `SUM(is_unique_session)` - counts unique sessions
- **visitors_total**: `COUNT(DISTINCT visitor_id)` - counts unique visitors (more accurate than session-based)
- **unique_pages_per_session**: Average of distinct pages per session (calculated via subquery)

### Breakdown Endpoints

The `/api/sites/:id/stats/breakdown` endpoint uses these fields:
- **top_pages**: Groups by `url_path`
- **top_referrers**: Groups by `referrer_domain` (NULL becomes "Direct")
- **devices**: Groups by `device_type`
- **os**: Groups by `os`
- **browsers**: Groups by `browser`
- **countries**: Groups by `ip_country` or `country`

### Map Visualization

The `/api/sites/:id/stats/map` endpoint returns pageviews with:
- `latitude` and `longitude` (non-null only)
- Additional context: `ip_city`, `ip_country`, `device_type`, `os`, `browser`, `occurred_at`, `url_path`, `visitor_id`

### Event List

The `/api/sites/:id/events` endpoint provides paginated, filterable access to all pageviews with:
- Filtering by: date range, `device_type`, `os`, location (city/country), `visitor_id`
- Full event details for debugging and analysis

## Privacy & Security

### Privacy Protection

- **No raw IPs stored**: IP addresses are hashed immediately with SHA256 using `IP + userAgent + date`
- **No PII**: No email addresses, names, or other personally identifiable information is collected
- **Client-side identifiers**: `visitor_id` and `session_id` are opaque, random strings generated client-side
- **No cookies**: All tracking uses localStorage only (no cookies required)
- **Geolocation privacy**: Geo data is approximate (city-level) and derived from IP only

### Security Measures

- **Rate limiting**: `/collect` endpoint limited to 100 requests per IP per minute
- **Tracking ID validation**: Invalid `tracking_id` values result in silent 204 response (no information leakage)
- **CORS**: Configured to allow all origins for `/collect` and `/tracker.js` (public endpoints)
- **Error handling**: All errors return 204 No Content to prevent information disclosure

### Data Retention

- No automatic data deletion (manual cleanup via `npm run clear-db` if needed)
- SQLite database file can be backed up easily
- Future: Consider archiving old data (>1 year) to separate tables

## Implementation Details

### Tracker Script (`/tracker.js`)

- Self-contained JavaScript (no external dependencies)
- Uses `document.currentScript` or querySelector to find script tag
- Reads `data-tracking-id` attribute
- Sends data via `fetch()` with `keepalive: true` to ensure delivery even on page unload
- Handles localStorage errors gracefully (falls back to in-memory IDs)

### Collection Endpoint (`POST /collect`)

- Validates required fields (`tracking_id`, `session_id`, `visitor_id`)
- Looks up site by `tracking_id`
- Enriches with server-side data (UA parsing, geoip, IP hashing)
- Determines session uniqueness
- Inserts into database
- Always returns 204 No Content (even on errors)

### Rate Limiting

- Uses `express-rate-limit` middleware
- Window: 60 seconds
- Max requests: 100 per IP
- Applied only to `/collect` endpoint

