import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import Avatar from '../common/Avatar'
import { BackIcon, CheckIcon } from '../common/Icons'
import { chatService } from '../../services/chatService'
import { createGroupConversation } from '../../store/slices/chatSlice'

export default function NewGroupModal({ onClose }) {
  const dispatch = useDispatch()
  const [step, setStep] = useState(1) // 1 = pick members, 2 = group info
  const [selected, setSelected] = useState([])
  const [searchQ, setSearchQ] = useState('')
  const [results, setResults] = useState([])
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!searchQ.trim()) { setResults([]); return }
      chatService.searchUsers(searchQ).then(setResults).catch(() => {})
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQ])

  const toggle = (user) => {
    setSelected((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    )
  }

  const handleCreate = async () => {
    if (!name.trim() || creating) return
    setCreating(true)
    try {
      await dispatch(createGroupConversation({
        name: name.trim(),
        memberIds: selected.map((u) => u.id),
      })).unwrap()
      onClose()
    } catch {
      setCreating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-wa-panel-header w-[420px] max-w-[94vw] rounded-lg flex flex-col overflow-hidden shadow-2xl"
        style={{ maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="h-[60px] px-4 flex items-center gap-4 flex-shrink-0 bg-wa-panel-header">
          <button
            onClick={step === 1 ? onClose : () => setStep(1)}
            className="p-1 text-wa-text-secondary hover:text-wa-text"
          >
            <BackIcon width={22} height={22} />
          </button>
          <span className="text-wa-text font-medium">
            {step === 1 ? 'Add participants' : 'New group'}
          </span>
        </header>

        {step === 1 ? (
          <>
            {/* Selected chips */}
            {selected.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-3 py-2 bg-wa-panel border-b border-wa-divider flex-shrink-0">
                {selected.map((u) => (
                  <span
                    key={u.id}
                    className="flex items-center gap-1 bg-wa-green/20 text-wa-green text-xs px-2.5 py-1 rounded-full"
                  >
                    {u.username}
                    <button
                      onClick={() => toggle(u)}
                      className="ml-0.5 opacity-70 hover:opacity-100 leading-none"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Search input */}
            <div className="px-3 py-2 border-b border-wa-divider flex-shrink-0">
              <input
                autoFocus
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search people…"
                className="w-full bg-wa-panel text-wa-text text-sm rounded px-3 py-2 outline-none placeholder:text-wa-text-secondary"
              />
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto">
              {results.map((u) => {
                const sel = selected.some((s) => s.id === u.id)
                return (
                  <div
                    key={u.id}
                    onClick={() => toggle(u)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-wa-hover cursor-pointer"
                  >
                    <Avatar name={u.username} src={u.profilePicture} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="text-wa-text text-sm truncate">{u.username}</p>
                      {u.about && <p className="text-wa-text-secondary text-xs truncate">{u.about}</p>}
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        sel ? 'bg-wa-green border-wa-green' : 'border-wa-text-secondary'
                      }`}
                    >
                      {sel && <CheckIcon className="text-white" width={12} height={10} />}
                    </div>
                  </div>
                )
              })}
              {!results.length && searchQ.trim() && (
                <p className="px-4 py-4 text-wa-text-secondary text-sm text-center">No people found</p>
              )}
              {!searchQ.trim() && (
                <p className="px-4 py-4 text-wa-text-secondary text-xs text-center">Type a name to search</p>
              )}
            </div>

            {/* Next button */}
            {selected.length > 0 && (
              <div className="p-4 flex justify-end flex-shrink-0 border-t border-wa-divider">
                <button
                  onClick={() => setStep(2)}
                  className="w-12 h-12 rounded-full bg-wa-green flex items-center justify-center text-white shadow-lg text-xl font-bold hover:bg-opacity-90 transition-opacity"
                  title="Next"
                >
                  →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
            {/* Group name input */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-wa-panel flex items-center justify-center text-wa-text-secondary text-3xl flex-shrink-0 select-none">
                👥
              </div>
              <div className="flex-1">
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleCreate() }}
                  placeholder="Group name"
                  maxLength={25}
                  className="w-full bg-transparent border-b border-wa-green text-wa-text text-lg outline-none pb-1 placeholder:text-wa-text-secondary"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-wa-text-secondary">Provide a group name</span>
                  <span className="text-xs text-wa-text-secondary">{name.length}/25</span>
                </div>
              </div>
            </div>

            {/* Members preview */}
            <div>
              <p className="text-xs text-wa-text-secondary mb-2">
                {selected.length} participant{selected.length !== 1 ? 's' : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {selected.map((u) => (
                  <div key={u.id} className="flex items-center gap-1 bg-wa-panel rounded-full px-2 py-1">
                    <Avatar name={u.username} src={u.profilePicture} size={20} />
                    <span className="text-wa-text text-xs">{u.username}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Create button */}
            <div className="flex justify-end mt-auto pt-2">
              <button
                onClick={handleCreate}
                disabled={!name.trim() || creating}
                className="w-12 h-12 rounded-full bg-wa-green flex items-center justify-center text-white shadow-lg disabled:opacity-40 hover:bg-opacity-90 transition-all"
                title="Create group"
              >
                {creating ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckIcon className="text-white" width={18} height={16} />
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
