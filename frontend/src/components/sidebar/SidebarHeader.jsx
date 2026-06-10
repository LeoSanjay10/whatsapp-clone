import { useState } from 'react'
import Avatar from '../common/Avatar'
import { ChatIcon, MenuIcon } from '../common/Icons'
import { useAuth } from '../../hooks/useAuth'
import NewChatModal from '../modals/NewChatModal'

export default function SidebarHeader() {
  const { user, logout } = useAuth()
  const [showNewChat, setShowNewChat] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  return (
    <>
      <header className="h-[60px] px-4 flex items-center justify-between bg-wa-panel-header">
        <Avatar name={user?.username || 'Me'} src={user?.profilePicture} size={40} />
        <div className="flex items-center gap-2 text-wa-text-secondary">
          <button
            onClick={() => setShowNewChat(true)}
            className="p-2 rounded-full hover:bg-wa-hover"
            title="New chat"
          >
            <ChatIcon width={22} height={22} />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="p-2 rounded-full hover:bg-wa-hover"
              title="Menu"
            >
              <MenuIcon width={22} height={22} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-10 w-44 bg-wa-panel-header rounded-lg shadow-xl z-40 py-1">
                <button
                  onClick={() => { logout(); setShowMenu(false) }}
                  className="w-full text-left px-4 py-2 text-wa-text hover:bg-wa-hover text-sm"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} />}
    </>
  )
}
