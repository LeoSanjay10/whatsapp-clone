import { useState, useMemo, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchStatuses } from '../../store/slices/statusSlice'
import Avatar from '../common/Avatar'
import StatusViewer from './StatusViewer'
import StatusEditor from './StatusEditor'
import { formatTime } from '../../utils/format'

function groupStatusesByUser(statuses) {
  const map = {}
  for (const s of statuses) {
    const key = String(s.userId)
    if (!map[key]) map[key] = { userId: s.userId, username: s.username, profilePicture: s.profilePicture, statuses: [] }
    map[key].statuses.push(s)
  }
  return Object.values(map)
}

export default function StatusPanel({ onClose }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.user)
  const allStatuses = useSelector((s) => s.status.statuses)

  // Track *which* category was opened so we can derive live groups, not a frozen snapshot
  const [viewCategory, setViewCategory] = useState(null)  // null | 'my' | 'others'
  const [viewStartIdx, setViewStartIdx] = useState(0)
  const [showEditor, setShowEditor] = useState(false)

  const myStatuses = useMemo(
    () => allStatuses.filter((s) => String(s.userId) === String(currentUser?.id)),
    [allStatuses, currentUser]
  )

  const otherGroups = useMemo(() => {
    const others = allStatuses.filter((s) => String(s.userId) !== String(currentUser?.id))
    return groupStatusesByUser(others)
  }, [allStatuses, currentUser])

  // Always derived from live Redux state — updates immediately on deletion
  const liveViewGroups = useMemo(() => {
    if (viewCategory === 'my') {
      return myStatuses.length
        ? [{ userId: currentUser.id, username: currentUser.username, profilePicture: currentUser.profilePicture, statuses: myStatuses }]
        : null
    }
    if (viewCategory === 'others') return otherGroups.length ? otherGroups : null
    return null
  }, [viewCategory, myStatuses, otherGroups, currentUser])

  // Auto-close the viewer if all statuses in the active category were deleted
  useEffect(() => {
    if (viewCategory && !liveViewGroups) setViewCategory(null)
  }, [viewCategory, liveViewGroups])

  const openViewer = (category, idx) => {
    setViewCategory(category)
    setViewStartIdx(idx)
  }

  const myGroup = myStatuses.length
    ? [{ userId: currentUser.id, username: currentUser.username, profilePicture: currentUser.profilePicture, statuses: myStatuses }]
    : null

  const hasUnseenFor = (g) => g.statuses.some((s) => !s.viewedByMe)

  return (
    <>
      <div className="absolute inset-0 z-30 flex flex-col bg-wa-panel">
        {/* Header */}
        <header className="h-[60px] px-4 flex items-center gap-4 bg-wa-panel-header">
          <button onClick={onClose} className="text-wa-text-secondary hover:text-wa-text">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
          </button>
          <span className="text-wa-text font-medium text-base">Status</span>
        </header>

        <div className="flex-1 overflow-y-auto">
          {/* My status */}
          <div className="px-4 py-2 text-xs text-wa-text-secondary uppercase tracking-wide">My status</div>
          <div
            className="flex items-center gap-3 px-4 py-3 hover:bg-wa-hover cursor-pointer"
            onClick={() => {
              if (myGroup) openViewer('my', 0)
              else setShowEditor(true)
            }}
          >
            <div className="relative">
              <Avatar
                name={currentUser?.username}
                src={currentUser?.profilePicture}
                size={52}
                statusRing={myStatuses.length ? 'unseen' : null}
              />
              {!myStatuses.length && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-wa-green rounded-full flex items-center justify-center border-2 border-wa-panel">
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="white">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-wa-text text-sm font-medium">My status</p>
              <p className="text-wa-text-secondary text-xs">
                {myStatuses.length
                  ? `${myStatuses.length} update${myStatuses.length > 1 ? 's' : ''} · ${formatTime(myStatuses[myStatuses.length - 1].createdAt)}`
                  : 'Tap to add status update'}
              </p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setShowEditor(true) }}
              className="p-2 text-wa-text-secondary hover:text-wa-text"
              title="Add status"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
              </svg>
            </button>
          </div>

          {/* Recent updates */}
          {otherGroups.length > 0 && (
            <>
              <div className="px-4 py-2 text-xs text-wa-text-secondary uppercase tracking-wide border-t border-wa-divider mt-1">
                Recent updates
              </div>
              {otherGroups.map((g, idx) => {
                const unseen = hasUnseenFor(g)
                const latest = g.statuses[g.statuses.length - 1]
                return (
                  <div
                    key={g.userId}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-wa-hover cursor-pointer"
                    onClick={() => openViewer('others', idx)}
                  >
                    <Avatar
                      name={g.username}
                      src={g.profilePicture}
                      size={52}
                      statusRing={unseen ? 'unseen' : 'seen'}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-wa-text text-sm font-medium">{g.username}</p>
                      <p className="text-wa-text-secondary text-xs">{formatTime(latest.createdAt)}</p>
                    </div>
                  </div>
                )
              })}
            </>
          )}

          {otherGroups.length === 0 && !myStatuses.length && (
            <div className="flex flex-col items-center py-16 px-6 text-center">
              <svg viewBox="0 0 96 96" width="80" height="80" className="text-wa-text-secondary/30 mb-4" fill="currentColor">
                <path d="M48 8C25.9 8 8 25.9 8 48s17.9 40 40 40 40-17.9 40-40S70.1 8 48 8zm0 72C27.6 80 16 68.4 16 48S27.6 16 48 16s32 11.6 32 32-11.6 32-32 32z" opacity=".3" />
                <path d="M44 44h8v24h-8zM44 28h8v8h-8z" />
              </svg>
              <p className="text-wa-text-secondary text-sm">No status updates</p>
              <p className="text-wa-text-secondary/60 text-xs mt-1">Tap the + to share what's happening</p>
            </div>
          )}
        </div>
      </div>

      {liveViewGroups && (
        <StatusViewer
          groups={liveViewGroups}
          startGroupIndex={viewStartIdx}
          onClose={() => { setViewCategory(null); dispatch(fetchStatuses()) }}
        />
      )}

      {showEditor && (
        <StatusEditor
          onClose={() => setShowEditor(false)}
          onCreated={() => dispatch(fetchStatuses())}
        />
      )}
    </>
  )
}
