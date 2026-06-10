// [COMPLETE] Axios instance: attaches access token, refreshes once on 401.
import axios from 'axios'
import { store } from '../store'
import { setTokens, logout } from '../store/slices/authSlice'

const client = axios.create({ baseURL: '/api' })

client.interceptors.request.use((config) => {
  const token = store.getState().auth.accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshing = null
client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    if (status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = store.getState().auth.refreshToken
        if (!refreshToken) throw new Error('no refresh token')
        refreshing = refreshing || axios.post('/api/auth/refresh', { refreshToken })
        const { data } = await refreshing
        refreshing = null
        store.dispatch(setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken }))
        original.headers.Authorization = `Bearer ${data.accessToken}`
        return client(original)
      } catch (e) {
        refreshing = null
        store.dispatch(logout())
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default client
