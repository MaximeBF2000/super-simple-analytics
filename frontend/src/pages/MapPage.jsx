import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import { sitesApi } from '../api/sites.js'
import { statsApi } from '../api/stats.js'
import { DateRangePicker } from '../components/DateRangePicker.jsx'
import { toLocalISOString } from '../utils/dateFormat.js'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix for default marker icons in react-leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
})

// Helper function to format location
function formatLocation(city, country) {
  const parts = []
  if (city) parts.push(city)
  if (country) parts.push(country)
  return parts.length > 0 ? parts.join(', ') : 'Unknown'
}

// Helper function to format date
function formatDate(dateString) {
  if (!dateString) return '-'
  let date
  if (dateString.includes('T')) {
    date = new Date(dateString)
  } else {
    const isoString = dateString.replace(' ', 'T') + 'Z'
    date = new Date(isoString)
  }
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} ${hours}:${minutes}`
}

// Component to fit map bounds to markers
function FitBounds({ bounds }) {
  const map = useMap()

  useEffect(() => {
    if (bounds && bounds.length === 2) {
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [bounds, map])

  return null
}

// Component to create adaptive marker icon based on zoom
function AdaptiveMarker({ position, locations }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    const updateZoom = () => {
      setZoom(map.getZoom())
    }

    map.on('zoomend', updateZoom)
    updateZoom()

    return () => {
      map.off('zoomend', updateZoom)
    }
  }, [map])

  // Use useMemo to compute icon based on zoom, avoiding setState in effect
  const icon = useMemo(() => {
    // Calculate icon size based on zoom level
    let iconSize = [25, 41] // default
    let iconAnchor = [12, 41]
    let popupAnchor = [1, -34]
    let shadowSize = [41, 41]

    if (zoom < 3) {
      iconSize = [15, 25]
      iconAnchor = [7, 25]
      popupAnchor = [1, -20]
      shadowSize = [25, 25]
    } else if (zoom < 5) {
      iconSize = [20, 33]
      iconAnchor = [10, 33]
      popupAnchor = [1, -28]
      shadowSize = [33, 33]
    } else if (zoom < 7) {
      iconSize = [25, 41]
      iconAnchor = [12, 41]
      popupAnchor = [1, -34]
      shadowSize = [41, 41]
    } else if (zoom < 10) {
      iconSize = [30, 49]
      iconAnchor = [15, 49]
      popupAnchor = [1, -40]
      shadowSize = [49, 49]
    } else {
      iconSize = [35, 57]
      iconAnchor = [17, 57]
      popupAnchor = [1, -46]
      shadowSize = [57, 57]
    }

    return L.icon({
      iconUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      iconRetinaUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      shadowUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize,
      iconAnchor,
      popupAnchor,
      shadowSize
    })
  }, [zoom])

  // Ensure index is always valid (computed, not setState in effect)
  const displayIndex = useMemo(() => {
    return currentIndex >= locations.length ? 0 : currentIndex
  }, [currentIndex, locations.length])

  const location = locations[displayIndex]
  const hasMultiple = locations.length > 1

  const handlePrevious = e => {
    e.stopPropagation()
    setCurrentIndex(prev => {
      const newIndex = prev === 0 ? locations.length - 1 : prev - 1
      return newIndex >= locations.length ? 0 : newIndex
    })
  }

  const handleNext = e => {
    e.stopPropagation()
    setCurrentIndex(prev => {
      const newIndex = prev === locations.length - 1 ? 0 : prev + 1
      return newIndex >= locations.length ? 0 : newIndex
    })
  }

  return (
    <Marker position={position} icon={icon}>
      <Popup>
        <div className="min-w-[200px]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
              Visitor Information
            </h3>
            {hasMultiple && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevious}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Previous"
                >
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {displayIndex + 1} / {locations.length}
                </span>
                <button
                  onClick={handleNext}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Next"
                >
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
          {hasMultiple && (
            <div className="mb-2 pb-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {locations.length} pageview{locations.length !== 1 ? 's' : ''}{' '}
                at this location
              </span>
            </div>
          )}
          <div className="space-y-1.5 text-xs">
            <div>
              <span className="text-gray-600 dark:text-gray-400">
                Location:{' '}
              </span>
              <span className="text-gray-900 dark:text-white font-medium">
                {formatLocation(location.city, location.country)}
              </span>
            </div>
            {location.region && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">
                  Region:{' '}
                </span>
                <span className="text-gray-900 dark:text-white">
                  {location.region}
                </span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-400">Device: </span>
              <span className="text-gray-900 dark:text-white capitalize">
                {location.device_type || 'Unknown'}
              </span>
            </div>
            {location.os && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">OS: </span>
                <span className="text-gray-900 dark:text-white">
                  {location.os}
                </span>
              </div>
            )}
            {location.browser && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">
                  Browser:{' '}
                </span>
                <span className="text-gray-900 dark:text-white">
                  {location.browser}
                </span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-400">Time: </span>
              <span className="text-gray-900 dark:text-white">
                {formatDate(location.occurred_at)}
              </span>
            </div>
            {location.url_path && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">Page: </span>
                <span className="text-gray-900 dark:text-white font-mono text-xs">
                  {location.url_path}
                </span>
              </div>
            )}
            {location.visitor_id && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">
                  Visitor:{' '}
                </span>
                <span className="text-gray-900 dark:text-white font-mono text-xs">
                  {location.visitor_id}
                </span>
              </div>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  )
}

export function MapPage() {
  const { siteId } = useParams()
  const [site, setSite] = useState(null)
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState(() => {
    // Par défaut : aujourd'hui (0h00 à maintenant)
    const now = new Date()
    const from = new Date(now)
    from.setHours(0, 0, 0, 0)
    return {
      from: toLocalISOString(from),
      to: toLocalISOString(now)
    }
  })
  const [bounds, setBounds] = useState(null)

  const loadSite = useCallback(async () => {
    try {
      const data = await sitesApi.getSite(siteId)
      setSite(data)
    } catch (error) {
      console.error('Error loading site:', error)
    }
  }, [siteId])

  // Group locations by coordinates (round to 6 decimal places for grouping)
  const groupedLocations = useMemo(() => {
    if (!locations.length) return []

    const groups = new Map()

    locations.forEach(location => {
      // Round coordinates to 6 decimal places (~0.1m precision) for grouping
      const lat = Math.round(location.latitude * 1000000) / 1000000
      const lng = Math.round(location.longitude * 1000000) / 1000000
      const key = `${lat},${lng}`

      if (!groups.has(key)) {
        groups.set(key, {
          position: [lat, lng],
          locations: []
        })
      }
      groups.get(key).locations.push(location)
    })

    return Array.from(groups.values())
  }, [locations])

  const loadMapData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await statsApi.getMapData(
        siteId,
        dateRange.from,
        dateRange.to
      )
      setLocations(data.locations || [])

      // Calculate bounds from locations
      if (data.locations && data.locations.length > 0) {
        const lats = data.locations.map(loc => loc.latitude)
        const lngs = data.locations.map(loc => loc.longitude)
        const minLat = Math.min(...lats)
        const maxLat = Math.max(...lats)
        const minLng = Math.min(...lngs)
        const maxLng = Math.max(...lngs)

        // Set bounds with a bit of padding
        setBounds([
          [minLat, minLng],
          [maxLat, maxLng]
        ])
      } else {
        setBounds(null)
      }
    } catch (error) {
      console.error('Error loading map data:', error)
    } finally {
      setLoading(false)
    }
  }, [siteId, dateRange.from, dateRange.to])

  useEffect(() => {
    if (siteId) {
      loadSite()
    }
  }, [siteId, loadSite])

  useEffect(() => {
    if (siteId && dateRange) {
      loadMapData()
    }
  }, [siteId, dateRange, loadMapData])

  // Default center (world center) if no bounds
  const defaultCenter = [20, 0]
  const defaultZoom = 2

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {site?.name || 'Loading...'} - Map
          </h1>
          {site && (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-mono bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1.5 rounded-lg text-xs">
                {site.tracking_id}
              </span>
            </div>
          )}
        </div>

        {/* Date Range Picker */}
        <div className="mb-6">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-500"></div>
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              Loading map data...
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            {locations.length === 0 ? (
              <div className="h-[600px] flex items-center justify-center text-gray-400 dark:text-gray-500">
                <div className="text-center">
                  <p className="text-lg mb-2">No location data available</p>
                  <p className="text-sm">
                    No pageviews with geolocation data for this period
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-[600px] relative">
                <MapContainer
                  center={
                    bounds
                      ? [
                          (bounds[0][0] + bounds[1][0]) / 2,
                          (bounds[0][1] + bounds[1][1]) / 2
                        ]
                      : defaultCenter
                  }
                  zoom={defaultZoom}
                  style={{ height: '100%', width: '100%', zIndex: 0 }}
                  scrollWheelZoom={true}
                  className="z-0"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {bounds && <FitBounds bounds={bounds} />}
                  {groupedLocations.map(group => (
                    <AdaptiveMarker
                      key={`${group.position[0]}-${group.position[1]}-${group.locations.length}`}
                      position={group.position}
                      locations={group.locations}
                    />
                  ))}
                </MapContainer>
              </div>
            )}
            {locations.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing{' '}
                  <span className="font-medium text-gray-900 dark:text-white">
                    {groupedLocations.length}
                  </span>{' '}
                  location{groupedLocations.length !== 1 ? 's' : ''} (
                  <span className="font-medium text-gray-900 dark:text-white">
                    {locations.length}
                  </span>{' '}
                  pageview{locations.length !== 1 ? 's' : ''})
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
