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
}

