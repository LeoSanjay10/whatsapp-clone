import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  status: null,          // null | 'incoming' | 'outgoing' | 'active'
  type: null,            // 'audio' | 'video'
  remoteUserId: null,
  remoteUserName: null,
  conversationId: null,
  callRecordId: null,    // backend CallRecord id for history
  pendingSignals: [],    // [{ type: 'offer'|'answer', data: RTCSdpInit }]
}

const callSlice = createSlice({
  name: 'call',
  initialState,
  reducers: {
    callIncoming(state, { payload }) {
      state.status = 'incoming'
      state.type = payload.type
      state.remoteUserId = String(payload.from)
      state.remoteUserName = payload.fromName
      state.conversationId = payload.conversationId
      state.pendingSignals = [{ type: 'offer', data: payload.offer }]
    },
    callOutgoing(state, { payload }) {
      state.status = 'outgoing'
      state.type = payload.type
      state.remoteUserId = String(payload.to)
      state.remoteUserName = payload.toName
      state.conversationId = payload.conversationId
      state.callRecordId = null
      state.pendingSignals = []
    },
    setCallRecordId(state, { payload }) {
      state.callRecordId = payload
    },
    callAnswered(state, { payload }) {
      state.pendingSignals = [{ type: 'answer', data: payload.answer }]
    },
    callActive(state) {
      state.status = 'active'
    },
    callEnded() {
      return initialState
    },
    clearSignals(state) {
      state.pendingSignals = []
    },
  },
})

export const {
  callIncoming,
  callOutgoing,
  callAnswered,
  callActive,
  callEnded,
  clearSignals,
  setCallRecordId,
} = callSlice.actions

export default callSlice.reducer
