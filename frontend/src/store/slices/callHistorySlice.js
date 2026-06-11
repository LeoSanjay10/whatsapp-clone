import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { chatService } from '../../services/chatService'

export const fetchCallHistory = createAsyncThunk(
  'callHistory/fetch',
  async () => chatService.listCalls()
)

const callHistorySlice = createSlice({
  name: 'callHistory',
  initialState: {
    records: [],
    loaded: false,
  },
  reducers: {
    prependCall(state, { payload }) {
      state.records.unshift(payload)
    },
    updateCall(state, { payload: { id, ...changes } }) {
      const idx = state.records.findIndex((r) => String(r.id) === String(id))
      if (idx !== -1) Object.assign(state.records[idx], changes)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchCallHistory.fulfilled, (state, { payload }) => {
      state.records = payload
      state.loaded = true
    })
  },
})

export const { prependCall, updateCall } = callHistorySlice.actions
export default callHistorySlice.reducer
