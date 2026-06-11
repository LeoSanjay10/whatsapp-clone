import { useState, useMemo } from 'react'
import SidebarHeader from './SidebarHeader'
import SearchBar from './SearchBar'
import ChatList from './ChatList'
import ProfilePanel from '../common/ProfilePanel'
import SettingsPanel from '../settings/SettingsPanel'
import StatusPanel from '../status/StatusPanel'

export default function Sidebar({ conversations, activeId, onSelect }) {
  const [query, setQuery] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showStatus, setShowStatus] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, query])

  return (
    <div className="relative flex flex-col h-full bg-wa-panel overflow-hidden">
      {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
      {showStatus && <StatusPanel onClose={() => setShowStatus(false)} />}
      <SidebarHeader
        onProfileOpen={() => setShowProfile(true)}
        onStatusOpen={() => setShowStatus(true)}
        onSettingsOpen={() => setShowSettings(true)}
      />
      <SearchBar value={query} onChange={setQuery} />
      <ChatList conversations={filtered} activeId={activeId} onSelect={onSelect} />
    </div>
  )
}
