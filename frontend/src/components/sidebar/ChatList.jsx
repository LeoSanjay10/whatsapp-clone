// [COMPLETE] Scrollable list of ChatListItem rows. Pinned chats float to top.
import ChatListItem from './ChatListItem'

export default function ChatList({ conversations, activeId, onSelect }) {
  const sorted = [...conversations].sort((a, b) => Number(b.pinned) - Number(a.pinned))

  if (sorted.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-wa-text-secondary text-sm">
        No chats found
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {sorted.map((c) => (
        <ChatListItem key={c.id} conversation={c} active={c.id === activeId} onSelect={onSelect} />
      ))}
    </div>
  )
}
