// [SCAFFOLD] Placeholder data so the UI renders before phase 2/3 wiring.
// Replace with React Query calls to chatService.
export const MOCK_CONVERSATIONS = [
  { id: '1', type: 'direct', title: 'Trinity', avatar: null, online: true,
    lastMessage: { content: 'See you at the rendezvous', type: 'text', status: 'read', createdAt: '2026-01-10T10:30:00Z' },
    unreadCount: 0, pinned: true,
    messages: [
      { id: 'm1', senderId: '1', content: 'Hey, are you there?', type: 'text', status: 'read', createdAt: '2026-01-10T10:28:00Z' },
      { id: 'm2', senderId: 'me', content: 'Yeah, what is it?', type: 'text', status: 'read', createdAt: '2026-01-10T10:29:00Z' },
      { id: 'm3', senderId: '1', content: 'See you at the rendezvous', type: 'text', status: 'read', createdAt: '2026-01-10T10:30:00Z', reactions: [{ emoji: '👍', userId: 'me' }] },
    ] },
  { id: '2', type: 'group', title: 'Project Nebuchadnezzar', avatar: null, online: false,
    lastMessage: { content: 'Morpheus: We move at dawn', type: 'text', status: 'delivered', createdAt: '2026-01-10T09:10:00Z' },
    unreadCount: 3, pinned: false,
    members: [{ userId: '1', role: 'admin' }, { userId: '2', role: 'member' }],
    messages: [
      { id: 'g1', senderId: '2', senderName: 'Morpheus', content: 'We move at dawn', type: 'text', status: 'delivered', createdAt: '2026-01-10T09:10:00Z' },
    ] },
  { id: '3', type: 'direct', title: 'Switch', avatar: null, online: false, lastSeen: '2026-01-09T22:00:00Z',
    lastMessage: { content: '🎤 Voice message (0:12)', type: 'voice', status: 'sent', createdAt: '2026-01-09T21:55:00Z' },
    unreadCount: 0, pinned: false, messages: [] },
]
