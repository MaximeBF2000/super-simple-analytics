import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { sitesApi } from '../api/sites.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useDarkMode } from '../context/DarkModeContext.jsx'

export function Sidebar() {
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingSite, setEditingSite] = useState(null)
  const [siteName, setSiteName] = useState('')
  const [siteDomain, setSiteDomain] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showSiteDropdown, setShowSiteDropdown] = useState(false)
  const { logout } = useAuth()
  const { isDark, toggleDarkMode } = useDarkMode()
  const { siteId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const currentSite = sites.find(s => String(s.id) === String(siteId))
  const isEventsView = location.pathname.includes('/events')
  const isMapView = location.pathname.includes('/map')

  useEffect(() => {
    loadSites()
  }, [])

  const loadSites = async () => {
    try {
      const data = await sitesApi.getSites()
      setSites(data)
    } catch (error) {
      console.error('Error loading sites:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSite = async e => {
    e.preventDefault()
    setSubmitting(true)

    try {
      await sitesApi.createSite({
        name: siteName,
        domain: siteDomain
      })
      setSiteName('')
      setSiteDomain('')
      setShowModal(false)
      loadSites()
    } catch (error) {
      console.error('Error creating site:', error)
      alert('Error creating site')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSite = site => {
    setEditingSite(site)
    setSiteName(site.name)
    setSiteDomain(site.domain)
    setShowModal(true)
  }

  const handleUpdateSite = async e => {
    e.preventDefault()
    setSubmitting(true)

    try {
      await sitesApi.updateSite(editingSite.id, {
        name: siteName,
        domain: siteDomain
      })
      setSiteName('')
      setSiteDomain('')
      setEditingSite(null)
      setShowModal(false)
      loadSites()
    } catch (error) {
      console.error('Error updating site:', error)
      alert('Error updating site')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSite = async site => {
    if (!confirm(`Are you sure you want to delete "${site.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      await sitesApi.deleteSite(site.id)
      loadSites()
      // Si on était sur ce site, rediriger vers la liste
      if (siteId === String(site.id)) {
        navigate('/')
      }
    } catch (error) {
      console.error('Error deleting site:', error)
      alert('Error deleting site')
    }
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingSite(null)
    setSiteName('')
    setSiteDomain('')
  }

  const handleSiteChange = (newSiteId) => {
    setShowSiteDropdown(false)
    // Navigate to dashboard of the new site, preserving the current view type
    if (isEventsView) {
      navigate(`/${newSiteId}/events`)
    } else if (isMapView) {
      navigate(`/${newSiteId}/map`)
    } else if (siteId) {
      navigate(`/${newSiteId}`)
    } else {
      // If no site was selected, go to dashboard
      navigate(`/${newSiteId}`)
    }
  }

  return (
    <div className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col h-screen shadow-sm">
      {/* Logo + Dark Mode Toggle */}
      <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
          SuperSimpleAnalytics
        </h1>
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? (
            <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
      </div>

      {/* Site Selector Dropdown */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-800">
        <div className="relative">
          <button
            onClick={() => setShowSiteDropdown(!showSiteDropdown)}
            className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-left flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {currentSite?.name || 'Select a site'}
              </div>
              {currentSite && (
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {currentSite.domain}
                </div>
              )}
            </div>
            <svg
              className={`w-5 h-5 text-gray-400 dark:text-gray-500 transition-transform ${
                showSiteDropdown ? 'transform rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showSiteDropdown && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowSiteDropdown(false)}
              />
              <div className="absolute z-20 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {loading ? (
                  <div className="p-4 text-gray-500 dark:text-gray-400 text-sm text-center">Loading...</div>
                ) : sites.length === 0 ? (
                  <div className="p-4 text-gray-500 dark:text-gray-400 text-sm text-center">No sites</div>
                ) : (
                  <div className="py-1">
                    {sites.map(site => (
                      <div key={site.id} className="group">
                        <button
                          onClick={() => handleSiteChange(site.id)}
                          className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                            siteId === String(site.id)
                              ? 'bg-blue-50 dark:bg-blue-900/30'
                              : ''
                          }`}
                        >
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {site.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {site.domain}
                          </div>
                        </button>
                        {siteId === String(site.id) && (
                          <div className="px-4 py-1 flex gap-2 border-t border-gray-100 dark:border-gray-700">
                            <button
                              onClick={e => {
                                e.stopPropagation()
                                setShowSiteDropdown(false)
                                handleEditSite(site)
                              }}
                              className="flex-1 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={e => {
                                e.stopPropagation()
                                setShowSiteDropdown(false)
                                handleDeleteSite(site)
                              }}
                              className="flex-1 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      {siteId && (
        <div className="flex-1 overflow-y-auto p-2">
          <nav className="space-y-1">
            <Link
              to={`/${siteId}`}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                !isEventsView && !isMapView
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Dashboard</span>
            </Link>
            <Link
              to={`/${siteId}/events`}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isEventsView
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <span>Events</span>
            </Link>
            <Link
              to={`/${siteId}/map`}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isMapView
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>Map</span>
            </Link>
          </nav>
        </div>
      )}


      {/* Bouton Nouveau site */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-800">
        <button
          onClick={() => {
            setEditingSite(null)
            setSiteName('')
            setSiteDomain('')
            setShowModal(true)
          }}
          className="w-full px-4 py-2.5 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
        >
          + New Site
        </button>
      </div>

      {/* Bouton Logout */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-800">
        <button
          onClick={logout}
          className="w-full px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors text-sm font-medium"
        >
          Logout
        </button>
      </div>

      {/* Modal Créer/Éditer site */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {editingSite ? 'Edit Site' : 'New Site'}
            </h2>
            <form onSubmit={editingSite ? handleUpdateSite : handleCreateSite}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Site Name
                  </label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={e => setSiteName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="My website"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Domain
                  </label>
                  <input
                    type="text"
                    value={siteDomain}
                    onChange={e => setSiteDomain(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="example.com"
                  />
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm"
                >
                  {submitting ? 'Saving...' : editingSite ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
