import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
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
  const [hoveredSite, setHoveredSite] = useState(null)
  const { logout } = useAuth()
  const { isDark, toggleDarkMode } = useDarkMode()
  const { siteId } = useParams()
  const navigate = useNavigate()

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

      {/* Liste des sites */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-gray-500 dark:text-gray-400 text-sm">Loading...</div>
        ) : sites.length === 0 ? (
          <div className="p-4 text-gray-500 dark:text-gray-400 text-sm">No sites</div>
        ) : (
          <nav className="p-2 space-y-1">
            {sites.map(site => (
              <div
                key={site.id}
                className="group relative"
                onMouseEnter={() => setHoveredSite(site.id)}
                onMouseLeave={() => setHoveredSite(null)}
              >
                <Link
                  to={`/${site.id}`}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    siteId === String(site.id)
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <span className="truncate flex-1">{site.name}</span>
                  {hoveredSite === site.id && (
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={e => {
                          e.preventDefault()
                          handleEditSite(site)
                        }}
                        className="p-1 text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        title="Edit"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={e => {
                          e.preventDefault()
                          handleDeleteSite(site)
                        }}
                        className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </Link>
              </div>
            ))}
          </nav>
        )}
      </div>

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
