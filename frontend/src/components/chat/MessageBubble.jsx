import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { CheckIcon, CheckDoubleIcon } from '../common/Icons'
import VoiceMessage from '../voice/VoiceMessage'
import MediaMessage from './MediaMessage'
import { formatTime } from '../../utils/format'
import { chatService } from '../../services/chatService'

function StatusTick({ status }) {
  if (status === 'read') return <CheckDoubleIcon className="text-wa-tick" />
  if (status === 'delivered') return <CheckDoubleIcon className="text-wa-text-secondary" />
  if (status === 'sent') return <CheckIcon className="text-wa-text-secondary" />
  return null
}

function HighlightedText({ text = '', query = '' }) {
  if (!query.trim()) return text
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase()
      ? <mark key={i} className="bg-yellow-400/80 text-black rounded-sm px-0.5">{part}</mark>
      : part
  )
}

function ReplyPreview({ content, senderName, type, mine }) {
  let preview = content || ''
  let icon = null
  if (type === 'image') { preview = 'Photo'; icon = '📷' }
  if (type === 'video') { preview = 'Video'; icon = '🎥' }
  if (type === 'voice') { preview = 'Voice message'; icon = '🎤' }

  return (
    <div
      className={`mb-1.5 rounded-md px-2 py-1.5 border-l-[3px] border-wa-green text-xs ${
        mine ? 'bg-wa-outgoing/60' : 'bg-black/10'
      }`}
    >
      <p className="text-wa-green font-medium truncate">{senderName}</p>
      <p className="text-wa-text-secondary truncate">
        {icon && <span className="mr-1">{icon}</span>}{preview}
      </p>
    </div>
  )
}

function BubbleMenu({ message, mine, onReply, onStarToggle, onForward, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div
      ref={ref}
      className={`absolute top-0 z-30 bg-wa-panel-header rounded-lg shadow-xl py-1 min-w-[150px] ${
        mine ? 'right-full mr-2' : 'left-full ml-2'
      }`}
    >
      <button
        onClick={() => { onReply?.(); onClose() }}
        className="w-full text-left px-4 py-2 text-wa-text hover:bg-wa-hover text-sm flex items-center gap-2"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" className="text-wa-text-secondary">
          <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
        </svg>
        Reply
      </button>
      <button
        onClick={() => { onForward?.(); onClose() }}
        className="w-full text-left px-4 py-2 text-wa-text hover:bg-wa-hover text-sm flex items-center gap-2"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" className="text-wa-text-secondary">
          <path d="M14 15v4l7-7-7-7v4.1c-5 0-8.5-1.6-11-5.1 1 5 4 10 11 11z" />
        </svg>
        Forward
      </button>
      <button
        onClick={() => { onStarToggle?.(); onClose() }}
        className="w-full text-left px-4 py-2 text-wa-text hover:bg-wa-hover text-sm flex items-center gap-2"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill={message.starred ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" className="text-yellow-400">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
        {message.starred ? 'Unstar' : 'Star'}
      </button>
    </div>
  )
}

export default function MessageBubble({ message, isGroup, searchQuery = '', onReply, onForward }) {
  const myId = useSelector((s) => s.auth.user?.id)
  const mine = String(message.senderId) === String(myId)
  const [showMenu, setShowMenu] = useState(false)
  const [starred, setStarred] = useState(message.starred || false)

  const handleStarToggle = async () => {
    try {
      if (starred) {
        await chatService.unstarMessage(message.id)
        setStarred(false)
      } else {
        await chatService.starMessage(message.id)
        setStarred(true)
      }
    } catch {}
  }

  return (
    <div
      className={`group flex px-[5%] mb-1 animate-message-in ${mine ? 'justify-end' : 'justify-start'}`}
    >
      {/* Quick reply button (shown on hover, left side for mine, right for theirs) */}
      {!mine && (
        <button
          onClick={() => onReply?.(message)}
          className="opacity-0 group-hover:opacity-100 transition-opacity self-center mr-1 p-1 text-wa-text-secondary hover:text-wa-text"
          title="Reply"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
          </svg>
        </button>
      )}

      <div className="relative max-w-[65%]">
        {/* Dropdown arrow shown on hover */}
        <button
          onClick={() => setShowMenu((v) => !v)}
          className={`absolute top-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 p-0.5 rounded-full bg-wa-panel-header/80 text-wa-text-secondary hover:text-wa-text ${
            mine ? '-left-5' : '-right-5'
          }`}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </button>

        {showMenu && (
          <BubbleMenu
            message={{ ...message, starred }}
            mine={mine}
            onReply={() => onReply?.(message)}
            onForward={() => onForward?.(message)}
            onStarToggle={handleStarToggle}
            onClose={() => setShowMenu(false)}
          />
        )}

        <div
          className={`relative rounded-lg px-2.5 py-1.5 shadow-sm ${
            mine ? 'bg-wa-outgoing' : 'bg-wa-incoming'
          }`}
        >
          {isGroup && !mine && message.senderName && (
            <div className="text-xs font-medium text-wa-green mb-0.5">{message.senderName}</div>
          )}

          {/* Forwarded indicator */}
          {message.isForwarded && (
            <div className="flex items-center gap-1 mb-1 text-[11px] text-wa-text-secondary italic">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                <path d="M14 15v4l7-7-7-7v4.1c-5 0-8.5-1.6-11-5.1 1 5 4 10 11 11z" />
              </svg>
              Forwarded
            </div>
          )}

          {/* Reply preview */}
          {message.replyToId && message.replyToSenderName && (
            <ReplyPreview
              content={message.replyToContent}
              senderName={message.replyToSenderName}
              type={message.replyToType}
              mine={mine}
            />
          )}

          {message.type === 'voice' ? (
            <VoiceMessage message={message} mine={mine} />
          ) : message.type === 'image' || message.type === 'video' ? (
            <MediaMessage message={message} />
          ) : (
            <span className="text-[14.2px] text-wa-text whitespace-pre-wrap break-words">
              <HighlightedText text={message.content || ''} query={searchQuery} />
            </span>
          )}

          <span className="float-right flex items-center gap-1 ml-2 mt-1 translate-y-0.5">
            {starred && (
              <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" className="text-yellow-400">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
              </svg>
            )}
            <span className="text-[11px] text-wa-text-secondary">{formatTime(message.createdAt)}</span>
            {mine && <StatusTick status={message.status} />}
          </span>

          {message.reactions?.length > 0 && (
            <div className="absolute -bottom-3 right-1 bg-wa-panel-header rounded-full px-1.5 py-0.5 text-xs shadow border border-wa-divider">
              {message.reactions.map((r, i) => <span key={i}>{r.emoji}</span>)}
            </div>
          )}
        </div>
      </div>

      {mine && (
        <button
          onClick={() => onReply?.(message)}
          className="opacity-0 group-hover:opacity-100 transition-opacity self-center ml-1 p-1 text-wa-text-secondary hover:text-wa-text"
          title="Reply"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
          </svg>
        </button>
      )}
    </div>
  )
}
