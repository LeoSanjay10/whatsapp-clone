import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { chatService } from '../../services/chatService'

export const fetchBlockedUsers = createAsyncThunk(
  'block/fetch',
  async () => chatService.listBlockedUsers()
)

const blockSlice = createSlice({
  name: 'block',
  initialState: {
    blockedIds: [],   // string[] of blocked user IDs
    loaded: false,
  },
  reducers: {
    addBlock(state, { payload: userId }) {
      const id = String(userId)
      if (!state.blockedIds.includes(id)) state.blockedIds.push(id)
    },
    removeBlock(state, { payload: userId }) {
      state.blockedIds = state.blockedIds.filter((id) => id !== String(userId))
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchBlockedUsers.fulfilled, (state, { payload }) => {
      state.blockedIds = payload.map((u) => String(u.id))
      state.loaded = true
    })
  },
})

export const { addBlock, removeBlock } = blockSlice.actions
export default blockSlice.reducer
