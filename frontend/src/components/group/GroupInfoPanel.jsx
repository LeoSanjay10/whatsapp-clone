// [SCAFFOLD] Group info panel: description, members, admin actions.
// Renders passed data; add/remove/promote/leave call-outs are phase-5 TODOs.
import Avatar from '../common/Avatar'

export default function GroupInfoPanel({ group, onClose }) {
  if (!group) return null
  const { name, description, image, members = [] } = group

  return (
    <aside className="w-[380px] max-w-full h-full bg-wa-panel border-l border-wa-divider flex flex-col">
      <header className="h-[60px] px-4 flex items-center gap-4 bg-wa-panel-header">
        <button onClick={onClose} className="text-wa-text-secondary">✕</button>
        <span className="text-wa-text">Group info</span>
      </header>

      <div className="flex flex-col items-center py-6 border-b border-wa-divider">
        <Avatar name={name} src={image} size={120} />
        <h2 className="text-wa-text text-xl mt-4">{name}</h2>
        <p className="text-wa-text-secondary text-sm">{members.length} members</p>
      </div>

      {description && (
        <div className="px-4 py-4 border-b border-wa-divider">
          <p className="text-xs text-wa-text-secondary mb-1">Description</p>
          <p className="text-sm text-wa-text">{description}</p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <p className="px-4 py-2 text-xs text-wa-text-secondary">Members</p>
        {members.map((m) => (
          <div key={m.userId} className="flex items-center gap-3 px-4 py-2 hover:bg-wa-hover">
            <Avatar name={m.name || m.userId} size={40} />
            <span className="flex-1 text-wa-text text-sm">{m.name || m.userId}</span>
            {m.role === 'admin' && (
              <span className="text-xs text-wa-green border border-wa-green rounded px-1.5 py-0.5">admin</span>
            )}
          </div>
        ))}
        {/* TODO(phase-5): add member, remove, promote/demote, leave, delete group */}
      </div>
    </aside>
  )
}
