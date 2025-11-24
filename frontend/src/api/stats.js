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

  getEvents: async (siteId, page = 1, limit = 50) => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('limit', limit)
    
    const response = await client.get(
      `/api/sites/${siteId}/events?${params.toString()}`
    )
    return response.data
  },
}

