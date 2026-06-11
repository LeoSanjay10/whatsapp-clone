import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import { formatDateDivider } from '../../utils/format'

function toUtcIso(iso) {
  if (!iso) return iso
  return /Z$|[+-]\d{2}:\d{2}$/.test(iso) ? iso : iso + 'Z'
}

function groupByDay(messages) {
  const groups = []
  let currentKey = null
  for (const m of messages) {
    const key = new Date(toUtcIso(m.createdAt)).toDateString()
    if (key !== currentKey) {
      groups.push({ key, label: formatDateDivider(m.createdAt), items: [] })
      currentKey = key
    }
    groups[groups.length - 1].items.push(m)
  }
  return groups
}

export default function MessageContainer({ messages = [], isGroup, typing = false, searchQuery = '', onReply, onForward }) {
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length, typing])

  const days = groupByDay(messages)

  return (
    <div className="flex-1 overflow-y-auto py-3 wa-chat-bg">
      {days.map((day) => (
        <div key={day.key}>
          <div className="flex justify-center my-4">
            <span className="bg-[#182229] text-wa-text-secondary text-[12.5px] px-3 py-1 rounded-lg shadow-sm select-none">
              {day.label}
            </span>
          </div>
          {day.items.map((m) => (
            <MessageBubble key={m.id} message={m} isGroup={isGroup} searchQuery={searchQuery} onReply={onReply} onForward={onForward} />
          ))}
        </div>
      ))}
      {typing && <TypingIndicator />}
      <div ref={endRef} />
    </div>
  )
}
