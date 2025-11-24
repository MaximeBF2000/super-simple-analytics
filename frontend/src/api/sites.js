import client from './client.js'

export const sitesApi = {
  getSites: async () => {
    const response = await client.get('/api/sites')
    return response.data
  },

  getSite: async (id) => {
    const response = await client.get(`/api/sites/${id}`)
    return response.data
  },

  createSite: async (data) => {
    const response = await client.post('/api/sites', data)
    return response.data
  },

  updateSite: async (id, data) => {
    const response = await client.put(`/api/sites/${id}`, data)
    return response.data
  },

  deleteSite: async (id) => {
    const response = await client.delete(`/api/sites/${id}`)
    return response.data
  },
}

