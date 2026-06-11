import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { chatService } from '../../services/chatService'

export const fetchStatuses = createAsyncThunk(
  'status/fetch',
  async () => chatService.listStatuses()
)

export const createStatus = createAsyncThunk(
  'status/create',
  async (body) => chatService.createStatus(body)
)

export const deleteStatus = createAsyncThunk(
  'status/delete',
  async (statusId) => { await chatService.deleteStatus(statusId); return statusId }
)

const statusSlice = createSlice({
  name: 'status',
  initialState: {
    statuses: [],
    loaded: false,
  },
  reducers: {
    markStatusViewed(state, { payload: statusId }) {
      const s = state.statuses.find((s) => String(s.id) === String(statusId))
      if (s) s.viewedByMe = true
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStatuses.fulfilled, (state, { payload }) => {
        state.statuses = payload
        state.loaded = true
      })
      .addCase(createStatus.fulfilled, (state, { payload }) => {
        state.statuses.push(payload)
      })
      .addCase(deleteStatus.fulfilled, (state, { payload }) => {
        state.statuses = state.statuses.filter((s) => String(s.id) !== String(payload))
      })
  },
})

export const { markStatusViewed } = statusSlice.actions
export default statusSlice.reducer
