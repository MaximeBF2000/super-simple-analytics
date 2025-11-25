# API Documentation

This document describes all API endpoints available in SuperSimpleAnalytics.

## Base URL

- Development: `http://localhost:4000`
- Production: Configure via `FRONTEND_URL` environment variable

## Authentication

Most endpoints require authentication via JWT token. Include the token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

The token is obtained via `POST /api/auth/login` and should be stored client-side (typically in localStorage).

## Public Endpoints

### GET /tracker.js

Returns the JavaScript tracking script that should be embedded on tracked websites.

**Response:**
- Content-Type: `application/javascript; charset=utf-8`
- Cache-Control: `public, max-age=3600`

**Usage:**
```html
<script src="https://your-analytics.com/tracker.js" data-tracking-id="site_ABC123" defer></script>
```

The script automatically:
- Collects page context (URL, referrer)
- Manages visitor and session IDs in localStorage
- Sends data to `/collect` endpoint

---

### POST /collect

Endpoint called by the tracking script to record pageviews.

**Rate Limit:** 100 requests per IP per minute

**Request Body:**
```json
{
  "tracking_id": "site_ABC123",
  "url_path": "/pricing?plan=pro",
  "referrer": "https://example.com/",
  "session_id": "sess_1721837465000_qwe987xyz",
  "visitor_id": "vis_1721837465000_ps0abc123",
  "session_started_at": "2025-11-24T16:03:45.123Z",
  "language": "en-US",
  "timezone": "Europe/Paris",
  "timezone_offset": -60,
  "screen_width": 1440,
  "screen_height": 900
}
```

**Required Fields:**
- `tracking_id`: Site tracking identifier
- `session_id`: Session identifier
- `visitor_id`: Visitor identifier

**Response:**
- Status: `204 No Content` (always, even on errors)
- Body: Empty

**Server-side Enrichment:**
The server automatically adds:
- User-Agent parsing (device_type, os, browser)
- Referrer domain extraction
- IP hashing (SHA256)
- Geolocation (country, region, city, coordinates)

