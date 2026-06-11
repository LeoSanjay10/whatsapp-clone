import client from '../api/client'

export const chatService = {
  // Conversations
  listConversations: () => client.get('/conversations').then((r) => r.data),
  createDirect: (userId) => client.post('/conversations/direct', { userId }).then((r) => r.data),
  getMessages: (id, before, limit = 30) =>
    client.get(`/conversations/${id}/messages`, { params: { before, limit } }).then((r) => r.data),
  sendMessage: (id, body) => client.post(`/conversations/${id}/messages`, body).then((r) => r.data),
  markRead: (id) => client.post(`/conversations/${id}/read`),
  toggleMute: (id) => client.post(`/conversations/${id}/mute`).then((r) => r.data),
  pinConversation: (id) => client.post(`/conversations/${id}/pin`).then((r) => r.data),
  archiveConversation: (id) => client.post(`/conversations/${id}/archive`).then((r) => r.data),
  toggleFavourite: (id) => client.post(`/conversations/${id}/favourite`).then((r) => r.data),
  markConversationUnread: (id) => client.post(`/conversations/${id}/mark-unread`).then((r) => r.data),
  clearChat: (id) => client.delete(`/conversations/${id}/messages`).then((r) => r.data),
  deleteChat: (id) => client.delete(`/conversations/${id}`).then((r) => r.data),

  // Messages
  react: (messageId, emoji) => client.post(`/messages/${messageId}/reactions`, { emoji }).then((r) => r.data),
  editMessage: (messageId, content) => client.patch(`/messages/${messageId}`, { content }).then((r) => r.data),
  deleteMessage: (messageId, scope = 'me') => client.delete(`/messages/${messageId}`, { params: { scope } }),
  starMessage: (messageId) => client.post(`/messages/${messageId}/star`).then((r) => r.data),
  unstarMessage: (messageId) => client.delete(`/messages/${messageId}/star`).then((r) => r.data),
  getConversationMedia: (id) => client.get(`/conversations/${id}/media`).then((r) => r.data),
  getStarredMessages: (id) => client.get(`/conversations/${id}/starred`).then((r) => r.data),

  // Calls
  listCalls: () => client.get('/calls').then((r) => r.data),
  createCall: (body) => client.post('/calls', body).then((r) => r.data),
  updateCall: (id, body) => client.patch(`/calls/${id}`, body).then((r) => r.data),

  // AI
  aiChat: (messages) => client.post('/ai/chat', { messages }).then((r) => r.data),

  // Users
  searchUsers: (q) => client.get('/users/search', { params: { q } }).then((r) => r.data),
  listBlockedUsers: () => client.get('/users/blocked').then((r) => r.data),
  blockUser: (userId) => client.post(`/users/${userId}/block`).then((r) => r.data),
  unblockUser: (userId) => client.delete(`/users/${userId}/block`).then((r) => r.data),

  // Profile
  updateProfile: (body) => client.patch('/auth/me', body).then((r) => r.data),
  removeAvatar: () => client.patch('/auth/me', { remove_picture: true }).then((r) => r.data),

  // Groups
  createGroup: (body) => client.post('/groups', body).then((r) => r.data),

  // Statuses
  listStatuses: () => client.get('/statuses').then((r) => r.data),
  createStatus: (body) => client.post('/statuses', body).then((r) => r.data),
  deleteStatus: (id) => client.delete(`/statuses/${id}`),
  viewStatus: (id) => client.post(`/statuses/${id}/view`),

  // Uploads
  uploadVoice: (blob) => {
    const form = new FormData()
    const ext = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'mp4' : 'webm'
    form.append('file', blob, `voice.${ext}`)
    return client.post('/uploads/voice', form).then((r) => r.data)
  },
  uploadMedia: (file) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return client.post('/uploads/media', form).then((r) => r.data)
  },
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return client.post('/uploads/avatar', form).then((r) => r.data)
  },
  uploadDocument: (file) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return client.post('/uploads/document', form).then((r) => r.data)
  },
  uploadAudioFile: (file) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return client.post('/uploads/voice', form).then((r) => r.data)
  },
  voteOnPoll: (messageId, optionIndex) =>
    client.post(`/messages/${messageId}/poll/vote`, { optionIndex }).then((r) => r.data),
}
