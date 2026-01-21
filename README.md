# SuperSimpleAnalytics

A minimalist, self-hostable web analytics platform for websites. Easy to run locally or on a VPS, designed to handle ~500k events per month.

![SuperSimpleAnalytics](./frontend/public/assets/dashboard_screenshot.png)

## Philosophy

SuperSimpleAnalytics is built on the principle of **simplicity and privacy**:

- **Ultra-simple setup**: Clone, configure, and run. No complex infrastructure needed.
- **Privacy-first**: No cookies required, no PII collected, IP addresses are hashed immediately.
- **Self-hosted**: Your data stays on your server. No third-party tracking or data sharing.
- **Minimalist**: Focus on essential metrics. No feature bloat, no overwhelming dashboards.
- **Lightweight**: SQLite database, minimal dependencies, runs on modest hardware.

## Core Features

### 📊 Analytics Dashboard

- **Key Metrics**: Total pageviews, sessions, unique visitors, pages per session
- **Time Series Charts**: Visualize traffic trends over time (hourly or daily views)
- **Top Pages**: See which pages get the most traffic
- **Traffic Sources**: Understand where your visitors come from (referrers)
- **Device Breakdown**: Desktop, mobile, and tablet statistics
- **OS & Browser Analytics**: Detailed breakdowns of operating systems and browsers
- **Geographic Data**: Country-level traffic distribution

### 🗺️ Interactive Map

- **World Map Visualization**: See where your visitors are located
- **Geolocated Events**: Each pageview with location data appears on the map
- **Detailed Popups**: Click markers to see device, OS, browser, and timestamp info

### 📋 Event List

- **Complete Event Log**: Browse all pageviews with full details
- **Advanced Filtering**: Filter by date range, device type, OS, location, or visitor ID
- **Pagination**: Efficiently browse through large datasets

### 🔒 Privacy & Security

- **No Cookies**: Uses localStorage only (GDPR-friendly)
- **IP Hashing**: IP addresses are hashed immediately (SHA256) and never stored in clear text
- **No PII**: No personally identifiable information collected
- **Rate Limiting**: Protection against abuse
- **Self-Hosted**: Complete control over your data

### 🎨 User Experience

- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Fast & Lightweight**: Optimized queries and caching
- **Simple Interface**: Clean, uncluttered dashboard

## Quick Start

### Prerequisites

- Node.js LTS (v18 or higher) - Built-in watch mode requires Node.js 18+
- npm

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd super_simple_analytics
   ```

2. **Setup Backend**

   ```bash
   cd backend
   npm install
   cp ../.env.example ../.env
   # Edit .env with your values (see Configuration below)
   npm run dev
   ```

   Backend will be available at `http://localhost:4000`

3. **Setup Frontend**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Frontend will be available at `http://localhost:5173`

4. **Login**
   - Open `http://localhost:5173`
   - Login with the admin credentials from your `.env` file
   - Default (if using seed): `admin@example.com` / `admin1234`

### Configuration

Copy `.env.example` to `.env` at the project root and configure:

- `PORT`: Backend server port (default: 4000)
- `NODE_ENV`: Environment (development/production)
- `DATABASE_FILE`: Path to SQLite file (default: ./analytics.db)
- `JWT_SECRET`: Secret for signing JWT tokens
- `ADMIN_EMAIL`: Initial admin user email
- `ADMIN_PASSWORD`: Initial admin user password

## Usage

### Adding a Site

1. Click "Add Site" in the sidebar
2. Enter site name and domain
3. Copy the tracking snippet provided
4. Add it to your website's HTML:
   ```html
   <script
     src="https://your-analytics.com/tracker.js"
     data-tracking-id="site_ABC123"
     defer
   ></script>
   ```

### Viewing Analytics

- Navigate to a site from the sidebar
- Use the date range picker to select a time period
- Explore the dashboard, map, and events pages

## Project Structure

```
/
├── backend/          # Express API + SQLite
├── frontend/         # React + Vite application
├── scripts/          # Utility scripts
├── docs/             # Technical documentation
│   ├── api.md        # Complete API documentation
│   ├── tracking.md   # Tracking & identity model
│   └── frontend.md   # Frontend architecture
├── AGENTS/           # Project documentation
│   ├── AGENTS.md     # Project overview
│   ├── SPECS.txt     # Detailed specifications
│   └── ROADMAP.txt   # Development roadmap
└── TESTING_GUIDE.md  # Step-by-step testing guide
```

## Documentation

### Technical Documentation

- **[API Documentation](./docs/api.md)** - Complete API reference with all endpoints
- **[Tracking & Identity Model](./docs/tracking.md)** - Data model, client/server collection, privacy details
- **[Frontend Architecture](./docs/frontend.md)** - Frontend structure, components, routing, state management

### Project Documentation

- **[AGENTS.md](./AGENTS/AGENTS.md)** - Project overview
- **[SPECS.txt](./AGENTS/SPECS.txt)** - Detailed specifications (tech stack, data model, features)
- **[ROADMAP.txt](./AGENTS/ROADMAP.txt)** - Development roadmap

### Guides

- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Step-by-step testing guide

## Commands

### Backend

- `npm run dev` - Start development server with watch mode
- `npm start` - Start production server
- `npm run seed-db {tracking_id} {count}` - Seed database with test data
- `npm run clear-db` - Clear the database

### Frontend

- `npm run dev` - Start Vite development server
- `npm run build` - Build for production

## Tech Stack

**Backend:**

- Node.js + Express.js
- SQLite (file-based database)
- JWT authentication
- GeoIP for location data

**Frontend:**

- React 19
- Vite
- TailwindCSS
- Recharts (charts)
- Leaflet (maps)
- React Query (data fetching)

## License

SuperSimpleAnalytics is a proprietary, closed-source application.

Commercial use, distribution, or sublicensing is strictly prohibited
without prior written permission from the copyright holder.

All rights reserved.
