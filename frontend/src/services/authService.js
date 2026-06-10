// [COMPLETE] Auth API wrapper.
import client from '../api/client'

export const authService = {
  register: (body) => client.post('/auth/register', body).then((r) => r.data),
  login: (body) => client.post('/auth/login', body).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data),
  logout: (refreshToken) => client.post('/auth/logout', { refreshToken }),
}
