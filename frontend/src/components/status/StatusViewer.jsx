import { useState, useEffect, useRef, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { deleteStatus, markStatusViewed } from '../../store/slices/statusSlice'
import { chatService } from '../../services/chatService'
import Avatar from '../common/Avatar'
import { formatTime } from '../../utils/format'

const AUTO_ADVANCE_MS = { text: 5000, image: 5000, video: 8000 }

export default function StatusViewer({ groups, startGroupIndex = 0, onClose }) {
  const dispatch = useDispatch()
  const currentUserId = useSelector((s) => s.auth.user?.id)

  const [groupIdx, setGroupIdx] = useState(startGroupIndex)
  const [itemIdx, setItemIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)
  const [showViewers, setShowViewers] = useState(false)

  const timerRef = useRef(null)
  const startRef = useRef(null)
  const elapsedRef = useRef(0)

  const group = groups[groupIdx]
  const status = group?.statuses[itemIdx]
  const isOwn = String(status?.userId) === String(currentUserId)
  const duration = AUTO_ADVANCE_MS[status?.contentType] || 5000

  const goNext = useCallback(() => {
    setShowViewers(false)
    if (itemIdx < group.statuses.length - 1) {
      setItemIdx((i) => i + 1)
      setProgress(0)
      elapsedRef.current = 0
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1)
      setItemIdx(0)
      setProgress(0)
      elapsedRef.current = 0
    } else {
      onClose()
    }
  }, [itemIdx, groupIdx, group, groups, onClose])

  const goPrev = useCallback(() => {
    setShowViewers(false)
    if (itemIdx > 0) {
      setItemIdx((i) => i - 1)
    } else if (groupIdx > 0) {
      setGroupIdx((g) => g - 1)
      setItemIdx(0)
    }
    setProgress(0)
    elapsedRef.current = 0
  }, [itemIdx, groupIdx])

  // Mark viewed when status changes
  useEffect(() => {
    if (!status) return
    if (!isOwn && !status.viewedByMe) {
      chatService.viewStatus(status.id).catch(() => {})
      dispatch(markStatusViewed(status.id))
    }
  }, [status?.id])

  // Progress timer
  useEffect(() => {
    if (!status || paused) return
    clearInterval(timerRef.current)
    const tick = 50
    startRef.current = Date.now() - elapsedRef.current

    timerRef.current = setInterval(() => {
      const spent = Date.now() - startRef.current
      const pct = Math.min((spent / duration) * 100, 100)
      setProgress(pct)
      elapsedRef.current = spent
      if (pct >= 100) {
        clearInterval(timerRef.current)
        goNext()
      }
    }, tick)

    return () => clearInterval(timerRef.current)
  }, [status?.id, paused, goNext, duration])

  // Must be above the early return so hooks count never changes between renders
  useEffect(() => {
    if (!groups || groups.length === 0) { onClose(); return }
    const g = groups[groupIdx]
    if (!g) {
      setGroupIdx(Math.min(groupIdx, groups.length - 1))
      setItemIdx(0)
      return
    }
    if (itemIdx >= g.statuses.length) {
      setItemIdx(Math.max(0, g.statuses.length - 1))
    }
  }, [groups])

  if (!group || !status) return null

  const handleDelete = async () => {
    await dispatch(deleteStatus(status.id))
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Progress bars */}
      <div className="absolute top-0 left-0 right-0 z-30 flex gap-1 p-2">
        {group.statuses.map((s, i) => (
          <div key={s.id} className="flex-1 h-[2px] bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-none"
              style={{
                width: i < itemIdx ? '100%' : i === itemIdx ? `${progress}%` : '0%',
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-6 left-0 right-0 z-30 flex items-center gap-3 px-4 pt-2">
        <Avatar name={group.username} src={group.profilePicture} size={40} />
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm truncate">{group.username}</p>
          <p className="text-white/60 text-xs">{formatTime(status.createdAt)}</p>
        </div>
        <button onClick={onClose} className="text-white/80 hover:text-white p-2">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
          </svg>
        </button>
        {isOwn && (
          <button onClick={handleDelete} className="text-white/80 hover:text-white p-2">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
            </svg>
          </button>
        )}
      </div>

      {/* Tap zones */}
      <div className="absolute inset-0 flex z-20" onMouseDown={() => { setPaused(true); elapsedRef.current = (Date.now() - startRef.current) }} onMouseUp={() => setPaused(false)} onTouchStart={() => { setPaused(true); elapsedRef.current = (Date.now() - startRef.current) }} onTouchEnd={() => setPaused(false)}>
        <div className="w-1/3 h-full" onClick={(e) => { e.stopPropagation(); goPrev() }} />
        <div className="flex-1 h-full" />
        <div className="w-1/3 h-full" onClick={(e) => { e.stopPropagation(); goNext() }} />
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center">
        {status.contentType === 'text' ? (
          <div
            className="w-full h-full flex items-center justify-center p-12"
            style={{ backgroundColor: status.bgColor || '#1f2c33' }}
          >
            <p className="text-white text-2xl font-medium text-center leading-relaxed">
              {status.textContent}
            </p>
          </div>
        ) : status.contentType === 'video' ? (
          <video
            key={status.id}
            src={status.mediaUrl}
            className="max-w-full max-h-full object-contain"
            autoPlay
            muted={false}
            onEnded={goNext}
          />
        ) : (
          <img
            key={status.id}
            src={status.mediaUrl}
            alt=""
            className="max-w-full max-h-full object-contain"
          />
        )}
      </div>

      {/* Caption */}
      {status.caption && (
        <div className="absolute bottom-16 left-0 right-0 z-30 px-6">
          <p className="text-white text-sm text-center drop-shadow">{status.caption}</p>
        </div>
      )}

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 z-30 px-4 pb-4">
        {isOwn ? (
          <button
            onClick={() => setShowViewers((v) => !v)}
            className="flex items-center gap-2 text-white/80 hover:text-white"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
            </svg>
            <span className="text-sm">{status.viewCount} view{status.viewCount !== 1 ? 's' : ''}</span>
          </button>
        ) : (
          <div className="h-6" />
        )}
      </div>
    </div>
  )
}
