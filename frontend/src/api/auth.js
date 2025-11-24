import client from './client.js'

export const authApi = {
  login: async (email, password) => {
    const response = await client.post('/api/auth/login', { email, password })
    return response.data
  },

  logout: async () => {
    await client.post('/api/auth/logout')
  },
}

