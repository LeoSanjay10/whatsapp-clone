import { useRef } from 'react'
import { useDispatch } from 'react-redux'
import Avatar from '../common/Avatar'
import { BackIcon, SearchIcon, MenuIcon, PhoneIcon, VideoIcon, PeopleIcon } from '../common/Icons'
import { formatTime } from '../../utils/format'
import { callOutgoing } from '../../store/slices/callSlice'

export default function ChatHeader({
  conversation,
  onBack,
  searchActive,
  searchQuery,
  onSearchToggle,
  onSearchChange,
  onGroupInfo,
}) {
  const dispatch = useDispatch()
  const { title, avatar, online, lastSeen, type, members, id, otherUser } = conversation
  const searchInputRef = useRef(null)

  const subtitle = type === 'group'
    ? (members?.length ? `${members.length} members` : 'Group')
    : online
      ? 'online'
      : lastSeen
        ? `last seen today at ${formatTime(lastSeen)}`
        : ''

  const startCall = (callType) => {
    if (!otherUser?.id) return
    dispatch(callOutgoing({
      to: otherUser.id,
      toName: title,
      type: callType,
      conversationId: id,
    }))
  }

  const handleSearchToggle = () => {
    onSearchToggle?.()
    if (!searchActive) setTimeout(() => searchInputRef.current?.focus(), 50)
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
          <Avatar name={title} src={avatar} size={40} />
          <div className="flex-1 min-w-0">
            <div className="text-wa-text text-[16px] truncate">{title}</div>
            {subtitle && <div className="text-xs text-wa-text-secondary truncate">{subtitle}</div>}
          </div>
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
              <button
                onClick={onGroupInfo}
                className="p-2 rounded-full hover:bg-wa-hover transition-colors"
                title="Group info"
              >
                <PeopleIcon width={22} height={22} />
              </button>
            )}
            <button
              onClick={handleSearchToggle}
              className="p-2 rounded-full hover:bg-wa-hover"
              title="Search messages"
            >
              <SearchIcon width={22} height={22} />
            </button>
            <button className="p-2 rounded-full hover:bg-wa-hover" title="Menu">
              <MenuIcon width={22} height={22} />
            </button>
          </div>
        </>
      )}
    </header>
  )
}
