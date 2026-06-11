import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { CheckIcon, CheckDoubleIcon } from '../common/Icons'
import VoiceMessage from '../voice/VoiceMessage'
import MediaMessage from './MediaMessage'
import { formatTime, formatFileSize } from '../../utils/format'
import { chatService } from '../../services/chatService'
import { updateMessageContent, deleteMessageLocal, markMessageDeletedForEveryone } from '../../store/slices/chatSlice'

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

function BubbleMenu({ message, mine, onReply, onStarToggle, onForward, onDelete, onClose }) {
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
      <div className="my-0.5 border-t border-wa-divider" />
      <button
        onClick={() => { onDelete?.(); onClose() }}
        className="w-full text-left px-4 py-2 text-red-400 hover:bg-wa-hover text-sm flex items-center gap-2"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
        </svg>
        Delete
      </button>
    </div>
  )
}

function DeleteConfirmSheet({ mine, onDeleteForMe, onDeleteForEveryone, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onCancel}>
      <div
        className="w-full max-w-md rounded-t-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: '#1f2c33' }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-wa-text-secondary text-xs text-center pt-4 pb-2 px-4">
          Delete message?
        </p>
        <div className="divide-y divide-wa-divider border-t border-wa-divider">
          {mine && (
            <button
              onClick={onDeleteForEveryone}
              className="w-full py-4 text-wa-text text-[15px] hover:bg-wa-hover transition-colors"
            >
              Delete for everyone
            </button>
          )}
          <button
            onClick={onDeleteForMe}
            className="w-full py-4 text-wa-text text-[15px] hover:bg-wa-hover transition-colors"
          >
            Delete for me
          </button>
          <button
            onClick={onCancel}
            className="w-full py-4 text-wa-green text-[15px] font-medium hover:bg-wa-hover transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function DocumentMessage({ message }) {
  let data = {}
  try { data = JSON.parse(message.content || '{}') } catch {}
  const { url, fileName = 'Document', fileSize } = data
  const ext = fileName.split('.').pop().toUpperCase()
  const extColors = { PDF: '#E84E40', DOC: '#2B579A', DOCX: '#2B579A', XLS: '#217346', XLSX: '#217346', PPT: '#D04525', PPTX: '#D04525' }
  const color = extColors[ext] || '#607D8B'

  return (
    <a
      href={url ? (url.startsWith('/api') ? `http://localhost:8000${url}` : url) : '#'}
      target="_blank"
      rel="noreferrer"
      download={fileName}
      className="flex items-center gap-3 min-w-[200px] max-w-[280px] no-underline group/doc"
    >
      <div
        className="w-10 h-12 rounded flex items-center justify-center text-white text-[10px] font-bold shrink-0"
        style={{ backgroundColor: color }}
      >
        {ext}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-wa-text text-[13px] font-medium truncate group-hover/doc:text-wa-green transition-colors">{fileName}</p>
        {fileSize && <p className="text-wa-text-secondary text-[11px] mt-0.5">{formatFileSize(fileSize)}</p>}
      </div>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="text-wa-text-secondary shrink-0">
        <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" />
      </svg>
    </a>
  )
}

