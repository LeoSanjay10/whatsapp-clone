// [COMPLETE] Scrollable message list with day dividers. Auto-scrolls to bottom.
import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import { formatDateDivider } from '../../utils/format'

function groupByDay(messages) {
  const groups = []
  let currentKey = null
  for (const m of messages) {
    const key = new Date(m.createdAt).toDateString()
    if (key !== currentKey) {
      groups.push({ key, label: formatDateDivider(m.createdAt), items: [] })
      currentKey = key
    }
    groups[groups.length - 1].items.push(m)
  }
  return groups
}

export default function MessageContainer({ messages = [], isGroup, typing = false }) {
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length, typing])

  const days = groupByDay(messages)

  return (
    <div className="flex-1 overflow-y-auto py-3 wa-chat-bg">
      {days.map((day) => (
        <div key={day.key}>
          <div className="flex justify-center my-3">
            <span className="bg-wa-panel-header text-wa-text-secondary text-xs px-3 py-1.5 rounded-lg shadow-sm uppercase">
              {day.label}
            </span>
          </div>
          {day.items.map((m) => (
            <MessageBubble key={m.id} message={m} isGroup={isGroup} />
          ))}
        </div>
      ))}
      {typing && <TypingIndicator />}
      <div ref={endRef} />
    </div>
  )
}
