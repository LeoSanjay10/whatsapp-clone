import { useState, useEffect, useRef } from 'react'
import Avatar from '../common/Avatar'
import { MenuIcon, ComposeIcon } from '../common/Icons'
import { useAuth } from '../../hooks/useAuth'
import NewChatModal from '../modals/NewChatModal'
import NewGroupModal from '../modals/NewGroupModal'

export default function SidebarHeader({ onNewChat, onNewGroup, onSettingsOpen }) {
  const { user, logout } = useAuth()
  const [showNewChat, setShowNewChat] = useState(false)
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!showMenu) return
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showMenu])

  const handleNewChat = () => { onNewChat?.(); setShowNewChat(true) }
  const handleNewGroup = () => { onNewGroup?.(); setShowNewGroup(true) }

  return (
    <>
      <header className="h-[60px] px-3 flex items-center justify-between bg-wa-panel-header shrink-0">
        <p className="text-wa-text text-[19px] font-medium select-none">WhatsApp</p>

        <div className="flex items-center gap-0.5 text-wa-text-secondary">
          <button
            onClick={handleNewChat}
            className="p-2.5 rounded-full hover:bg-wa-hover transition-colors"
            title="New chat"
          >
            <ComposeIcon width={20} height={20} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="p-2.5 rounded-full hover:bg-wa-hover transition-colors"
              title="Menu"
            >
              <MenuIcon width={20} height={20} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-11 w-48 bg-wa-panel-header rounded-lg shadow-2xl z-50 py-1 border border-wa-divider/50">
                <button
                  onClick={() => { handleNewGroup(); setShowMenu(false) }}
                  className="w-full text-left px-4 py-2.5 text-wa-text hover:bg-wa-hover text-[14px] transition-colors"
                >
                  New group
                </button>
                <button
                  onClick={() => { onSettingsOpen?.(); setShowMenu(false) }}
                  className="w-full text-left px-4 py-2.5 text-wa-text hover:bg-wa-hover text-[14px] transition-colors"
                >
                  Settings
                </button>
                <div className="h-px bg-wa-divider mx-4 my-1" />
                <button
                  onClick={() => { logout(); setShowMenu(false) }}
                  className="w-full text-left px-4 py-2.5 text-wa-text hover:bg-wa-hover text-[14px] transition-colors"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} />}
      {showNewGroup && <NewGroupModal onClose={() => setShowNewGroup(false)} />}
    </>
  )
}
