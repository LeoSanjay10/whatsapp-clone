// [COMPLETE] Auth state with localStorage persistence for "stay logged in".
import { createSlice } from '@reduxjs/toolkit'

const persisted = (() => {
  try { return JSON.parse(localStorage.getItem('wa_auth')) || {} } catch { return {} }
})()

const initialState = {
  user: persisted.user || null,
  accessToken: persisted.accessToken || null,
  refreshToken: persisted.refreshToken || null,
}

function persist(state) {
  localStorage.setItem('wa_auth', JSON.stringify({
    user: state.user, accessToken: state.accessToken, refreshToken: state.refreshToken,
  }))
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, { payload }) {
      state.user = payload.user
      state.accessToken = payload.accessToken
      state.refreshToken = payload.refreshToken
      persist(state)
    },
    setTokens(state, { payload }) {
      state.accessToken = payload.accessToken
      state.refreshToken = payload.refreshToken
      persist(state)
    },
    setUser(state, { payload }) { state.user = payload; persist(state) },
    logout(state) {
      state.user = null; state.accessToken = null; state.refreshToken = null
      localStorage.removeItem('wa_auth')
    },
  },
})

export const { setCredentials, setTokens, setUser, logout } = authSlice.actions
export default authSlice.reducer
