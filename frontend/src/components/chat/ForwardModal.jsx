import { useState, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { chatService } from '../../services/chatService'
import Avatar from '../common/Avatar'

export default function ForwardModal({ message, onClose }) {
  const conversations = useSelector((s) => s.chat.conversations)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, query])

  const toggle = (id) => {
    setSelected((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const handleForward = async () => {
    if (!selected.size || sending) return
    setSending(true)
    const body = { content: message.content, type: message.type || 'text', isForwarded: true }
    await Promise.all([...selected].map((convId) => chatService.sendMessage(convId, body).catch(() => {})))
    setDone(true)
    setTimeout(onClose, 800)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-wa-panel rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden flex flex-col"
        style={{ maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 shrink-0">
          <h2 className="text-wa-text text-[17px] font-semibold mb-3">Forward to</h2>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats…"
            className="w-full bg-wa-panel-input text-wa-text placeholder-wa-text-secondary text-sm rounded-lg px-3 py-2 outline-none"
          />
        </div>

        {/* Message preview */}
        <div className="px-5 py-2 shrink-0 border-t border-wa-divider">
          <p className="text-wa-text-secondary text-xs mb-1">Message</p>
          <p className="text-wa-text text-sm truncate">
            {message.type === 'image' ? '📷 Photo'
              : message.type === 'video' ? '🎥 Video'
              : message.type === 'voice' ? '🎤 Voice message'
              : message.content}
          </p>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {filtered.map((conv) => (
            <button
              key={conv.id}
              onClick={() => toggle(conv.id)}
              className="w-full flex items-center gap-3 px-5 py-3 hover:bg-wa-hover transition-colors"
            >
              <Avatar name={conv.title} src={conv.avatar} size={44} />
              <span className="flex-1 text-left text-wa-text text-[15px] truncate">{conv.title}</span>
              <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                selected.has(conv.id) ? 'border-wa-green bg-wa-green' : 'border-wa-text-secondary/40'
              }`}>
                {selected.has(conv.id) && (
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="white">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                  </svg>
                )}
              </span>
            </button>
          ))}

          {filtered.length === 0 && (
            <p className="text-wa-text-secondary text-sm text-center py-8">No chats found</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 shrink-0 border-t border-wa-divider flex items-center justify-between">
          <span className="text-wa-text-secondary text-sm">
            {selected.size > 0 ? `${selected.size} selected` : 'Select chats'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-full text-wa-text-secondary hover:text-wa-text text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleForward}
              disabled={!selected.size || sending}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                selected.size && !sending
                  ? 'bg-wa-green text-white hover:bg-wa-green/90'
                  : 'bg-wa-green/30 text-white/50 cursor-not-allowed'
              }`}
            >
              {done ? 'Sent!' : sending ? 'Sending…' : 'Forward'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
