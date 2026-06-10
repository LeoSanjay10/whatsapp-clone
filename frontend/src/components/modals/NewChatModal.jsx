import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import Avatar from '../common/Avatar'
import { chatService } from '../../services/chatService'
import { startDirectChat } from '../../store/slices/chatSlice'

export default function NewChatModal({ onClose }) {
  const dispatch = useDispatch()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  useEffect(() => {
    const q = query.trim()
    if (!q) { setResults([]); return }

    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const users = await chatService.searchUsers(q)
        setResults(users)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const handleSelect = async (user) => {
    await dispatch(startDirectChat({ userId: user.id }))
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-wa-panel rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-wa-panel-header flex items-center gap-3">
          <button onClick={onClose} className="text-wa-text-secondary hover:text-wa-text p-1">
            ✕
          </button>
          <h2 className="text-wa-text font-medium">New chat</h2>
        </div>

        <div className="px-4 py-2 bg-wa-panel">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full px-4 py-2 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary text-[15px] outline-none focus:ring-2 focus:ring-wa-green"
          />
        </div>

        <div className="max-h-72 overflow-y-auto">
          {loading && (
            <p className="text-center py-4 text-sm text-wa-text-secondary">Searching…</p>
          )}
          {!loading && query.trim() && results.length === 0 && (
            <p className="text-center py-4 text-sm text-wa-text-secondary">No users found</p>
          )}
          {results.map((user) => (
            <button
              key={user.id}
              onClick={() => handleSelect(user)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-wa-hover transition-colors"
            >
              <Avatar name={user.username} src={user.profilePicture} size={40} online={user.onlineStatus} />
              <div className="flex-1 text-left min-w-0">
                <p className="text-wa-text text-[15px] truncate">{user.username}</p>
                <p className="text-wa-text-secondary text-sm truncate">{user.email}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
