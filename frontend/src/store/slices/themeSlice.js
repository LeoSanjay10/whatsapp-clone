import { createSlice } from '@reduxjs/toolkit'

function applyTheme(mode) {
  document.documentElement.className = mode === 'light' ? 'theme-light' : 'theme-dark'
  localStorage.setItem('wa_theme', mode)
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: localStorage.getItem('wa_theme') || 'dark',
  },
  reducers: {
    setTheme(state, { payload }) {
      state.mode = payload
      applyTheme(payload)
    },
    toggleTheme(state) {
      const next = state.mode === 'dark' ? 'light' : 'dark'
      state.mode = next
      applyTheme(next)
    },
  },
})

export const { setTheme, toggleTheme } = themeSlice.actions
export default themeSlice.reducer
