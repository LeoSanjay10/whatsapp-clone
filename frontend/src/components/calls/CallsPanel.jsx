import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCallHistory } from '../../store/slices/callHistorySlice'
import { callOutgoing } from '../../store/slices/callSlice'
import Avatar from '../common/Avatar'
import { PhoneIcon, VideoIcon } from '../common/Icons'

function fmt(secs) {
  if (!secs) return ''
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function relativeDate(iso) {
  const d = new Date((/Z$|[+-]\d{2}:\d{2}$/.test(iso) ? iso : iso + 'Z'))
  const now = new Date()
  const diff = now - d
  const days = Math.floor(diff / 86400000)
  if (days === 0) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (days === 1) return 'Yesterday'
  if (days < 7) return d.toLocaleDateString([], { weekday: 'long' })
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

function CallStatusIcon({ outgoing, status, type }) {
  const color = status === 'missed' || status === 'declined'
    ? 'text-red-400'
    : outgoing ? 'text-wa-green' : 'text-wa-green'

  const arrow = outgoing
    ? <path d="M4 4h7v2H7.414l9.293 9.293-1.414 1.414L6 7.414V11H4V4z" />        // ↗ outgoing
    : status === 'missed' || status === 'declined'
      ? <path d="M20 20h-7v-2h3.586L7.293 8.707l1.414-1.414L18 16.586V13h2v7z" /> // ↘ missed (red)
      : <path d="M20 20h-7v-2h3.586L7.293 8.707l1.414-1.414L18 16.586V13h2v7z" /> // ↙ incoming

  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" className={color}>
      {arrow}
    </svg>
  )
}

export default function CallsPanel() {
  const dispatch = useDispatch()
  const { records, loaded } = useSelector((s) => s.callHistory)
  const me = useSelector((s) => s.auth.user)

  useEffect(() => {
    if (!loaded) dispatch(fetchCallHistory())
  }, [loaded, dispatch])

  const redial = (rec) => {
    const isOutgoing = String(rec.callerId) === String(me?.id)
    const otherId = isOutgoing ? rec.calleeId : rec.callerId
    const otherName = isOutgoing ? rec.calleeName : rec.callerName
    dispatch(callOutgoing({ to: otherId, toName: otherName, type: rec.type, conversationId: null }))
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {!loaded && (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-wa-green/40 border-t-wa-green rounded-full animate-spin" />
        </div>
      )}

      {loaded && records.length === 0 && (
        <div className="flex flex-col items-center py-16 px-6 text-center">
          <div className="w-20 h-20 rounded-full bg-wa-panel-input flex items-center justify-center mb-4">
            <PhoneIcon width={36} height={36} className="text-wa-text-secondary/40" />
          </div>
          <p className="text-wa-text-secondary text-sm">No recent calls</p>
          <p className="text-wa-text-secondary/60 text-xs mt-1">Start a call from any chat</p>
        </div>
      )}

      {records.map((rec) => {
        const isOutgoing = String(rec.callerId) === String(me?.id)
        const other = isOutgoing
          ? { name: rec.calleeName, picture: rec.calleePicture, id: rec.calleeId }
          : { name: rec.callerName, picture: rec.callerPicture, id: rec.callerId }
        const missed = !isOutgoing && (rec.status === 'missed' || rec.status === 'initiated')
        const declined = !isOutgoing && rec.status === 'declined'
        const callStatus = missed ? 'missed' : declined ? 'declined' : rec.status

        return (
          <div
            key={rec.id}
            className="flex items-center gap-3 px-3 h-[72px] hover:bg-wa-hover transition-colors border-b border-wa-divider"
          >
            <Avatar name={other.name} src={other.picture} size={49} />

            <div className="flex-1 min-w-0">
              <p className={`text-[17px] truncate ${missed || declined ? 'text-red-400' : 'text-wa-text'}`}>
                {other.name}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <CallStatusIcon outgoing={isOutgoing} status={callStatus} type={rec.type} />
                {rec.type === 'video'
                  ? <VideoIcon width={13} height={13} className="text-wa-text-secondary" />
                  : <PhoneIcon width={13} height={13} className="text-wa-text-secondary" />}
                <span className="text-wa-text-secondary text-xs">
                  {missed ? 'Missed' : declined ? 'Declined' : isOutgoing ? 'Outgoing' : 'Incoming'}
                  {rec.durationSeconds ? ` · ${fmt(rec.durationSeconds)}` : ''}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-wa-text-secondary text-xs">{relativeDate(rec.createdAt)}</span>
              <button
                onClick={() => redial(rec)}
                className="p-2 text-wa-green hover:bg-wa-hover rounded-full transition-colors"
                title={`${rec.type === 'video' ? 'Video' : 'Audio'} call`}
              >
                {rec.type === 'video'
                  ? <VideoIcon width={20} height={20} />
                  : <PhoneIcon width={20} height={20} />}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
