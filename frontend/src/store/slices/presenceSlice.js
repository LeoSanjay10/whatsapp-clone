import { createSlice } from '@reduxjs/toolkit'

const presenceSlice = createSlice({
  name: 'presence',
  initialState: { online: {}, typing: {}, lastSeen: {} },
  reducers: {
    setOnline(state, { payload }) {
      state.online[payload.userId] = payload.online
      if (!payload.online && payload.lastSeen) {
        state.lastSeen[payload.userId] = payload.lastSeen
      }
    },
    setTyping(state, { payload }) {
      const { conversationId, userId, typing } = payload
      state.typing[conversationId] = state.typing[conversationId] || {}
      if (typing) state.typing[conversationId][userId] = true
      else delete state.typing[conversationId][userId]
    },
  },
})
export const { setOnline, setTyping } = presenceSlice.actions
export default presenceSlice.reducer