---

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "OK",
  "message": "Server is running"
}
```

## Authentication Endpoints

### POST /api/auth/login

Authenticate a user and receive a JWT token.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "admin1234"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "admin@example.com"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `400 Bad Request`: Missing email or password

---

### POST /api/auth/logout

Logout endpoint (client-side token removal, no server action needed for stateless JWT).

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

## Sites Endpoints

All sites endpoints require authentication.

### GET /api/sites

List all sites for the authenticated user.

**Response:**
```json
[
  {
    "id": 1,
    "name": "My Website",
    "domain": "example.com",
    "tracking_id": "site_ABC123",
    "created_at": "2025-01-01T00:00:00.000Z"
  }
]
```

---

### POST /api/sites

Create a new site.

**Request Body:**
```json
{
  "name": "My Website",
  "domain": "example.com"
}
```

**Response:**
```json
{
  "id": 1,
  "name": "My Website",
  "domain": "example.com",
  "tracking_id": "site_ABC123",
  "created_at": "2025-01-01T00:00:00.000Z"
}
```

The `tracking_id` is automatically generated.

---

### GET /api/sites/:id

Get a specific site by ID.

**Response:**
```json
{
  "id": 1,
  "name": "My Website",
  "domain": "example.com",
  "tracking_id": "site_ABC123",
  "created_at": "2025-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Site not found or doesn't belong to user

---

### PUT /api/sites/:id

Update a site.

**Request Body:**
```json
{
  "name": "Updated Name",
  "domain": "newdomain.com"
}
```

**Response:**
```json
{
  "id": 1,
  "name": "Updated Name",
  "domain": "newdomain.com",
  "tracking_id": "site_ABC123",
  "created_at": "2025-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Site not found or doesn't belong to user

---

### DELETE /api/sites/:id

Delete a site.

**Response:**
```json
{
  "message": "Site deleted successfully"
}
```

**Error Responses:**
- `404 Not Found`: Site not found or doesn't belong to user

## Statistics Endpoints

All statistics endpoints require authentication and verify site ownership.

### GET /api/sites/:id/stats/overview

Get overview statistics for a site.

**Query Parameters:**
- `from` (required): Start date/time in ISO format (e.g., `2025-01-01T00:00:00`)
- `to` (required): End date/time in ISO format (e.g., `2025-01-31T23:59:59`)

**Example:**
```
GET /api/sites/1/stats/overview?from=2025-01-01T00:00:00&to=2025-01-31T23:59:59
```

**Response:**
```json
{
  "pageviews_total": 1234,
  "sessions_total": 567,
  "visitors_total": 456,
  "unique_pages_per_session": 2.18,
  "timeseries": [
    {
      "date": "2025-01-01",
      "pageviews": 42
    },
    {
      "date": "2025-01-02",
      "pageviews": 38
    }
  ]
}
```

**Notes:**
- `timeseries` is grouped by hour if period ≤ 48 hours, otherwise by day
- `unique_pages_per_session` is the average number of distinct pages per session

---

### GET /api/sites/:id/stats/breakdown

Get breakdown statistics (top pages, referrers, devices, etc.).

**Query Parameters:**
- `from` (required): Start date/time in ISO format
- `to` (required): End date/time in ISO format

**Response:**
```json
{
  "top_pages": [
    {
      "path": "/",
      "views": 500
    },
    {
      "path": "/pricing",
      "views": 300
    }
  ],
  "top_referrers": [
    {
      "referrer_domain": "google.com",
      "views": 200
    },
    {
      "referrer_domain": "Direct",
      "views": 150
    }
  ],
  "devices": [
    {
      "type": "desktop",
      "views": 600
    },
    {
      "type": "mobile",
      "views": 400
    }
  ],
  "os": [
    {
      "name": "Windows 10/11",
      "views": 400
    },
    {
      "name": "macOS 14.0",
      "views": 300
    }
  ],
  "browsers": [
    {
      "name": "Chrome 120",
      "views": 500
    },
    {
      "name": "Safari",
      "views": 200
    }
  ],
  "countries": [
    {
      "country": "US",
      "views": 400
    },
    {
      "country": "FR",
      "views": 200
    }
  ]
}
```

**Notes:**
- `top_pages` and `top_referrers` are limited to 50 results
- `os` and `browsers` are limited to 20 results
- `countries` is limited to 50 results
- `referrer_domain` of `null` is shown as `"Direct"`

---

### GET /api/sites/:id/stats/map

Get geolocation data for map visualization.

**Query Parameters:**
- `from` (required): Start date/time in ISO format
- `to` (required): End date/time in ISO format

**Response:**
```json
{
  "locations": [
    {
      "latitude": 37.7749,
      "longitude": -122.4194,
      "city": "San Francisco",
      "country": "US",
      "region": "California",
      "device_type": "desktop",
      "os": "macOS 14.0",
      "browser": "Chrome 120",
      "occurred_at": "2025-01-01T12:00:00.000Z",
      "url_path": "/",
      "visitor_id": "vis_1721837465000_ps0abc123"
    }
  ]
}
```

**Notes:**
- Only includes pageviews with non-null `latitude` and `longitude`
- Results are ordered by `occurred_at` DESC (most recent first)

---

### GET /api/sites/:id/events

Get paginated list of events (pageviews) with optional filters.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50)
- `from` (optional): Start date/time in ISO format
- `to` (optional): End date/time in ISO format
- `device_type` (optional): Filter by device type (`"mobile"`, `"tablet"`, `"desktop"`)
- `os` (optional): Filter by OS (exact match)
- `location` (optional): Filter by city or country (partial match)
- `visitor_id` (optional): Filter by visitor ID (partial match)

**Example:**
```
GET /api/sites/1/events?page=1&limit=50&device_type=mobile&from=2025-01-01T00:00:00&to=2025-01-31T23:59:59
```

**Response:**
```json
{
  "events": [
    {
      "id": 12345,
      "occurred_at": "2025-01-01T12:00:00.000Z",
      "url_path": "/pricing",
      "referrer": "https://google.com/search?q=...",
      "referrer_domain": "google.com",
      "device_type": "mobile",
      "os": "iOS 17.0",
      "browser": "Safari",
      "session_id": "sess_1721837465000_qwe987xyz",
      "visitor_id": "vis_1721837465000_ps0abc123",
      "is_unique_session": true,
      "ip_city": "San Francisco",
      "ip_country": "US"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1234,
    "totalPages": 25
  }
}
```

**Notes:**
- Results are ordered by `occurred_at` DESC (most recent first)
- All filters are optional and can be combined
- `location` filter searches both `ip_city` and `ip_country` fields

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "error": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found"
}
```

### 429 Too Many Requests
Returned when rate limit is exceeded:
```json
{
  "error": "Too many requests"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

## Date/Time Format

All date/time values use ISO 8601 format:
- Date only: `YYYY-MM-DD` (e.g., `2025-01-01`)
- Date and time: `YYYY-MM-DDTHH:mm:ss` (e.g., `2025-01-01T12:00:00`)
- With timezone: `YYYY-MM-DDTHH:mm:ss.sssZ` (e.g., `2025-01-01T12:00:00.000Z`)

Times are stored in UTC in the database but can be queried with local timezone offsets.

## Rate Limiting

- `/collect` endpoint: 100 requests per IP per minute
- All other endpoints: No rate limiting (authentication required)

## CORS

- Public endpoints (`/tracker.js`, `/collect`): All origins allowed
- API endpoints (`/api/*`): Configured via `FRONTEND_URL` environment variable (all origins in development)

