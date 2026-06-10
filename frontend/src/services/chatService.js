import client from '../api/client'

export const chatService = {
  listConversations: () => client.get('/conversations').then((r) => r.data),
  createDirect: (userId) => client.post('/conversations/direct', { userId }).then((r) => r.data),
  getMessages: (id, before, limit = 30) =>
    client.get(`/conversations/${id}/messages`, { params: { before, limit } }).then((r) => r.data),
  sendMessage: (id, body) => client.post(`/conversations/${id}/messages`, body).then((r) => r.data),
  markRead: (id) => client.post(`/conversations/${id}/read`),
  react: (messageId, emoji) => client.post(`/messages/${messageId}/reactions`, { emoji }).then((r) => r.data),
  editMessage: (messageId, content) => client.patch(`/messages/${messageId}`, { content }).then((r) => r.data),
  deleteMessage: (messageId, scope = 'me') => client.delete(`/messages/${messageId}`, { params: { scope } }),
  searchUsers: (q) => client.get('/users/search', { params: { q } }).then((r) => r.data),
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
  updateProfile: (body) => client.patch('/auth/me', body).then((r) => r.data),
  createGroup: (body) => client.post('/groups', body).then((r) => r.data),
}
