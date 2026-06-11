import { useState, useRef, useEffect } from 'react'
import { BackIcon, SendIcon } from '../common/Icons'
import { chatService } from '../../services/chatService'

const AI_NAME = 'AI Assistant'
const AI_AVATAR_COLOR = 'bg-gradient-to-br from-violet-500 to-indigo-600'

function AiAvatar({ size = 36 }) {
  return (
    <div
      className={`${AI_AVATAR_COLOR} rounded-full flex items-center justify-center shrink-0 text-white font-bold`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      AI
    </div>
  )
}

function Bubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex px-[5%] mb-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && <AiAvatar size={32} />}
      <div
        className={`max-w-[70%] rounded-lg px-3 py-2 shadow-sm text-[14px] whitespace-pre-wrap break-words ml-2 ${
          isUser ? 'bg-wa-outgoing text-wa-text' : 'bg-wa-incoming text-wa-text'
        }`}
      >
        {msg.content}
        {msg.loading && (
          <span className="inline-flex gap-0.5 ml-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 bg-wa-text-secondary/60 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  )
}

const SYSTEM_MSG = {
  role: 'system',
  content: 'You are a helpful AI assistant integrated into a WhatsApp-like chat app. Be concise, friendly, and helpful. Format responses clearly.',
}

export default function AiChatPanel({ onClose }) {
  const [messages, setMessages] = useState([
    { id: 'welcome', role: 'assistant', content: 'Hi! I\'m your AI assistant powered by Groq. Ask me anything — I\'m here to help! 🤖' },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')

    const userMsg = { id: Date.now(), role: 'user', content: text }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    const loadingId = Date.now() + 1
    setMessages((prev) => [...prev, { id: loadingId, role: 'assistant', content: '', loading: true }])

    // Build context: exclude welcome msg, only user/assistant roles for API
    const history = messages
      .filter((m) => m.role === 'user' || (m.role === 'assistant' && !m.loading))
      .map((m) => ({ role: m.role, content: m.content }))
    history.push({ role: 'user', content: text })

    try {
      const { reply } = await chatService.aiChat([SYSTEM_MSG, ...history])
      setMessages((prev) =>
        prev.map((m) => m.id === loadingId ? { ...m, content: reply, loading: false } : m)
      )
    } catch (err) {
      const errMsg = err?.response?.data?.detail || 'Sorry, I couldn\'t reach the AI. Make sure GROQ_API_KEY is set.'
      setMessages((prev) =>
        prev.map((m) => m.id === loadingId ? { ...m, content: errMsg, loading: false } : m)
      )
    }
    setLoading(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-wa-panel overflow-hidden">
      {/* Header */}
      <header className="h-[60px] px-4 flex items-center gap-3 bg-wa-panel-header shrink-0">
        <button onClick={onClose} className="text-wa-text-secondary hover:text-wa-text">
          <BackIcon width={24} height={24} />
        </button>
        <AiAvatar size={40} />
        <div className="flex-1 min-w-0">
          <p className="text-wa-text font-medium">{AI_NAME}</p>
          <p className="text-wa-text-secondary text-xs">Powered by Groq · Llama 3.1</p>
        </div>
        <button
          onClick={() => setMessages([{ id: 'welcome', role: 'assistant', content: 'Chat cleared! Start a new conversation.' }])}
          className="text-wa-text-secondary hover:text-wa-text text-xs px-2 py-1 rounded border border-wa-divider"
          title="Clear chat"
        >
          Clear
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3 wa-chat-bg">
        {messages.map((m) => <Bubble key={m.id} msg={m} />)}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-2 flex items-end gap-3 bg-wa-panel-header">
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask AI anything…"
          disabled={loading}
          className="flex-1 resize-none bg-wa-panel-input text-wa-text placeholder-wa-text-secondary text-[15px] rounded-lg px-4 py-2 outline-none max-h-32 disabled:opacity-60"
        />
        <button
          onClick={send}
          disabled={!input.trim() || loading}
          className="p-2 text-wa-text-secondary hover:text-wa-green disabled:opacity-40 transition-colors shrink-0"
        >
          <SendIcon width={24} height={24} />
        </button>
      </div>
    </div>
  )
}
