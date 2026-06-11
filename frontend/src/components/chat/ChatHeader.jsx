import { useRef, useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import { BackIcon, SearchIcon, MenuIcon, PhoneIcon, VideoIcon, PeopleIcon, BellOffIcon, BlockIcon } from '../common/Icons'
import { formatTime } from '../../utils/format'
import { callOutgoing } from '../../store/slices/callSlice'
import { startGroupCall } from '../../store/slices/groupCallSlice'
import { setConversationMuted } from '../../store/slices/chatSlice'
import { addBlock, removeBlock } from '../../store/slices/blockSlice'
import { chatService } from '../../services/chatService'

export default function ChatHeader({
  conversation,
  onBack,
  searchActive,
  searchQuery,
  onSearchToggle,
  onSearchChange,
  onGroupInfo,
  onInfoClick,
}) {
  const dispatch = useDispatch()
  const { title, avatar, online, lastSeen, type, members, id, otherUser, muted } = conversation
  const blockedIds = useSelector((s) => s.block.blockedIds)
  const isBlocked = otherUser?.id ? blockedIds.includes(String(otherUser.id)) : false
  const liveOnline = useSelector((s) => s.presence.online[String(otherUser?.id)])
  const liveLastSeen = useSelector((s) => s.presence.lastSeen[String(otherUser?.id)])

  const searchInputRef = useRef(null)
  const menuRef = useRef(null)
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    if (!showMenu) return
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showMenu])

  // Use live presence if we've received a socket event, else fall back to initial fetch value
  const isOnline = type === 'direct' && otherUser?.id
    ? (liveOnline !== undefined ? liveOnline : online)
    : false
  const effectiveLastSeen = liveLastSeen || lastSeen

  const subtitle = type === 'group'
    ? (members?.length ? `${members.length} members` : 'Group')
    : isOnline
      ? 'online'
      : effectiveLastSeen
        ? `last seen today at ${formatTime(effectiveLastSeen)}`
        : ''

  const startCall = (callType) => {
    if (!otherUser?.id) return
    dispatch(callOutgoing({ to: otherUser.id, toName: title, type: callType, conversationId: id }))
  }

  const handleSearchToggle = () => {
    onSearchToggle?.()
    if (!searchActive) setTimeout(() => searchInputRef.current?.focus(), 50)
  }

  const handleMuteToggle = async () => {
    setShowMenu(false)
    try {
      const result = await chatService.toggleMute(id)
      dispatch(setConversationMuted({ conversationId: id, muted: result.muted }))
    } catch {}
  }

  const handleBlockToggle = async () => {
    setShowMenu(false)
    if (!otherUser?.id) return
    try {
      if (isBlocked) {
        await chatService.unblockUser(otherUser.id)
        dispatch(removeBlock(otherUser.id))
      } else {
        await chatService.blockUser(otherUser.id)
        dispatch(addBlock(otherUser.id))
      }
    } catch {}
  }

  return (
    <header className="h-[60px] px-4 flex items-center gap-3 bg-wa-panel-header">
      <button onClick={onBack} className="md:hidden p-1 text-wa-text-secondary" title="Back">
        <BackIcon width={24} height={24} />
      </button>

      {searchActive ? (
        <>
          <div className="flex-1 flex items-center">
            <input
              ref={searchInputRef}
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search messages…"
              className="w-full bg-transparent text-wa-text text-[15px] outline-none placeholder:text-wa-text-secondary"
            />
          </div>
          <button
            onClick={handleSearchToggle}
            className="p-2 rounded-full hover:bg-wa-hover text-wa-text-secondary"
            title="Close search"
          >
            ✕
          </button>
        </>
      ) : (
        <>
          <button onClick={onInfoClick} className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-80 transition-opacity">
            <Avatar name={title} src={avatar} size={40} />
            <div className="flex-1 min-w-0">
              <div className="text-wa-text text-[16px] truncate">{title}</div>
              {subtitle && (
                <div className={`text-xs truncate ${isOnline ? 'text-wa-text' : 'text-wa-text-secondary'}`}>
                  {subtitle}
                </div>
              )}
            </div>
          </button>
          <div className="flex items-center gap-1 text-wa-text-secondary">
            {type === 'direct' && otherUser?.id && (
              <>
                <button
                  onClick={() => startCall('audio')}
                  className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                  title="Audio call"
                >
                  <PhoneIcon width={22} height={22} />
                </button>
                <button
                  onClick={() => startCall('video')}
                  className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                  title="Video call"
                >
                  <VideoIcon width={22} height={22} />
                </button>
              </>
            )}
            {type === 'group' && (
              <>
                <button
                  onClick={() => dispatch(startGroupCall({ conversationId: id, conversationTitle: title, type: 'audio' }))}
                  className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                  title="Group audio call"
                >
                  <PhoneIcon width={22} height={22} />
                </button>
                <button
                  onClick={() => dispatch(startGroupCall({ conversationId: id, conversationTitle: title, type: 'video' }))}
                  className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                  title="Group video call"
                >
                  <VideoIcon width={22} height={22} />
                </button>
                <button
                  onClick={onGroupInfo}
                  className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                  title="Group info"
                >
                  <PeopleIcon width={22} height={22} />
                </button>
              </>
            )}
            <button
              onClick={handleSearchToggle}
              className="p-2 rounded-full hover:bg-wa-hover"
              title="Search messages"
            >
              <SearchIcon width={22} height={22} />
            </button>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowMenu((v) => !v)}
                className="p-2 rounded-full hover:bg-wa-hover"
                title="Menu"
              >
                <MenuIcon width={22} height={22} />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-10 w-52 bg-wa-panel-header rounded-lg shadow-xl z-40 py-1">
                  <button
                    onClick={handleMuteToggle}
                    className="w-full text-left px-4 py-2.5 text-wa-text hover:bg-wa-hover text-sm flex items-center gap-3"
                  >
                    <BellOffIcon width={18} height={18} className="text-wa-text-secondary" />
                    {muted ? 'Unmute notifications' : 'Mute notifications'}
                  </button>
                  {type === 'direct' && otherUser?.id && (
                    <button
                      onClick={handleBlockToggle}
                      className="w-full text-left px-4 py-2.5 hover:bg-wa-hover text-sm flex items-center gap-3 text-red-400"
                    >
                      <BlockIcon width={18} height={18} />
                      {isBlocked ? 'Unblock contact' : 'Block contact'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  )
}
