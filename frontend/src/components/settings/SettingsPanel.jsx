import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import { BackIcon, SunIcon, MoonIcon, BlockIcon } from '../common/Icons'
import { toggleTheme } from '../../store/slices/themeSlice'
import { removeBlock } from '../../store/slices/blockSlice'
import { chatService } from '../../services/chatService'

function Toggle({ on, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative inline-flex w-12 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
        on ? 'bg-wa-green' : 'bg-wa-text-secondary/40'
      }`}
    >
      <span
        className={`inline-block w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 mt-0.5 ${
          on ? 'translate-x-6' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

export default function SettingsPanel({ onClose }) {
  const dispatch = useDispatch()
  const themeMode = useSelector((s) => s.theme.mode)
  const blockedIds = useSelector((s) => s.block.blockedIds)
  const [section, setSection] = useState('main') // 'main' | 'blocked'
  const [blockedUsers, setBlockedUsers] = useState([])
  const [loadingBlocked, setLoadingBlocked] = useState(false)

  const handleViewBlocked = async () => {
    setSection('blocked')
    setLoadingBlocked(true)
    try {
      const users = await chatService.listBlockedUsers()
      setBlockedUsers(users)
    } catch {}
    setLoadingBlocked(false)
  }

  const handleUnblock = async (userId) => {
    try {
      await chatService.unblockUser(userId)
      dispatch(removeBlock(userId))
      setBlockedUsers((prev) => prev.filter((u) => String(u.id) !== String(userId)))
    } catch {}
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-wa-panel">
      {/* Header */}
      <header className="h-[60px] px-4 flex items-center gap-4 bg-wa-panel-header">
        <button
          onClick={section === 'main' ? onClose : () => setSection('main')}
          className="p-1 text-wa-text-secondary hover:text-wa-text transition-colors"
        >
          <BackIcon width={24} height={24} />
        </button>
        <span className="text-wa-text font-medium text-base">
          {section === 'blocked' ? 'Blocked contacts' : 'Settings'}
        </span>
      </header>

      {section === 'main' && (
        <div className="flex-1 overflow-y-auto">
          {/* Theme */}
          <div className="px-6 py-4 border-b border-wa-divider">
            <p className="text-xs text-wa-green uppercase tracking-wide mb-3">Theme</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {themeMode === 'dark' ? (
                  <MoonIcon width={22} height={22} className="text-wa-text-secondary" />
                ) : (
                  <SunIcon width={22} height={22} className="text-wa-text-secondary" />
                )}
                <div>
                  <p className="text-wa-text text-sm">{themeMode === 'dark' ? 'Dark' : 'Light'} theme</p>
                  <p className="text-wa-text-secondary text-xs">
                    {themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  </p>
                </div>
              </div>
              <Toggle on={themeMode === 'light'} onChange={() => dispatch(toggleTheme())} />
            </div>

            {/* Theme preview */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => dispatch(toggleTheme()) && themeMode === 'light'}
                className={`rounded-lg p-3 border-2 transition-colors ${
                  themeMode === 'dark'
                    ? 'border-wa-green bg-[#111b21]'
                    : 'border-wa-divider bg-[#111b21]'
                }`}
              >
                <div className="bg-[#202c33] rounded h-4 mb-2" />
                <div className="bg-[#005c4b] rounded h-3 w-3/4 ml-auto" />
                <div className="bg-[#202c33] rounded h-3 w-2/3 mt-1" />
                <p className="text-white/60 text-[10px] mt-2">Dark</p>
              </button>
              <button
                onClick={() => themeMode === 'dark' && dispatch(toggleTheme())}
                className={`rounded-lg p-3 border-2 transition-colors ${
                  themeMode === 'light'
                    ? 'border-wa-green bg-[#f0f2f5]'
                    : 'border-wa-divider bg-[#f0f2f5]'
                }`}
              >
                <div className="bg-[#e9edef] rounded h-4 mb-2" />
                <div className="bg-[#d9fdd3] rounded h-3 w-3/4 ml-auto" />
                <div className="bg-white rounded h-3 w-2/3 mt-1" />
                <p className="text-black/40 text-[10px] mt-2">Light</p>
              </button>
            </div>
          </div>

          {/* Privacy & blocked */}
          <div className="px-6 py-4 border-b border-wa-divider">
            <p className="text-xs text-wa-green uppercase tracking-wide mb-3">Privacy</p>
            <button
              onClick={handleViewBlocked}
              className="w-full flex items-center justify-between py-2 hover:opacity-80 transition-opacity"
            >
              <div className="flex items-center gap-3">
                <BlockIcon width={20} height={20} className="text-wa-text-secondary" />
                <div className="text-left">
                  <p className="text-wa-text text-sm">Blocked contacts</p>
                  <p className="text-wa-text-secondary text-xs">
                    {blockedIds.length} contact{blockedIds.length !== 1 ? 's' : ''} blocked
                  </p>
                </div>
              </div>
              <span className="text-wa-text-secondary text-xs">›</span>
            </button>
          </div>

          {/* App info */}
          <div className="px-6 py-4">
            <p className="text-xs text-wa-green uppercase tracking-wide mb-3">About</p>
            <p className="text-wa-text-secondary text-xs leading-relaxed">
              WhatsApp Clone · Built with FastAPI + React
            </p>
          </div>
        </div>
      )}

      {section === 'blocked' && (
        <div className="flex-1 overflow-y-auto">
          {loadingBlocked ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-wa-green/40 border-t-wa-green rounded-full animate-spin" />
            </div>
          ) : blockedUsers.length === 0 ? (
            <div className="flex flex-col items-center py-12 px-6 text-center">
              <BlockIcon width={48} height={48} className="text-wa-text-secondary/40 mb-4" />
              <p className="text-wa-text-secondary text-sm">No blocked contacts</p>
            </div>
          ) : (
            blockedUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-3 border-b border-wa-divider">
                <Avatar name={u.username} src={u.profilePicture} size={44} />
                <div className="flex-1 min-w-0">
                  <p className="text-wa-text text-sm truncate">{u.username}</p>
                  {u.about && <p className="text-wa-text-secondary text-xs truncate">{u.about}</p>}
                </div>
                <button
                  onClick={() => handleUnblock(u.id)}
                  className="text-wa-green text-sm font-medium hover:opacity-80 flex-shrink-0"
                >
                  Unblock
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
