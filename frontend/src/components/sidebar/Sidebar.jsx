import { useState, useMemo } from 'react'
import { useAuth } from '../../hooks/useAuth'
import SidebarHeader from './SidebarHeader'
import SearchBar from './SearchBar'
import ChatList from './ChatList'
import ProfilePanel from '../common/ProfilePanel'
import SettingsPanel from '../settings/SettingsPanel'
import StatusPanel from '../status/StatusPanel'
import CallsPanel from '../calls/CallsPanel'
import AiChatPanel from '../ai/AiChatPanel'
import Avatar from '../common/Avatar'
import { ChatIcon, PhoneIcon, StatusIcon, SettingsIcon } from '../common/Icons'

function NavIcon({ icon: Icon, label, active, onClick, aiLabel }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
        active
          ? 'text-wa-green bg-wa-hover'
          : 'text-wa-text-secondary hover:text-wa-text hover:bg-wa-hover'
      }`}
    >
      {aiLabel ? (
        <span className="text-[11px] font-bold leading-none">{aiLabel}</span>
      ) : (
        <Icon width={22} height={22} />
      )}
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-wa-green rounded-r-full -ml-1.5" />
      )}
    </button>
  )
}

const FILTER_CHIPS = ['All', 'Unread', 'Favourites', 'Groups', 'Archived']

function FilterChips({ active, onChange }) {
  return (
    <div
      className="flex gap-2 px-3 py-2 shrink-0 overflow-x-auto"
      style={{ scrollbarWidth: 'none' }}
    >
      {FILTER_CHIPS.map((chip) => (
        <button
          key={chip}
          onClick={() => onChange(active === chip ? 'All' : chip)}
          className={`px-3 py-1 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors shrink-0 ${
            active === chip
              ? 'bg-wa-green text-white'
              : 'bg-wa-panel-input text-wa-text hover:bg-wa-hover'
          }`}
        >
          {chip}
        </button>
      ))}
    </div>
  )
}

export default function Sidebar({ conversations, activeId, onSelect }) {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [activeNav, setActiveNav] = useState('chats')
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const filtered = useMemo(() => {
    // Archived tab shows only archived; all other tabs hide archived
    let list = filter === 'Archived'
      ? conversations.filter((c) => c.archived)
      : conversations.filter((c) => !c.archived)
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((c) => c.title.toLowerCase().includes(q))
    if (filter === 'Unread') list = list.filter((c) => c.unreadCount > 0)
    else if (filter === 'Favourites') list = list.filter((c) => c.isFavourite)
    else if (filter === 'Groups') list = list.filter((c) => c.type === 'group')
    // Pinned conversations float to top (not relevant for Archived but harmless)
    list = [...list.filter((c) => c.pinned), ...list.filter((c) => !c.pinned)]
    return list
  }, [conversations, query, filter])

  return (
    <div className="flex h-full">
      {/* ── Left nav rail ─────────────────────────────── */}
      <nav className="flex flex-col items-center w-[55px] shrink-0 bg-wa-panel-header border-r border-wa-divider pt-3 pb-2 gap-1">
        {/* Profile avatar */}
        <button
          onClick={() => setShowProfile(true)}
          className="mb-4 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-wa-green"
          title="Profile"
        >
          <Avatar name={user?.username || 'Me'} src={user?.profilePicture} size={38} />
        </button>

        <NavIcon icon={ChatIcon} label="Chats" active={activeNav === 'chats'} onClick={() => setActiveNav('chats')} />
        <NavIcon icon={StatusIcon} label="Status" active={activeNav === 'status'} onClick={() => setActiveNav('status')} />
        <NavIcon icon={PhoneIcon} label="Calls" active={activeNav === 'calls'} onClick={() => setActiveNav('calls')} />
        <NavIcon icon={null} label="AI Chat" aiLabel="AI" active={activeNav === 'ai'} onClick={() => setActiveNav('ai')} />

        <div className="flex-1" />

        <button
          onClick={() => setShowSettings(true)}
          className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors text-wa-text-secondary hover:text-wa-text hover:bg-wa-hover`}
          title="Settings"
        >
          <SettingsIcon width={22} height={22} />
        </button>
      </nav>

      {/* ── Main panel ────────────────────────────────── */}
      <div className="relative flex flex-col flex-1 min-w-0 overflow-hidden bg-wa-panel">
        {/* Overlays */}
        {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}

        {/* Chats view */}
        {activeNav === 'chats' && (
          <>
            <SidebarHeader onSettingsOpen={() => setShowSettings(true)} />
            <SearchBar value={query} onChange={setQuery} />
            <FilterChips active={filter} onChange={setFilter} />
            <ChatList conversations={filtered} activeId={activeId} onSelect={onSelect} />
          </>
        )}

        {/* Status view */}
        {activeNav === 'status' && (
          <StatusPanel onClose={() => setActiveNav('chats')} />
        )}

        {/* Calls view */}
        {activeNav === 'calls' && (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="h-[60px] px-4 flex items-center bg-wa-panel-header shrink-0">
              <h2 className="text-wa-text text-[19px] font-medium">Calls</h2>
            </div>
            <CallsPanel />
          </div>
        )}

        {/* AI view */}
        {activeNav === 'ai' && (
          <AiChatPanel onClose={() => setActiveNav('chats')} />
        )}
      </div>
    </div>
  )
}