function AudioFileMessage({ message, mine }) {
  let data = {}
  try { data = JSON.parse(message.content || '{}') } catch {}
  const { url, fileName = 'Audio' } = data
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  const srcUrl = url ? (url.startsWith('/api') ? `http://localhost:8000${url}` : url) : ''

  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    playing ? a.pause() : a.play()
    setPlaying(!playing)
  }

  return (
    <div className="flex items-center gap-2 min-w-[220px]">
      <audio
        ref={audioRef}
        src={srcUrl}
        onTimeUpdate={(e) => setProgress(e.target.currentTime / (e.target.duration || 1))}
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
        onEnded={() => { setPlaying(false); setProgress(0) }}
      />
      <button
        onClick={toggle}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${mine ? 'bg-white/20' : 'bg-wa-green/20'}`}
      >
        {playing
          ? <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="text-wa-text"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
          : <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="text-wa-text"><path d="M8 5v14l11-7z"/></svg>
        }
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-wa-text text-[12px] truncate mb-1">{fileName}</p>
        <div className="h-1 bg-white/20 rounded-full">
          <div className="h-full bg-wa-green rounded-full" style={{ width: `${progress * 100}%` }} />
        </div>
        {duration > 0 && (
          <p className="text-wa-text-secondary text-[10px] mt-0.5">
            {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, '0')}
          </p>
        )}
      </div>
    </div>
  )
}

function PollMessage({ message, mine }) {
  const dispatch = useDispatch()
  const myId = useSelector((s) => s.auth.user?.id)
  const [showVotes, setShowVotes] = useState(false)

  let poll = { question: '', options: [], votes: {}, allowMultiple: false }
  try { poll = JSON.parse(message.content || '{}') } catch {}

  const { question, options = [], votes = {}, allowMultiple } = poll
  const uid = String(myId)

  // Votes stored as arrays per user
  const myVotes = (() => {
    const v = votes[uid]
    if (v === undefined) return []
    return Array.isArray(v) ? v : [v]
  })()

  const hasVoted = myVotes.length > 0
  const totalVoters = Object.keys(votes).length

  const getCount = (i) =>
    Object.values(votes).reduce((acc, v) => {
      const arr = Array.isArray(v) ? v : [v]
      return acc + (arr.includes(i) ? 1 : 0)
    }, 0)

  const getPct = (i) => {
    if (totalVoters === 0) return 0
    return Math.round((getCount(i) / totalVoters) * 100)
  }

  const vote = async (i) => {
    try {
      const res = await chatService.voteOnPoll(message.id, i)
      dispatch(updateMessageContent({
        messageId: message.id,
        conversationId: message.conversationId,
        content: res.content,
      }))
    } catch (e) { console.error(e) }
  }

  const bg = mine ? 'bg-wa-outgoing' : 'bg-wa-incoming'

  return (
    <div className="min-w-[260px] max-w-[340px]">
      {/* Question */}
      <p className="text-wa-text text-[15px] font-semibold leading-snug mb-0.5">{question}</p>
      <p className="text-wa-text-secondary text-[12px] mb-3">
        {allowMultiple ? 'Select one or more' : 'Select one'}
      </p>

      {/* Options */}
      <div className="space-y-2.5">
        {options.map((opt, i) => {
          const voted = myVotes.includes(i)
          const pct = getPct(i)
          const count = getCount(i)

          return (
            <button
              key={i}
              onClick={() => vote(i)}
              className="w-full text-left"
            >
              <div className="flex items-center gap-3 mb-1">
                {/* Radio / checkbox */}
                <span
                  className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors"
                  style={{
                    borderColor: voted ? 'rgb(var(--c-wa-green))' : 'rgba(134,150,160,0.6)',
                    backgroundColor: voted ? 'rgb(var(--c-wa-green))' : 'transparent',
                  }}
                >
                  {voted && (
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" className="text-white">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                  )}
                </span>

                {/* Option text */}
                <span className={`flex-1 text-[14px] ${voted ? 'text-wa-text font-medium' : 'text-wa-text'}`}>
                  {opt}
                </span>

                {/* Vote count — shown after voting */}
                {hasVoted && (
                  <span className="text-wa-text-secondary text-[13px] shrink-0">{count}</span>
                )}
              </div>

              {/* Progress bar — shown after voting */}
              {hasVoted && (
                <div
                  className="ml-8 h-1 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: voted ? 'rgb(var(--c-wa-green))' : 'rgba(134,150,160,0.5)',
                    }}
                  />
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Footer */}
      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between">
        <span className="text-wa-text-secondary text-[12px]">
          {totalVoters} vote{totalVoters !== 1 ? 's' : ''}
        </span>
        {hasVoted && (
          <button
            onClick={() => setShowVotes((v) => !v)}
            className="text-wa-green text-[13px] font-medium hover:opacity-80 transition-opacity"
          >
            {showVotes ? 'Hide votes' : 'View votes'}
          </button>
        )}
      </div>

      {/* Voter breakdown */}
      {showVotes && (
        <div className="mt-2 space-y-1.5">
          {options.map((opt, i) => {
            const voters = Object.entries(votes)
              .filter(([, v]) => (Array.isArray(v) ? v.includes(i) : v === i))
              .map(([id]) => id)
            if (!voters.length) return null
            return (
              <div key={i} className="text-[12px]">
                <span className="text-wa-text-secondary">{opt}: </span>
                <span className="text-wa-text">{voters.length} vote{voters.length !== 1 ? 's' : ''}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function MessageBubble({ message, isGroup, searchQuery = '', onReply, onForward }) {
  const dispatch = useDispatch()
  const myId = useSelector((s) => s.auth.user?.id)
  const mine = String(message.senderId) === String(myId)
  const [showMenu, setShowMenu] = useState(false)
  const [showDeleteSheet, setShowDeleteSheet] = useState(false)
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

  const handleDeleteForMe = async () => {
    setShowDeleteSheet(false)
    try {
      await chatService.deleteMessage(message.id, 'me')
      dispatch(deleteMessageLocal({ messageId: message.id, conversationId: message.conversationId }))
    } catch (e) { console.error(e) }
  }

  const handleDeleteForEveryone = async () => {
    setShowDeleteSheet(false)
    try {
      await chatService.deleteMessage(message.id, 'everyone')
      dispatch(markMessageDeletedForEveryone({ messageId: message.id, conversationId: message.conversationId }))
    } catch (e) { console.error(e) }
  }

  // Render deleted-for-everyone tombstone
  if (message.deletedForEveryone || message.type === 'deleted') {
    return (
      <div className={`flex px-[5%] mb-1 ${mine ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] italic text-wa-text-secondary ${
            mine ? 'bg-wa-outgoing' : 'bg-wa-incoming'
          }`}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" className="shrink-0 opacity-60">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
          This message was deleted
          <span className="not-italic ml-1 text-[11px]">{formatTime(message.createdAt)}</span>
        </div>
      </div>
    )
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
            onDelete={() => setShowDeleteSheet(true)}
            onClose={() => setShowMenu(false)}
          />
        )}

        {showDeleteSheet && (
          <DeleteConfirmSheet
            mine={mine}
            onDeleteForMe={handleDeleteForMe}
            onDeleteForEveryone={handleDeleteForEveryone}
            onCancel={() => setShowDeleteSheet(false)}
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
          ) : message.type === 'document' ? (
            <DocumentMessage message={message} />
          ) : message.type === 'audio_file' ? (
            <AudioFileMessage message={message} mine={mine} />
          ) : message.type === 'poll' ? (
            <PollMessage message={message} mine={mine} />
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
