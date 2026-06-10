import Avatar from '../common/Avatar'
import { BackIcon } from '../common/Icons'

export default function GroupInfoPanel({ conversation, onClose }) {
  if (!conversation) return null
  const { title, avatar, groupDescription, members = [] } = conversation

  return (
    <aside className="w-[380px] max-w-full h-full bg-wa-panel border-l border-wa-divider flex flex-col overflow-y-auto">
      <header className="h-[60px] px-4 flex items-center gap-3 bg-wa-panel-header sticky top-0 z-10 border-b border-wa-divider">
        <button
          onClick={onClose}
          className="p-1 text-wa-text-secondary hover:text-wa-text transition-colors"
        >
          <BackIcon width={22} height={22} />
        </button>
        <span className="text-wa-text font-medium">Group info</span>
      </header>

      {/* Group header */}
      <div className="flex flex-col items-center py-6 bg-wa-panel-header border-b border-wa-divider">
        <Avatar name={title} src={avatar} size={100} />
        <h2 className="text-wa-text text-xl mt-3 font-medium">{title}</h2>
        <p className="text-wa-text-secondary text-sm mt-1">
          Group · {members.length} member{members.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Description */}
      {groupDescription && (
        <div className="px-6 py-4 border-b border-wa-divider">
          <p className="text-[11px] text-wa-green uppercase tracking-wide mb-1">Description</p>
          <p className="text-sm text-wa-text leading-relaxed">{groupDescription}</p>
        </div>
      )}

      {/* Members list */}
      <div className="flex-1">
        <p className="px-6 py-3 text-[11px] text-wa-text-secondary uppercase tracking-wide">
          {members.length} participant{members.length !== 1 ? 's' : ''}
        </p>
        {members.map((m) => (
          <div key={m.id} className="flex items-center gap-3 px-6 py-3 hover:bg-wa-hover transition-colors">
            <Avatar name={m.username} src={m.profilePicture} size={42} />
            <div className="flex-1 min-w-0">
              <p className="text-wa-text text-sm truncate">{m.username}</p>
              {m.about && <p className="text-wa-text-secondary text-xs truncate">{m.about}</p>}
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}
