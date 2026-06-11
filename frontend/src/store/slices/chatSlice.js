import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { chatService } from '../../services/chatService'

export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async () => chatService.listConversations()
)

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ conversationId }) => {
    const msgs = await chatService.getMessages(conversationId)
    return { conversationId, messages: msgs }
  }
)

export const startDirectChat = createAsyncThunk(
  'chat/startDirectChat',
  async ({ userId }) => chatService.createDirect(userId)
)

export const createGroupConversation = createAsyncThunk(
  'chat/createGroupConversation',
  async ({ name, description, memberIds }) =>
    chatService.createGroup({ name, description, memberIds })
)

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    conversationsLoaded: false,
    messagesById: {},      // { [conversationId]: MessageDto[] }
    messagesLoading: {},   // { [conversationId]: boolean }
    activeConversationId: null,
    replyingTo: null,
  },
  reducers: {
    openConversation(state, { payload }) {
      state.activeConversationId = payload
    },
    setReplyingTo(state, { payload }) { state.replyingTo = payload },
    clearReply(state) { state.replyingTo = null },

    // Optimistic message shown immediately in UI
    addOptimisticMessage(state, { payload }) {
      const key = String(payload.conversationId)
      if (!state.messagesById[key]) state.messagesById[key] = []
      state.messagesById[key].push(payload)
    },

    // REST response confirmed — replace optimistic by tempId, or add if not present
    confirmMessage(state, { payload }) {
      const key = String(payload.conversationId)
      const msgs = state.messagesById[key]
      if (msgs) {
        const byTempId = payload.tempId
          ? msgs.findIndex(m => m.tempId === payload.tempId || m.id === payload.tempId)
          : -1
        const byRealId = msgs.findIndex(m => m.id === payload.id)
        if (byTempId !== -1) {
          msgs[byTempId] = payload
        } else if (byRealId === -1) {
          msgs.push(payload)
        }
      }
      const ci = state.conversations.findIndex(c => String(c.id) === key)
      if (ci !== -1) state.conversations[ci].lastMessage = payload
    },

    // Incoming WebSocket message from any participant
    receiveMessage(state, { payload }) {
      const key = String(payload.conversationId)
      const msgs = state.messagesById[key]
      if (msgs) {
        // Replace optimistic if tempId matches, otherwise add if not duplicate
        const byTempId = payload.tempId
          ? msgs.findIndex(m => m.tempId === payload.tempId)
          : -1
        if (byTempId !== -1) {
          msgs[byTempId] = payload
        } else if (!msgs.some(m => m.id === payload.id)) {
          msgs.push(payload)
        }
      }
      // Update sidebar last message + unread badge
      const ci = state.conversations.findIndex(c => String(c.id) === key)
      if (ci !== -1) {
        state.conversations[ci].lastMessage = payload
        if (String(state.activeConversationId) !== key) {
          state.conversations[ci].unreadCount = (state.conversations[ci].unreadCount || 0) + 1
        }
      }
    },

    markConversationRead(state, { payload: conversationId }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].unreadCount = 0
    },

    prependConversation(state, { payload }) {
      if (!state.conversations.some(c => c.id === payload.id)) {
        state.conversations.unshift(payload)
      }
    },
    setConversationMuted(state, { payload: { conversationId, muted } }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].muted = muted
    },
    setConversationPinned(state, { payload: { conversationId, pinned } }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].pinned = pinned
    },
    setConversationArchived(state, { payload: { conversationId, archived } }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].archived = archived
    },
    setConversationFavourite(state, { payload: { conversationId, isFavourite } }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].isFavourite = isFavourite
    },
    setConversationUnreadCount(state, { payload: { conversationId, unreadCount } }) {
      const ci = state.conversations.findIndex(c => String(c.id) === String(conversationId))
      if (ci !== -1) state.conversations[ci].unreadCount = unreadCount
    },
    clearConversationMessages(state, { payload: conversationId }) {
      const key = String(conversationId)
      state.messagesById[key] = []
      const ci = state.conversations.findIndex(c => String(c.id) === key)
      if (ci !== -1) state.conversations[ci].lastMessage = null
    },
    updateMessageStatus(state, { payload: { conversationId, messageIds, status } }) {
      const key = String(conversationId)
      const msgs = state.messagesById[key]
      if (msgs) {
        const idSet = new Set(messageIds.map(String))
        msgs.forEach((m, i) => {
          if (idSet.has(String(m.id))) msgs[i] = { ...m, status }
        })
      }
      // Update lastMessage status in conversation list
      const ci = state.conversations.findIndex((c) => String(c.id) === key)
      if (ci !== -1) {
        const lm = state.conversations[ci].lastMessage
        if (lm && messageIds.map(String).includes(String(lm.id))) {
          state.conversations[ci].lastMessage = { ...lm, status }
        }
      }
    },
    deleteMessageLocal(state, { payload: { messageId, conversationId } }) {
      const key = String(conversationId)
      if (state.messagesById[key]) {
        state.messagesById[key] = state.messagesById[key].filter(
          (m) => String(m.id) !== String(messageId)
        )
      }
      const ci = state.conversations.findIndex((c) => String(c.id) === key)
      if (ci !== -1 && String(state.conversations[ci].lastMessage?.id) === String(messageId)) {
        const msgs = state.messagesById[key]
        state.conversations[ci].lastMessage = msgs?.length ? msgs[msgs.length - 1] : null
      }
    },
    markMessageDeletedForEveryone(state, { payload: { messageId, conversationId } }) {
      const key = String(conversationId)
      const msgs = state.messagesById[key]
      if (msgs) {
        const idx = msgs.findIndex((m) => String(m.id) === String(messageId))
        if (idx !== -1) {
          msgs[idx] = { ...msgs[idx], content: null, type: 'deleted', deletedForEveryone: true }
        }
      }
      const ci = state.conversations.findIndex((c) => String(c.id) === key)
      if (ci !== -1 && String(state.conversations[ci].lastMessage?.id) === String(messageId)) {
        state.conversations[ci].lastMessage = {
          ...state.conversations[ci].lastMessage,
          content: null,
          type: 'deleted',
        }
      }
    },
    updateMessageContent(state, { payload: { messageId, conversationId, content } }) {
      const key = String(conversationId)
      const msgs = state.messagesById[key]
      if (msgs) {
        const idx = msgs.findIndex((m) => String(m.id) === String(messageId))
        if (idx !== -1) msgs[idx] = { ...msgs[idx], content }
      }
    },
    removeConversation(state, { payload: conversationId }) {
      const key = String(conversationId)
      state.conversations = state.conversations.filter(c => String(c.id) !== key)
      delete state.messagesById[key]
      if (String(state.activeConversationId) === key) state.activeConversationId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.fulfilled, (state, { payload }) => {
        state.conversations = payload
        state.conversationsLoaded = true
      })
      .addCase(fetchMessages.pending, (state, { meta }) => {
        state.messagesLoading[meta.arg.conversationId] = true
      })
      .addCase(fetchMessages.fulfilled, (state, { payload }) => {
        state.messagesById[payload.conversationId] = payload.messages
        state.messagesLoading[payload.conversationId] = false
      })
      .addCase(fetchMessages.rejected, (state, { meta }) => {
        state.messagesLoading[meta.arg.conversationId] = false
      })
      .addCase(startDirectChat.fulfilled, (state, { payload }) => {
        if (!state.conversations.some(c => c.id === payload.id)) {
          state.conversations.unshift(payload)
        }
        state.activeConversationId = payload.id
      })
      .addCase(createGroupConversation.fulfilled, (state, { payload }) => {
        if (!state.conversations.some(c => c.id === payload.id)) {
          state.conversations.unshift(payload)
        }
        state.activeConversationId = payload.id
      })
  },
})

export const {
  openConversation, setReplyingTo, clearReply,
  addOptimisticMessage, confirmMessage, receiveMessage,
  markConversationRead, prependConversation, setConversationMuted,
  setConversationPinned, setConversationArchived, setConversationFavourite,
  setConversationUnreadCount, clearConversationMessages, removeConversation,
  updateMessageContent,
  updateMessageStatus,
  deleteMessageLocal,
  markMessageDeletedForEveryone,
} = chatSlice.actions

export default chatSlice.reducer
