// [COMPLETE] Convenience hook around the auth slice + authService.
import { useDispatch, useSelector } from 'react-redux'
import { setCredentials, logout as logoutAction } from '../store/slices/authSlice'
import { authService } from '../services/authService'

export function useAuth() {
  const dispatch = useDispatch()
  const { user, accessToken } = useSelector((s) => s.auth)

  const login = async (email, password) => {
    const data = await authService.login({ email, password })
    dispatch(setCredentials(data))
    return data
  }

  const register = async (username, email, password) => {
    const data = await authService.register({ username, email, password })
    dispatch(setCredentials(data))
    return data
  }

  const logout = async () => {
    const refreshToken = JSON.parse(localStorage.getItem('wa_auth') || '{}').refreshToken
    try { if (refreshToken) await authService.logout(refreshToken) } catch {}
    dispatch(logoutAction())
  }

  return { user, isAuthenticated: !!accessToken, login, register, logout }
}
