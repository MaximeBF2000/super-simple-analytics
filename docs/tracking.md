# Tracking & Identity Model

This document summarises what we collect for every pageview, how we generate visitor/session identifiers, and where the data lands in SQLite.

## Client‑side data collection

The injected `tracker.js` script is responsible for collecting anonymous context before sending it to `/collect`.

| Concern | Details |
| --- | --- |
| Visitor identity | Stored in `localStorage` under `supersimpleanalytics:visitor_id`. Generated once (`vis_<timestamp>_<random>`) and reused to link visits across days/browsers (same device). |
| Session identity | Stored in `localStorage` under `supersimpleanalytics:session`. A session expires after **30 minutes** of inactivity (`SESSION_TTL_MS`). When expired we issue a new `sess_<…>` identifier and record the `startedAt` timestamp. |
| Page context | `url_path` (path + query), `referrer` (full string), user agent (via headers). |
| User environment | `language`, `timezone`, `timezone_offset`, `screen_width`, `screen_height`. |

Payload example:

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

## Server‑side enrichment

Inside `collectController` we add:

1. **Device fingerprinting** – `device_type`, `os`, `browser` via UA heuristics.
2. **Referrer parsing** – domain extraction + `Direct` fallback.
3. **Session uniqueness** – `is_unique_session` flipped to `1` when we first see a `(site_id, session_id)` pair.
4. **Visitor hash** – we persist the raw `visitor_id` (opaque token from client).
5. **IP hashing** – the inbound IP (using `x-forwarded-for` when available) is hashed with user-agent + day (`sha256`). We never store the clear IP.
6. **Geo lookup** – `geoip-lite` gives us `ip_country`, `ip_region`, `ip_city`, `latitude`, `longitude`. The country column is now populated so it can fuel breakdowns/maps later.

## Database columns (table `pageviews`)

| Column | Purpose |
| --- | --- |
| `visitor_id` | Stable anonymous visitor ID from client. |
| `session_id` | Session token refreshed after 30 minutes idle; ties pageviews together. |
| `session_started_at` | ISO timestamp for the start of the current session. |
| `language`, `timezone`, `timezone_offset` | Locale metadata to slice traffic by locale/time preferences. |
| `screen_width`, `screen_height` | Basic device viewport hints. |
| `ip_hash` | Daily hash of IP + UA; can be used for privacy‑safe unique counts. |
| `ip_country`, `ip_region`, `ip_city`, `latitude`, `longitude` | Geo enrichment for analytics/maps. |
| Existing fields | `device_type`, `os`, `browser`, `referrer_domain`, etc. |

Indices cover `(site_id, occurred_at)`, `(site_id, session_id)`, `(site_id, visitor_id)` to keep querying fast.

## Downstream usage

- `visitors_total` now uses `COUNT(DISTINCT visitor_id)` to better approximate unique visitors.
- The breakdown endpoint exposes `countries`, sourced from the new geo fields.
- Future work (user journeys, maps) can rely on `visitor_id`, `session_id`, and geo coordinates without schema changes.

## Privacy notes

- No raw IPs leave the server: only a per-day hash and geolocation metadata.
- Visitor + session identifiers are opaque, random strings stored client-side only.
- Geolocation is derived locally via `geoip-lite`; no external API calls.

