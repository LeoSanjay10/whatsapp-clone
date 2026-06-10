import { useSelector } from 'react-redux'
import { CheckIcon, CheckDoubleIcon } from '../common/Icons'
import VoiceMessage from '../voice/VoiceMessage'
import MediaMessage from './MediaMessage'
import { formatTime } from '../../utils/format'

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

export default function MessageBubble({ message, isGroup, searchQuery = '' }) {
  const myId = useSelector((s) => s.auth.user?.id)
  const mine = String(message.senderId) === String(myId)

  return (
    <div className={`flex px-[5%] mb-1 animate-message-in ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`relative max-w-[65%] rounded-lg px-2.5 py-1.5 shadow-sm ${
          mine ? 'bg-wa-outgoing' : 'bg-wa-incoming'
        }`}
      >
        {isGroup && !mine && message.senderName && (
          <div className="text-xs font-medium text-wa-green mb-0.5">{message.senderName}</div>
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
  )
}
