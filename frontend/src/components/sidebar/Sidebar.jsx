import { useState, useMemo } from 'react'
import SidebarHeader from './SidebarHeader'
import SearchBar from './SearchBar'
import ChatList from './ChatList'
import ProfilePanel from '../common/ProfilePanel'
import SettingsPanel from '../settings/SettingsPanel'
import StatusPanel from '../status/StatusPanel'
import CallsPanel from '../calls/CallsPanel'
import AiChatPanel from '../ai/AiChatPanel'
import { PhoneIcon, ChatIcon } from '../common/Icons'

function TabBar({ active, onChange }) {
  const tabs = [
    { key: 'chats', label: 'Chats', Icon: ChatIcon },
    { key: 'calls', label: 'Calls', Icon: PhoneIcon },
    {
      key: 'ai',
      label: 'AI',
      Icon: () => (
        <span className="text-[11px] font-bold leading-none">AI</span>
      ),
    },
  ]
  return (
    <div className="flex border-b border-wa-divider bg-wa-panel-header shrink-0">
      {tabs.map(({ key, label, Icon }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-xs transition-colors ${
            active === key
              ? 'text-wa-green border-b-2 border-wa-green -mb-px'
              : 'text-wa-text-secondary hover:text-wa-text'
          }`}
        >
          <Icon width={18} height={18} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

export default function Sidebar({ conversations, activeId, onSelect }) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('chats')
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

      <TabBar active={tab} onChange={setTab} />

      {tab === 'chats' && (
        <>
          <SearchBar value={query} onChange={setQuery} />
          <ChatList conversations={filtered} activeId={activeId} onSelect={onSelect} />
        </>
      )}

      {tab === 'calls' && <CallsPanel />}

      {tab === 'ai' && <AiChatPanel onClose={() => setTab('chats')} />}
    </div>
  )
}
