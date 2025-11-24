import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { sitesApi } from '../api/sites.js'
import { statsApi } from '../api/stats.js'
import { DateRangePicker } from '../components/DateRangePicker.jsx'

export function EventListPage() {
  const { siteId } = useParams()
  const [site, setSite] = useState(null)
  const [events, setEvents] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  })
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)

  // Filter states
  const [dateRange, setDateRange] = useState(null)
  const [deviceType, setDeviceType] = useState('')
  const [os, setOs] = useState('')
  const [location, setLocation] = useState('')
  const [visitorId, setVisitorId] = useState('')

  // Get unique values for dropdowns
  const [deviceTypes, setDeviceTypes] = useState([])
  const [osList, setOsList] = useState([])

  const loadSite = useCallback(async () => {
    if (!siteId) return
    try {
      const data = await sitesApi.getSite(siteId)
      setSite(data)
    } catch (error) {
      console.error('Error loading site:', error)
    }
  }, [siteId])

  const loadFilterOptions = useCallback(async () => {
    if (!siteId) return
    try {
      // Load a sample of events to get unique device types and OS
      const data = await statsApi.getEvents(siteId, 1, 1000)
      const uniqueDevices = [
        ...new Set(data.events.map(e => e.device_type).filter(Boolean))
      ]
      const uniqueOs = [...new Set(data.events.map(e => e.os).filter(Boolean))]
      setDeviceTypes(uniqueDevices.sort())
      setOsList(uniqueOs.sort())
    } catch (error) {
      console.error('Error loading filter options:', error)
    }
  }, [siteId])

  const loadEvents = useCallback(
    async page => {
      if (!siteId) return
      setLoading(true)
      try {
        const filters = {}
        if (dateRange?.from && dateRange?.to) {
          filters.from = dateRange.from
          filters.to = dateRange.to
        }
        if (deviceType) filters.device_type = deviceType
        if (os) filters.os = os
        if (location) filters.location = location
        if (visitorId) filters.visitor_id = visitorId

        const data = await statsApi.getEvents(siteId, page, 50, filters)
        setEvents(data.events)
        setPagination(data.pagination)
      } catch (error) {
        console.error('Error loading events:', error)
      } finally {
        setLoading(false)
      }
    },
    [siteId, dateRange, deviceType, os, location, visitorId]
  )

  useEffect(() => {
    if (siteId) {
      loadSite()
      loadFilterOptions()
    }
  }, [siteId, loadSite, loadFilterOptions])

  useEffect(() => {
    if (siteId) {
      setCurrentPage(1) // Reset to first page when filters change
    }
  }, [siteId, dateRange, deviceType, os, location, visitorId])

  useEffect(() => {
    if (siteId) {
      loadEvents(currentPage)
    }
  }, [siteId, currentPage, loadEvents])

  const formatDate = dateString => {
    // SQLite returns datetime as 'YYYY-MM-DD HH:MM:SS' (stored as UTC)
    // Convert to ISO format with 'Z' to indicate UTC, then parse & display in local timezone
    let date
    if (dateString.includes('T')) {
      // Already in ISO format
      date = new Date(dateString)
    } else {
      // SQLite format: 'YYYY-MM-DD HH:MM:SS' -> convert to ISO
      const isoString = dateString.replace(' ', 'T') + 'Z'
      date = new Date(isoString)
    }

    // Use local timezone for display
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`
  }

  const formatLocation = (city, country) => {
    const parts = []
    if (city) parts.push(city)
    if (country) parts.push(country)
    return parts.length > 0 ? parts.join(', ') : '-'
  }

  const handlePageChange = newPage => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setCurrentPage(newPage)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const clearFilters = () => {
    setDateRange(null)
    setDeviceType('')
    setOs('')
    setLocation('')
    setVisitorId('')
    setCurrentPage(1)
  }

  const hasActiveFilters =
    dateRange || deviceType || os || location || visitorId

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {site?.name || 'Loading...'} - Events
          </h1>
          {site && (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-mono bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1.5 rounded-lg text-xs">
                {site.tracking_id}
              </span>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Filters
            </h2>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-2.5 py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 rounded transition-colors"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Date Range - Compact inline */}
          <div className="mb-3">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
          </div>

          {/* Other Filters - Compact row */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {/* Device Type */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Device
              </label>
              <select
                value={deviceType}
                onChange={e => setDeviceType(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="">All</option>
                {deviceTypes.map(dt => (
                  <option key={dt} value={dt}>
                    {dt.charAt(0).toUpperCase() + dt.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* OS */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                OS
              </label>
              <select
                value={os}
                onChange={e => setOs(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="">All</option>
                {osList.map(o => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="City/Country..."
                className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Visitor ID */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Visitor ID
              </label>
              <input
                type="text"
                value={visitorId}
                onChange={e => setVisitorId(e.target.value)}
                placeholder="vis_..."
                className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-500"></div>
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              Loading events...
            </p>
          </div>
        ) : (
          <>
            {/* Events Table */}
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px]">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        URL Path
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Referrer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Device
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        OS
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Browser
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Session
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        Visitor ID
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {events.length === 0 ? (
                      <tr>
                        <td
                          colSpan="9"
                          className="px-6 py-12 text-center text-gray-400 dark:text-gray-500"
                        >
                          No events found
                        </td>
                      </tr>
                    ) : (
                      events.map(event => (
                        <tr
                          key={event.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(event.occurred_at)}
                          </td>
                          <td className="px-6 py-4 text-sm font-mono text-gray-900 dark:text-gray-100">
                            {event.url_path || '/'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                            {event.referrer_domain ? (
                              <span title={event.referrer || ''}>
                                {event.referrer_domain}
                              </span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500 italic">
                                Direct
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 capitalize">
                            {event.device_type || 'unknown'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                            {event.os || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                            {event.browser || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                            {formatLocation(event.ip_city, event.ip_country)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {event.is_unique_session ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                                New
                              </span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">
                                -
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {event.visitor_id ? (
                              <span
                                className="font-mono text-xs text-gray-600 dark:text-gray-400"
                                title={event.visitor_id}
                              >
                                {event.visitor_id}
                              </span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">
                                -
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Showing {(currentPage - 1) * pagination.limit + 1} to{' '}
                  {Math.min(currentPage * pagination.limit, pagination.total)}{' '}
                  of {pagination.total.toLocaleString()} events
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from(
                      { length: Math.min(5, pagination.totalPages) },
                      (_, i) => {
                        let pageNum
                        if (pagination.totalPages <= 5) {
                          pageNum = i + 1
                        } else if (currentPage <= 3) {
                          pageNum = i + 1
                        } else if (currentPage >= pagination.totalPages - 2) {
                          pageNum = pagination.totalPages - 4 + i
                        } else {
                          pageNum = currentPage - 2 + i
                        }
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                              currentPage === pageNum
                                ? 'bg-blue-600 dark:bg-blue-500 text-white'
                                : 'text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                          >
                            {pageNum}
                          </button>
                        )
                      }
                    )}
                  </div>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === pagination.totalPages}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
