import client from './client.js'

export const statsApi = {
  getOverview: async (siteId, from, to) => {
    const params = new URLSearchParams()
    if (from) params.append('from', from)
    if (to) params.append('to', to)
    
    const response = await client.get(
      `/api/sites/${siteId}/stats/overview?${params.toString()}`
    )
    return response.data
  },

  getBreakdown: async (siteId, from, to) => {
    const params = new URLSearchParams()
    if (from) params.append('from', from)
    if (to) params.append('to', to)
    
    const response = await client.get(
      `/api/sites/${siteId}/stats/breakdown?${params.toString()}`
    )
    return response.data
  },

  getEvents: async (siteId, page = 1, limit = 50, filters = {}) => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('limit', limit)
    
    if (filters.from) params.append('from', filters.from)
    if (filters.to) params.append('to', filters.to)
    if (filters.device_type) params.append('device_type', filters.device_type)
    if (filters.os) params.append('os', filters.os)
    if (filters.location) params.append('location', filters.location)
    if (filters.visitor_id) params.append('visitor_id', filters.visitor_id)
    
    const response = await client.get(
      `/api/sites/${siteId}/events?${params.toString()}`
    )
    return response.data
  },

  getMapData: async (siteId, from, to) => {
    const params = new URLSearchParams()
    if (from) params.append('from', from)
    if (to) params.append('to', to)
    
    const response = await client.get(
      `/api/sites/${siteId}/stats/map?${params.toString()}`
    )
    return response.data
  },
}

