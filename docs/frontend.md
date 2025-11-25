# Frontend Architecture

This document describes the frontend implementation of SuperSimpleAnalytics.

## Tech Stack

- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **TailwindCSS 4** - Styling (via `@tailwindcss/vite`)
- **React Router DOM 7** - Client-side routing
- **Recharts** - Chart library for data visualization
- **Leaflet + react-leaflet** - Interactive maps
- **@tanstack/react-query** - Data fetching and caching
- **Axios** - HTTP client
- **Context API** - State management (Auth, Dark Mode)

## Project Structure

```
frontend/src/
├── api/              # API client functions
│   ├── auth.js      # Authentication endpoints
│   ├── client.js    # Axios instance configuration
│   ├── sites.js     # Sites CRUD operations
│   └── stats.js     # Statistics endpoints
├── components/       # Reusable UI components
│   ├── DashboardLayout.jsx
│   ├── DateRangePicker.jsx
│   ├── KpiCard.jsx
│   ├── PrivateRoute.jsx
│   ├── Sidebar.jsx
│   ├── TrackingSnippet.jsx
│   └── TrafficLineChart.jsx
├── context/          # React Context providers
│   ├── AuthContext.jsx
│   └── DarkModeContext.jsx
├── pages/            # Page components
│   ├── EventListPage.jsx
│   ├── LoginPage.jsx
│   ├── MapPage.jsx
│   ├── SiteDashboardPage.jsx
│   └── SitesListPage.jsx
├── utils/            # Utility functions
│   └── dateFormat.js
├── App.jsx           # Main app component with routing
├── main.jsx          # React entry point
└── index.css         # Global styles
```

## Routing

The app uses React Router with the following routes:

- `/login` - Login page (public)
- `/` - Sites list page (protected)
- `/:siteId` - Site dashboard (protected)
- `/:siteId/events` - Events list page (protected)
- `/:siteId/map` - Map visualization page (protected)

All routes except `/login` are protected by the `PrivateRoute` component, which checks for authentication.

## Authentication

### AuthContext

The `AuthContext` provides:
- `user` - Current user object
- `token` - JWT token
- `login(email, password)` - Login function
- `logout()` - Logout function
- `isAuthenticated` - Boolean flag

The token is stored in `localStorage` under the key `authToken`.

### PrivateRoute

Wraps protected routes and redirects to `/login` if not authenticated.

## Pages

### LoginPage

Simple email/password form that calls the login API and stores the token.

### SitesListPage

Displays all sites for the authenticated user with:
- List of sites (clickable to navigate to dashboard)
- "Add Site" button (opens modal/form)
- Site creation form

### SiteDashboardPage

Main analytics dashboard showing:

**KPIs (4 cards):**
- Total Pageviews
- Total Sessions
- Unique Visitors
- Unique Pages per Session

**Time Series Chart:**
- Line chart showing pageviews over time
- Automatically switches between hourly (≤48h) and daily (>) grouping

**Breakdown Sections (expandable):**
- Top Pages (table with views and percentage)
- Top Referrers (table)
- Device Breakdown (bar chart)
- OS Breakdown (bar chart)
- Browser Breakdown (bar chart)
- Countries Breakdown (bar chart)

**Features:**
- Date range picker with presets (Today, 7 days, 30 days, Custom)
- Option to show/hide tracking snippet
- Option to group pages with query params or show separately
- Dark mode support

### EventListPage

Paginated list of all pageview events with:

**Filters:**
- Date range
- Device type (dropdown)
- OS (dropdown)
- Location (text input - searches city/country)
- Visitor ID (text input)

**Table Columns:**
- Timestamp
- URL Path
- Referrer
- Device Type
- OS
- Browser
- Location (City, Country)
- Session ID
- Visitor ID
- Is Unique Session

**Pagination:**
- Configurable page size (default: 50)
- Page navigation controls

### MapPage

Interactive world map showing pageview locations:

**Features:**
- Leaflet map with OpenStreetMap tiles
- Markers for each geolocated pageview
- Adaptive marker sizing based on zoom level
- Popup on marker click showing:
  - City, Country
  - Device, OS, Browser
  - Timestamp
  - URL Path
  - Visitor ID
- Auto-fit bounds to show all markers
- Date range filtering
- Dark mode support

## Components

### DashboardLayout

Main layout wrapper providing:
- Sidebar navigation
- Header with site name and date range picker
- Main content area
- Dark mode toggle

### Sidebar

Left sidebar with:
- Logo/branding
- List of sites (clickable)
- "Add Site" button
- Logout button
- Dark mode toggle

### DateRangePicker

Date range selector with:
- Preset options: Today, 7 days, 30 days, Custom
- Custom date range picker (from/to dates)
- Callback to parent when range changes

### KpiCard

Reusable card component for displaying KPIs:
- Title
- Main value (large)
- Optional subtitle/description
- Optional trend indicator

### TrafficLineChart

Line chart component using Recharts:
- Accepts timeseries data
- Automatically formats dates
- Responsive design
- Tooltip on hover

### TrackingSnippet

Component displaying the tracking script snippet:
- Shows the `<script>` tag to copy
- Copy-to-clipboard functionality
- Instructions for implementation

## API Integration

### API Client Setup

Located in `src/api/client.js`:
- Axios instance with base URL
- Request interceptor to add JWT token
- Response interceptor for error handling

### API Modules

- **auth.js**: `login()`, `logout()`
- **sites.js**: `getSites()`, `getSite(id)`, `createSite(data)`, `updateSite(id, data)`, `deleteSite(id)`
- **stats.js**: `getOverview(siteId, from, to)`, `getBreakdown(siteId, from, to)`, `getMapData(siteId, from, to)`, `getEvents(siteId, page, limit, filters)`

### React Query

Uses `@tanstack/react-query` for:
- Automatic caching
- Background refetching
- Loading/error states
- Optimistic updates

Example:
```jsx
const { data, isLoading, error } = useQuery({
  queryKey: ['overview', siteId, from, to],
  queryFn: () => statsApi.getOverview(siteId, from, to)
})
```

## Dark Mode

Implemented via `DarkModeContext`:
- Toggle stored in `localStorage`
- Applies dark mode classes to entire app
- Persists across page reloads
- Toggle button in sidebar and header

## Styling

### TailwindCSS

- Utility-first CSS framework
- Custom color palette for dark mode
- Responsive design (mobile-first)
- Custom components styled with Tailwind classes

### Design System

- Minimalist design
- Light gray background, white cards
- Subtle shadows and borders
- Clean typography
- Consistent spacing

## State Management

- **Context API** for global state (Auth, Dark Mode)
- **React Query** for server state (caching, fetching)
- **Local state** (useState) for component-specific state
- **URL params** for route-based state (siteId, filters)

## Performance Optimizations

- React Query caching reduces API calls
- Lazy loading of map components (Leaflet)
- Memoization of expensive calculations
- Pagination for large datasets (events)
- Debouncing of filter inputs (where applicable)

## Error Handling

- API errors caught and displayed to user
- Network errors handled gracefully
- 401 errors trigger automatic logout
- Loading states shown during data fetching

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- ES6+ features used throughout
- No IE11 support
- Responsive design for mobile devices

## Development

### Running Locally

```bash
cd frontend
npm install
npm run dev
```

Access at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

Output in `dist/` directory, ready to be served by a static file server or nginx.

### Environment Variables

Configure API base URL via environment variables (if needed):
- `VITE_API_URL` - Backend API URL (defaults to `http://localhost:4000`)

