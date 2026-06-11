import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import chatReducer from './slices/chatSlice'
import presenceReducer from './slices/presenceSlice'
import uiReducer from './slices/uiSlice'
import callReducer from './slices/callSlice'
import themeReducer from './slices/themeSlice'
import statusReducer from './slices/statusSlice'
import blockReducer from './slices/blockSlice'
import callHistoryReducer from './slices/callHistorySlice'
import groupCallReducer from './slices/groupCallSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    presence: presenceReducer,
    ui: uiReducer,
    call: callReducer,
    theme: themeReducer,
    status: statusReducer,
    block: blockReducer,
    callHistory: callHistoryReducer,
    groupCall: groupCallReducer,
  },
})
