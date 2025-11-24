import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { sitesApi } from '../api/sites.js'
import { statsApi } from '../api/stats.js'
import { DateRangePicker } from '../components/DateRangePicker.jsx'
import { KpiCard } from '../components/KpiCard.jsx'
import { TrafficLineChart } from '../components/TrafficLineChart.jsx'
import { TrackingSnippet } from '../components/TrackingSnippet.jsx'
import { toLocalISOString } from '../utils/dateFormat.js'

export function SiteDashboardPage() {
  const { siteId } = useParams()
  const [site, setSite] = useState(null)
  const [dateRange, setDateRange] = useState(() => {
    // Par défaut : aujourd'hui (0h00 à maintenant)
    const now = new Date()
    const from = new Date(now)
    from.setHours(0, 0, 0, 0)
    // S'assurer que 'to' est bien maintenant, pas la fin de journée
    return {
      from: toLocalISOString(from),
      to: toLocalISOString(now)
    }
  })
  const [overview, setOverview] = useState(null)
  const [breakdown, setBreakdown] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTrackingSnippet, setShowTrackingSnippet] = useState(false)
  const [expandedSections, setExpandedSections] = useState({
    topPages: false,
    topReferrers: false,
    devices: false,
    os: false,
    browsers: false
  })
  const [studyQueryParams, setStudyQueryParams] = useState(false)

  useEffect(() => {
    if (siteId) {
      loadSite()
    }
  }, [siteId])

  useEffect(() => {
    if (siteId && dateRange) {
      loadStats()
    }
  }, [siteId, dateRange])

  const loadSite = async () => {
    try {
      const data = await sitesApi.getSite(siteId)
      setSite(data)
    } catch (error) {
      console.error('Error loading site:', error)
    }
  }

  const loadStats = async () => {
    setLoading(true)
    try {
      const [overviewData, breakdownData] = await Promise.all([
        statsApi.getOverview(siteId, dateRange.from, dateRange.to),
        statsApi.getBreakdown(siteId, dateRange.from, dateRange.to)
      ])
      setOverview(overviewData)
      setBreakdown(breakdownData)
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const uniquePagesPerSession =
    overview?.unique_pages_per_session !== undefined
      ? overview.unique_pages_per_session.toFixed(2)
      : '0.00'

  const toggleSection = section => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const DEFAULT_VISIBLE = 5

  // Process top_pages data based on query params setting
  const processedTopPages = () => {
    if (!breakdown?.top_pages || breakdown.top_pages.length === 0) {
      return []
    }

    if (studyQueryParams) {
      // Keep current behavior: show pages with query params as separate entries
      return breakdown.top_pages
    } else {
      // Group pages by path (without query params)
      const grouped = {}

      breakdown.top_pages.forEach(page => {
        // Extract path without query params
        const pathWithoutQuery = page.path.split('?')[0]

        if (grouped[pathWithoutQuery]) {
          grouped[pathWithoutQuery].views += page.views
        } else {
          grouped[pathWithoutQuery] = {
            path: pathWithoutQuery,
            views: page.views
          }
        }
      })

      // Convert to array and sort by views descending
      return Object.values(grouped).sort((a, b) => b.views - a.views)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {site?.name || 'Loading...'}
            </h1>
            {site && (
              <button
                onClick={() => setShowTrackingSnippet(!showTrackingSnippet)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Get on your website
              </button>
            )}
          </div>
          {site && (
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <span className="font-mono bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1.5 rounded-lg text-xs">
                  {site.tracking_id}
                </span>
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {site.domain}
              </div>
            </div>
          )}
        </div>

        {/* Tracking Snippet */}
        {site && showTrackingSnippet && (
          <div className="mb-8">
            <TrackingSnippet trackingId={site.tracking_id} />
          </div>
        )}

        {/* Date Range Picker */}
        <div className="mb-8">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-500"></div>
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              Loading data...
            </p>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <KpiCard
                label="Page Views"
                value={overview?.pageviews_total?.toLocaleString() || '0'}
              />
              <KpiCard
                label="Sessions"
                value={overview?.sessions_total?.toLocaleString() || '0'}
              />
              <KpiCard
                label="Visitors"
                value={overview?.visitors_total?.toLocaleString() || '0'}
              />
              <KpiCard
                label="Pages / Visit (avg.)"
                value={uniquePagesPerSession}
              />
            </div>

            {/* Graphique */}
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 mb-8">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Traffic Over Time
              </h2>
              <TrafficLineChart data={overview?.timeseries || []} />
            </div>

            {/* Top Pages et Top Referrers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 items-start">
              {/* Top Pages */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-5 items-center">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Top Pages
                    </h2>
                    {/* Query params checkbox */}
                    <div>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={studyQueryParams}
                          onChange={e => setStudyQueryParams(e.target.checked)}
                          className="cursor-pointer w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600"
                        />
                        <span className="text-xs text-gray-700 dark:text-gray-300">
                          Show query params
                        </span>
                      </label>
                    </div>
                  </div>
                  {processedTopPages().length > DEFAULT_VISIBLE && (
                    <button
                      onClick={() => toggleSection('topPages')}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      aria-label={
                        expandedSections.topPages ? 'Collapse' : 'Expand'
                      }
                    >
                      <span className="text-xs">
                        {expandedSections.topPages
                          ? `Show less`
                          : `Show all (${processedTopPages().length})`}
                      </span>
                      <svg
                        className={`w-4 h-4 transition-transform ${
                          expandedSections.topPages ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                  )}
                </div>
                {processedTopPages().length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-3 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                            Page
                          </th>
                          <th className="text-right py-3 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                            Vues
                          </th>
                          <th className="text-right py-3 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                            %
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {(expandedSections.topPages
                          ? processedTopPages()
                          : processedTopPages().slice(0, DEFAULT_VISIBLE)
                        ).map((page, index) => {
                          const percentage =
                            overview?.pageviews_total > 0
                              ? (
                                  (page.views / overview.pageviews_total) *
                                  100
                                ).toFixed(1)
                              : '0.0'
                          return (
                            <tr
                              key={index}
                              className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            >
                              <td className="py-3 text-gray-900 dark:text-gray-100 font-mono text-xs">
                                {page.path}
                              </td>
                              <td className="py-3 text-right text-gray-700 dark:text-gray-300 font-medium">
                                {page.views.toLocaleString()}
                              </td>
                              <td className="py-3 text-right text-gray-500 dark:text-gray-400">
                                {percentage}%
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400 dark:text-gray-500">
                    No data for this period
                  </div>
                )}
              </div>

              {/* Top Referrers */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Top Referrers
                  </h2>
                  {breakdown?.top_referrers &&
                    breakdown.top_referrers.length > DEFAULT_VISIBLE && (
                      <button
                        onClick={() => toggleSection('topReferrers')}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        aria-label={
                          expandedSections.topReferrers ? 'Collapse' : 'Expand'
                        }
                      >
                        <span className="text-xs">
                          {expandedSections.topReferrers
                            ? `Show less`
                            : `Show all (${breakdown.top_referrers.length})`}
                        </span>
                        <svg
                          className={`w-4 h-4 transition-transform ${
                            expandedSections.topReferrers ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                    )}
                </div>
                {breakdown?.top_referrers &&
                breakdown.top_referrers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-3 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                            Domain
                          </th>
                          <th className="text-right py-3 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                            Views
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {(expandedSections.topReferrers
                          ? breakdown.top_referrers
                          : breakdown.top_referrers.slice(0, DEFAULT_VISIBLE)
                        ).map((referrer, index) => (
                          <tr
                            key={index}
                            className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <td className="py-3 text-gray-900 dark:text-gray-100">
                              {referrer.referrer_domain}
                            </td>
                            <td className="py-3 text-right text-gray-700 dark:text-gray-300 font-medium">
                              {referrer.views.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400 dark:text-gray-500">
                    No data for this period
                  </div>
                )}
              </div>
            </div>

            {/* Device, OS, Browser Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 items-start">
              {/* Device Breakdown */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Devices
                  </h2>
                  {breakdown?.devices &&
                    breakdown.devices.length > DEFAULT_VISIBLE && (
                      <button
                        onClick={() => toggleSection('devices')}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        aria-label={
                          expandedSections.devices ? 'Collapse' : 'Expand'
                        }
                      >
                        <span className="text-xs">
                          {expandedSections.devices
                            ? `Show less`
                            : `Show all (${breakdown.devices.length})`}
                        </span>
                        <svg
                          className={`w-4 h-4 transition-transform ${
                            expandedSections.devices ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                    )}
                </div>
                {breakdown?.devices && breakdown.devices.length > 0 ? (
                  <div className="space-y-4">
                    {(expandedSections.devices
                      ? breakdown.devices
                      : breakdown.devices.slice(0, DEFAULT_VISIBLE)
                    ).map((device, index) => {
                      const percentage =
                        overview?.pageviews_total > 0
                          ? (
                              (device.views / overview.pageviews_total) *
                              100
                            ).toFixed(1)
                          : '0.0'
                      return (
                        <div key={index}>
                          <div className="flex justify-between text-sm mb-2">
                            <span className="text-gray-700 dark:text-gray-300 capitalize font-medium">
                              {device.type}
                            </span>
                            <span className="text-gray-600 dark:text-gray-400">
                              {device.views.toLocaleString()} ({percentage}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5">
                            <div
                              className="bg-blue-600 dark:bg-blue-500 h-2.5 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                    No data
                  </div>
                )}
              </div>

              {/* OS Breakdown */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Operating Systems
                  </h2>
                  {breakdown?.os && breakdown.os.length > DEFAULT_VISIBLE && (
                    <button
                      onClick={() => toggleSection('os')}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      aria-label={expandedSections.os ? 'Collapse' : 'Expand'}
                    >
                      <span className="text-xs">
                        {expandedSections.os
                          ? `Show less`
                          : `Show all (${breakdown.os.length})`}
                      </span>
                      <svg
                        className={`w-4 h-4 transition-transform ${
                          expandedSections.os ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                  )}
                </div>
                {breakdown?.os && breakdown.os.length > 0 ? (
                  <div className="space-y-3">
                    {(expandedSections.os
                      ? breakdown.os
                      : breakdown.os.slice(0, DEFAULT_VISIBLE)
                    ).map((os, index) => {
                      const percentage =
                        overview?.pageviews_total > 0
                          ? (
                              (os.views / overview.pageviews_total) *
                              100
                            ).toFixed(1)
                          : '0.0'
                      return (
                        <div key={index}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-gray-700 dark:text-gray-300 font-medium truncate pr-2">
                              {os.name}
                            </span>
                            <span className="text-gray-600 dark:text-gray-400 whitespace-nowrap">
                              {os.views.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                            <div
                              className="bg-green-600 dark:bg-green-500 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                    No data
                  </div>
                )}
              </div>

              {/* Browser Breakdown */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Browsers
                  </h2>
                  {breakdown?.browsers &&
                    breakdown.browsers.length > DEFAULT_VISIBLE && (
                      <button
                        onClick={() => toggleSection('browsers')}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        aria-label={
                          expandedSections.browsers ? 'Collapse' : 'Expand'
                        }
                      >
                        <span className="text-xs">
                          {expandedSections.browsers
                            ? `Show less (${DEFAULT_VISIBLE})`
                            : `Show all (${breakdown.browsers.length})`}
                        </span>
                        <svg
                          className={`w-4 h-4 transition-transform ${
                            expandedSections.browsers ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                    )}
                </div>
                {breakdown?.browsers && breakdown.browsers.length > 0 ? (
                  <div className="space-y-3">
                    {(expandedSections.browsers
                      ? breakdown.browsers
                      : breakdown.browsers.slice(0, DEFAULT_VISIBLE)
                    ).map((browser, index) => {
                      const percentage =
                        overview?.pageviews_total > 0
                          ? (
                              (browser.views / overview.pageviews_total) *
                              100
                            ).toFixed(1)
                          : '0.0'
                      return (
                        <div key={index}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-gray-700 dark:text-gray-300 font-medium truncate pr-2">
                              {browser.name}
                            </span>
                            <span className="text-gray-600 dark:text-gray-400 whitespace-nowrap">
                              {browser.views.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                            <div
                              className="bg-purple-600 dark:bg-purple-500 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                    No data
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
