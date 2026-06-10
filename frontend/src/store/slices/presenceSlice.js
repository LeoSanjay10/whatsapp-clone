// [SCAFFOLD] Online users + typing maps, fed by socket events (phase 4).
import { createSlice } from '@reduxjs/toolkit'

const presenceSlice = createSlice({
  name: 'presence',
  initialState: { online: {}, typing: {} }, // online[userId]=bool, typing[convId]=Set-like map
  reducers: {
    setOnline(state, { payload }) { state.online[payload.userId] = payload.online },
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
