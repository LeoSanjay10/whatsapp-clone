// [COMPLETE] Left sidebar: header + search + filtered chat list.
import { useState, useMemo } from 'react'
import SidebarHeader from './SidebarHeader'
import SearchBar from './SearchBar'
import ChatList from './ChatList'

export default function Sidebar({ conversations, activeId, onSelect }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, query])

  return (
    <div className="flex flex-col h-full bg-wa-panel">
      <SidebarHeader />
      <SearchBar value={query} onChange={setQuery} />
      <ChatList conversations={filtered} activeId={activeId} onSelect={onSelect} />
    </div>
  )
}
