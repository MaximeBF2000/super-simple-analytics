import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sitesApi } from '../api/sites.js'

export function SitesListPage() {
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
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

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-gray-500">Chargement...</div>
      </div>
    )
  }

  if (sites.length === 0) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Aucun site
          </h2>
          <p className="text-gray-600 mb-4">
            Créez votre premier site pour commencer à suivre vos statistiques.
          </p>
        </div>
      </div>
    )
  }

  // Si un seul site, rediriger vers son dashboard
  if (sites.length === 1) {
    navigate(`/${sites[0].id}`, { replace: true })
    return null
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Mes sites</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sites.map((site) => (
          <div
            key={site.id}
            onClick={() => navigate(`/${site.id}`)}
            className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              {site.name}
            </h2>
            <p className="text-sm text-gray-600 mb-2">{site.domain}</p>
            <p className="text-xs text-gray-500 font-mono">{site.tracking_id}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

