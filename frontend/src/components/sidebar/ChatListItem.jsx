import { useState, useCallback } from 'react'
import { useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import { CheckIcon, CheckDoubleIcon, PinIcon, BellOffIcon } from '../common/Icons'
import { formatTime } from '../../utils/format'
import ChatContextMenu from './ChatContextMenu'

function StatusTick({ status }) {
  if (status === 'read') return <CheckDoubleIcon className="text-wa-tick shrink-0" />
  if (status === 'delivered') return <CheckDoubleIcon className="text-wa-text-secondary shrink-0" />
  if (status === 'sent') return <CheckIcon className="text-wa-text-secondary shrink-0" />
  return null
}

function lastMsgPreview(msg) {
  if (!msg) return ''
  if (msg.type === 'deleted' || msg.deletedForEveryone) return '🚫 This message was deleted'
  switch (msg.type) {
    case 'image': return '📷 Photo'
    case 'video': return '🎥 Video'
    case 'voice': return '🎤 Voice message'
    case 'sticker': return '🎭 Sticker'
    case 'document': { try { return '📄 ' + JSON.parse(msg.content).fileName } catch { return '📄 Document' } }
    case 'audio_file': { try { return '🎵 ' + JSON.parse(msg.content).fileName } catch { return '🎵 Audio' } }
    case 'poll': { try { return '📊 ' + JSON.parse(msg.content).question } catch { return '📊 Poll' } }
    default: return msg.content || ''
  }
}

export default function ChatListItem({ conversation, active, onSelect }) {
  const { title, avatar, online, lastMessage, unreadCount, pinned, muted, type, otherUser } = conversation
  const myId = useSelector((s) => s.auth.user?.id)
  const isMine = lastMessage && String(lastMessage.senderId) === String(myId)

  const [contextMenu, setContextMenu] = useState(null)

  const handleContextMenu = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const allStatuses = useSelector((s) => s.status.statuses)
  const statusRing = (() => {
    if (!otherUser?.id) return null
    const userStatuses = allStatuses.filter((s) => String(s.userId) === String(otherUser.id))
    if (!userStatuses.length) return null
    return userStatuses.some((s) => !s.viewedByMe) ? 'unseen' : 'seen'
  })()

  const preview = lastMsgPreview(lastMessage)

  return (
    <>
    <button
      onClick={() => onSelect(conversation.id)}
      onContextMenu={handleContextMenu}
      className={`w-full flex items-center gap-0 px-0 text-left transition-colors ${
        active ? 'bg-wa-active' : 'hover:bg-wa-hover'
      }`}
      style={{ minHeight: 72 }}
    >
      {/* Avatar area - no border */}
      <div className="flex items-center justify-center pl-3 pr-0 shrink-0 self-stretch">
        <Avatar name={title} src={avatar} online={online} statusRing={statusRing} />
      </div>

      {/* Content area - has the bottom border divider */}
      <div className="flex-1 min-w-0 ml-3 pr-3 border-b border-wa-divider self-stretch flex flex-col justify-center py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-wa-text truncate text-[17px] font-normal leading-tight">{title}</span>
          <span className={`text-[12px] shrink-0 ${unreadCount && !muted ? 'text-wa-green' : 'text-wa-text-secondary'}`}>
            {lastMessage ? formatTime(lastMessage.createdAt) : ''}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="flex items-center gap-1 text-[14px] text-wa-text-secondary truncate min-w-0">
            {isMine && <StatusTick status={lastMessage.status} />}
            {type === 'group' && lastMessage && !isMine && (
              <span className="text-wa-text truncate shrink-0">{lastMessage.senderName?.split(' ')[0]}:&nbsp;</span>
            )}
            <span className="truncate">{preview}</span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            {muted && <BellOffIcon width={14} height={14} className="text-wa-text-secondary/50" />}
            {pinned && !unreadCount && <PinIcon className="text-wa-text-secondary/50" />}
            {unreadCount > 0 && (
              <span className={`text-white text-[12px] font-medium rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center ${
                muted ? 'bg-wa-text-secondary/50' : 'bg-wa-green'
              }`}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
    {contextMenu && (
      <ChatContextMenu
        conversation={conversation}
        position={contextMenu}
        onClose={() => setContextMenu(null)}
      />
    )}
    </>
  )
}
