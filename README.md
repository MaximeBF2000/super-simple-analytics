# SuperSimpleAnalytics

[![SuperSimpleAnalytics launch video (click to watch with sound)](marketing/product-video/super-simple-analytics-preview.webp)](marketing/product-video/super-simple-analytics-launch.mp4)

<p align="center"><a href="marketing/product-video/super-simple-analytics-launch.mp4">▶ Watch the full video with sound</a></p>

Self-hosted web analytics with no cookies. One script tag, one SQLite file, one small dashboard.

![Dashboard: traffic, top pages, referrers, devices and browsers](docs/screenshots/dashboard-full.png)

Add a `<script>` tag to your site. Each pageview is recorded on your own server, in a single SQLite file. The dashboard shows what you actually look at: how many people came, which pages they read, where they came from, what they used, and where they are in the world.

It runs on a laptop or a $5 VPS and is sized for around 500,000 pageviews a month.

## Why

Google Analytics is heavy, needs a cookie banner, and sends your visitors' data to Google. Plausible and Fathom are good, but they're paid, or need Postgres and ClickHouse to self-host.

This is the smallest thing that does the job: an Express server, SQLite, and a React dashboard. Clone it, set two passwords, run it.

## Features

| | |
| --- | --- |
| **Key numbers** | Page views, sessions, unique visitors and pages per visit for any period. |
| **Traffic over time** | Hourly for ranges up to 48 hours, daily beyond. |
| **Top pages** | With or without query strings (`/pricing?plan=pro`). |
| **Top referrers** | Grouped by domain. Visits without a referrer count as **Direct**. |
| **Devices, OS, browsers** | Desktop, mobile and tablet. Operating system and browser with version. |
| **Map** | Every located pageview on a world map, from a local GeoIP database. |
| **Event log** | Every pageview with time, page, referrer, device, OS, browser, country and visitor. Filter by device, OS, location or visitor. |
| **Date ranges** | Today, last 24 hours, 7 days, 30 days, or any range. |
| **Several sites** | One dashboard for all your sites, each with its own tracking id. |
| **Dark mode** | One click, top left. |

<table>
  <tr>
    <td><img src="docs/screenshots/map.png" alt="World map of visitors" /></td>
    <td><img src="docs/screenshots/events.png" alt="Event log with filters" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/snippet.png" alt="Tracking snippet" /></td>
    <td><img src="docs/screenshots/dark.png" alt="Dark mode" /></td>
  </tr>
</table>

## Privacy

- **No cookies.** The visitor id and session live in the browser's `localStorage`, under the site's own domain.
- **No clear IP addresses.** The server hashes the IP with the user agent and the current date (SHA-256) and stores only the hash. Since the date changes, the same visitor can't be linked across days by IP.
- **Location stays approximate.** Country, region and city come from [geoip-lite](https://github.com/geoip-lite/node-geoip), a database on your server. No third-party API is called.
- **Your server, your data.** Nothing leaves the machine it runs on.

What's stored for each pageview is listed in [docs/tracking.md](docs/tracking.md).

## Run it

Requires Node 18+.

```bash
cp .env.example .env              # then set JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD

cd backend && npm install && npm run dev      # API on http://localhost:4000
cd frontend && npm install && npm run dev     # dashboard on http://localhost:5173
```

The admin account is created on first start from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

| Variable | Default | |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATABASE_FILE` | `./analytics.db` | SQLite file |
| `JWT_SECRET` | | Signs login tokens. Change it. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | First admin account |
| `FRONTEND_URL` | | Allowed origin for the dashboard in production |
| `VITE_API_URL` | `http://localhost:4000` | Where the dashboard finds the API (frontend) |

### Track a site

1. Click **+ New Site** and enter its name and domain.
2. Click **Get on your website** and copy the snippet.
3. Paste it before `</body>`:

```html
<script src="https://analytics.example.com/tracker.js" data-tracking-id="site_ca67085fb7fdd00e" defer></script>
```

Pageviews show up as soon as someone visits.

### Fake data

To try the dashboard without a site, fill one with random pageviews from the last 30 days:

```bash
cd backend
npm run seed-db site_ca67085fb7fdd00e 5000
```

## How it works

1. `GET /tracker.js` serves a small script. On each page load it reads or creates the visitor id and session (a session ends after 30 minutes of inactivity), and sends the page, referrer, language, timezone and screen size to `POST /collect`.
2. `/collect` reads the device, OS and browser from the user agent, the referrer domain, and the location from the IP. It hashes the IP and writes one row in `pageviews`. It accepts 100 requests per minute per IP.
3. The dashboard calls `/api/sites/:id/stats/overview`, `/stats/breakdown`, `/stats/map` and `/events`, which aggregate with SQL. Login is a JWT.

| Path | |
| --- | --- |
| `backend/src/routes/tracker.js` | The tracking script |
| `backend/src/controllers/collectController.js` | Receives pageviews: parsing, geolocation, IP hashing |
| `backend/src/controllers/statsController.js` | Dashboard numbers, breakdowns, map, event log |
| `backend/src/db/` | SQLite connection, migrations, seed script |
| `frontend/src/pages/` | Sites, dashboard, events, map, login |
| `docs/` | [API](docs/api.md), [tracking model](docs/tracking.md), [frontend](docs/frontend.md) |

**Stack:** Node.js, Express 5, SQLite, JWT, geoip-lite, React 19, Vite, Tailwind CSS 4, TanStack Query, Recharts, Leaflet.

## Limits

- Pageviews only: no custom events or goals yet.
- The script sends one hit per page load. In a single-page app, route changes without a reload aren't counted.
- One admin account.

## Screenshots

The images above are the real dashboard, captured with headless Chrome on fake data from `npm run seed-db`, grouped into multi-page sessions.
