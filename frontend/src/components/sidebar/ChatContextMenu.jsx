import { useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { chatService } from '../../services/chatService'
import {
  setConversationPinned,
  setConversationArchived,
  setConversationFavourite,
  setConversationUnreadCount,
  clearConversationMessages,
  removeConversation,
  setConversationMuted,
} from '../../store/slices/chatSlice'

const MenuItem = ({ icon, label, danger, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-3 w-full px-4 py-2.5 text-sm text-left hover:bg-wa-hover transition-colors ${
      danger ? 'text-red-400' : 'text-wa-text'
    }`}
  >
    <span className="w-4 h-4 flex-shrink-0 text-wa-text-secondary">{icon}</span>
    {label}
  </button>
)

export default function ChatContextMenu({ conversation, position, onClose }) {
  const dispatch = useDispatch()
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Clamp menu so it stays within viewport
  const menuStyle = {
    position: 'fixed',
    top: Math.min(position.y, window.innerHeight - 340),
    left: Math.min(position.x, window.innerWidth - 220),
    zIndex: 9999,
  }

  const run = async (fn) => {
    try {
      await fn()
    } catch (e) {
      console.error('Context menu action failed:', e?.response?.data || e)
      alert(e?.response?.data?.detail || 'Action failed. Please try again.')
    }
    onClose()
  }

  const { id, pinned, archived, isFavourite, muted } = conversation

  return (
    <div
      ref={ref}
      style={menuStyle}
      className="w-52 bg-wa-panel-header rounded-lg shadow-2xl py-1 border border-white/5 overflow-hidden"
    >
      <MenuItem
        icon={<ArchiveIcon />}
        label={archived ? 'Unarchive chat' : 'Archive chat'}
        onClick={() => run(async () => {
          const res = await chatService.archiveConversation(id)
          dispatch(setConversationArchived({ conversationId: id, archived: res.archived }))
        })}
      />
      <MenuItem
        icon={<BellIcon muted={muted} />}
        label={muted ? 'Unmute notifications' : 'Mute notifications'}
        onClick={() => run(async () => {
          const res = await chatService.toggleMute(id)
          dispatch(setConversationMuted({ conversationId: id, muted: res.muted }))
        })}
      />
      <MenuItem
        icon={<PinIcon pinned={pinned} />}
        label={pinned ? 'Unpin chat' : 'Pin chat'}
        onClick={() => run(async () => {
          const res = await chatService.pinConversation(id)
          dispatch(setConversationPinned({ conversationId: id, pinned: res.pinned }))
        })}
      />
      <MenuItem
        icon={<UnreadIcon />}
        label="Mark as unread"
        onClick={() => run(async () => {
          await chatService.markConversationUnread(id)
          dispatch(setConversationUnreadCount({ conversationId: id, unreadCount: 1 }))
        })}
      />
      <MenuItem
        icon={<StarIcon active={isFavourite} />}
        label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
        onClick={() => run(async () => {
          const res = await chatService.toggleFavourite(id)
          dispatch(setConversationFavourite({ conversationId: id, isFavourite: res.isFavourite }))
        })}
      />
      <div className="my-1 border-t border-white/5" />
      <MenuItem
        icon={<TrashIcon />}
        label="Clear chat"
        danger
        onClick={() => run(async () => {
          await chatService.clearChat(id)
          dispatch(clearConversationMessages(id))
        })}
      />
      <MenuItem
        icon={<DeleteIcon />}
        label="Delete chat"
        danger
        onClick={() => run(async () => {
          await chatService.deleteChat(id)
          dispatch(removeConversation(id))
        })}
      />
    </div>
  )
}

function ArchiveIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  )
}

function BellIcon({ muted }) {
  return muted ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <path d="M13.73 21a2 2 0 01-3.46 0" />
      <path d="M18.63 13A17.888 17.888 0 0118 8" />
      <path d="M6.26 6.26A5.86 5.86 0 006 8c0 7-3 9-3 9h14" />
      <path d="M18 8a6 6 0 00-9.33-5" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  )
}

function PinIcon({ pinned }) {
  return (
    <svg viewBox="0 0 24 24" fill={pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <line x1="12" y1="17" x2="12" y2="22" />
      <path d="M5 17h14v-1.76a2 2 0 00-1.11-1.79l-1.78-.9A2 2 0 0115 10.76V6h1a2 2 0 000-4H8a2 2 0 000 4h1v4.76a2 2 0 01-1.11 1.79l-1.78.9A2 2 0 005 15.24V17z" />
    </svg>
  )
}

function UnreadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      <circle cx="9" cy="10" r="1" fill="currentColor" />
      <circle cx="12" cy="10" r="1" fill="currentColor" />
      <circle cx="15" cy="10" r="1" fill="currentColor" />
    </svg>
  )
}

function StarIcon({ active }) {
  return (
    <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  )
}
