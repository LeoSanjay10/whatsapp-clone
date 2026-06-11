import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  active: false,
  conversationId: null,
  conversationTitle: null,
  type: null,         // 'audio' | 'video'
  isHost: false,
  participants: [],   // [{ userId, userName, userPicture }]
  incomingInvite: null, // { conversationId, conversationTitle, type, fromId, fromName }
}

const groupCallSlice = createSlice({
  name: 'groupCall',
  initialState,
  reducers: {
    startGroupCall(state, { payload: { conversationId, conversationTitle, type } }) {
      state.active = true
      state.isHost = true
      state.conversationId = conversationId
      state.conversationTitle = conversationTitle
      state.type = type
      state.participants = []
      state.incomingInvite = null
    },
    receiveGroupInvite(state, { payload }) {
      if (state.active) return
      state.incomingInvite = payload
    },
    acceptGroupCall(state) {
      if (!state.incomingInvite) return
      state.active = true
      state.isHost = false
      state.conversationId = state.incomingInvite.conversationId
      state.conversationTitle = state.incomingInvite.conversationTitle
      state.type = state.incomingInvite.type
      state.participants = []
      state.incomingInvite = null
    },
    declineGroupInvite(state) {
      state.incomingInvite = null
    },
    addGroupParticipant(state, { payload: { userId, userName, userPicture } }) {
      if (!state.participants.find((p) => p.userId === userId)) {
        state.participants.push({ userId, userName, userPicture: userPicture || null })
      }
    },
    removeGroupParticipant(state, { payload: userId }) {
      state.participants = state.participants.filter((p) => p.userId !== userId)
    },
    endGroupCall() {
      return initialState
    },
  },
})

export const {
  startGroupCall,
  receiveGroupInvite,
  acceptGroupCall,
  declineGroupInvite,
  addGroupParticipant,
  removeGroupParticipant,
  endGroupCall,
} = groupCallSlice.actions

export default groupCallSlice.reducer
