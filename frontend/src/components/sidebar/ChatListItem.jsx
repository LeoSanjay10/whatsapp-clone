// [COMPLETE] One row in the chat list. Shows avatar, title, last message,
// time, unread badge, pin indicator, and a tick for outgoing last messages.
import Avatar from '../common/Avatar'
import { CheckIcon, CheckDoubleIcon, PinIcon } from '../common/Icons'
import { formatTime } from '../../utils/format'

function StatusTick({ status }) {
  if (status === 'read') return <CheckDoubleIcon className="text-wa-tick" />
  if (status === 'delivered') return <CheckDoubleIcon className="text-wa-text-secondary" />
  if (status === 'sent') return <CheckIcon className="text-wa-text-secondary" />
  return null
}

export default function ChatListItem({ conversation, active, onSelect }) {
  const { title, avatar, online, lastMessage, unreadCount, pinned } = conversation
  const isOutgoing = lastMessage?.status != null

  return (
    <button
      onClick={() => onSelect(conversation.id)}
      className={`w-full flex items-center gap-3 px-3 h-[72px] text-left transition-colors ${
        active ? 'bg-wa-active' : 'hover:bg-wa-hover'
      }`}
    >
      <Avatar name={title} src={avatar} online={online} />
      <div className="flex-1 min-w-0 border-b border-wa-divider h-full flex flex-col justify-center">
        <div className="flex items-center justify-between gap-2">
          <span className="text-wa-text truncate text-[17px]">{title}</span>
          <span className={`text-xs shrink-0 ${unreadCount ? 'text-wa-green' : 'text-wa-text-secondary'}`}>
            {lastMessage ? formatTime(lastMessage.createdAt) : ''}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="flex items-center gap-1 text-sm text-wa-text-secondary truncate">
            {isOutgoing && <StatusTick status={lastMessage.status} />}
            <span className="truncate">{lastMessage?.content || ''}</span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {pinned && <PinIcon className="text-wa-text-secondary" />}
            {unreadCount > 0 && (
              <span className="bg-wa-green text-wa-panel text-xs font-medium rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
  )
}
