import { useEffect, useRef, useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSocket } from '../../contexts/SocketContext'
import {
  acceptGroupCall,
  declineGroupInvite,
  addGroupParticipant,
  removeGroupParticipant,
  endGroupCall,
} from '../../store/slices/groupCallSlice'
import Avatar from '../common/Avatar'

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

function formatDuration(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

// Single participant video/audio tile
function ParticipantTile({ participant, stream, isLocal, isVideo }) {
  const videoRef = useRef(null)
  const audioRef = useRef(null)

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream
  }, [stream])

  // Dedicated audio element for all remote participants — covers both audio and video calls.
  // The <video> element is muted so audio never doubles.
  useEffect(() => {
    if (!isLocal && audioRef.current && stream) {
      audioRef.current.srcObject = stream
      audioRef.current.play().catch(() => {})
    }
  }, [stream, isLocal])

  return (
    <div className="relative flex-1 min-w-0 min-h-0 bg-[#1a1a2e] rounded-xl overflow-hidden flex items-center justify-center">
      {/* Remote audio — hidden, always playing for non-local tiles */}
      {!isLocal && <audio ref={audioRef} autoPlay hidden />}

      {isVideo && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted  // audio handled by <audio> above; local is muted anyway
          className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Avatar name={participant.userName} src={participant.userPicture} size={64} />
          <span className="text-white text-xs opacity-80">{isLocal ? 'You' : participant.userName}</span>
        </div>
      )}
      <div className="absolute bottom-2 left-2 bg-black/50 rounded px-1.5 py-0.5 text-white text-[11px]">
        {isLocal ? 'You' : participant.userName}
      </div>
    </div>
  )
}

// Incoming group call notification
function InviteNotification({ invite, onAccept, onDecline }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 bg-[#1e2a31] rounded-2xl shadow-2xl p-4 w-72 border border-white/10">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-wa-green flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
            {invite.type === 'video'
              ? <path d="M17 10.5V7a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1v-3.5l4 4v-11l-4 4z" />
              : <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.22.49 2.55.76 3.93.76a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.38.27 2.72.76 3.93a1 1 0 01-.27 1.11l-2.37 2.75z" />
            }
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm truncate">{invite.conversationTitle}</p>
          <p className="text-white/60 text-xs">
            {invite.fromName} started a group {invite.type} call
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onDecline}
          className="flex-1 py-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors"
        >
          Decline
        </button>
        <button
          onClick={onAccept}
          className="flex-1 py-2 rounded-full bg-wa-green hover:bg-wa-green/90 text-white text-sm font-medium transition-colors"
        >
          Join
        </button>
      </div>
    </div>
  )
}

// Active call overlay
function GroupCallOverlay({ groupCall, localStream, remoteStreams, muted, cameraOff, duration, onMute, onCamera, onLeave }) {
  const me = useSelector((s) => s.auth.user)
  const isVideo = groupCall.type === 'video'

  const selfParticipant = { userId: String(me?.id), userName: me?.username, userPicture: me?.profilePicture }
  const allParticipants = [
    { participant: selfParticipant, stream: localStream, isLocal: true },
    ...groupCall.participants.map((p) => ({
      participant: p,
      stream: remoteStreams.get(p.userId) || null,
      isLocal: false,
    })),
  ]

  const gridCols = allParticipants.length <= 1 ? 'grid-cols-1'
    : allParticipants.length <= 2 ? 'grid-cols-2'
    : allParticipants.length <= 4 ? 'grid-cols-2'
    : 'grid-cols-3'

  return (
    <div className="fixed inset-0 z-50 bg-[#111b21] flex flex-col">
      {/* Header */}
      <div className="h-14 flex items-center px-4 gap-3 shrink-0">
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm truncate">{groupCall.conversationTitle}</p>
          <p className="text-white/60 text-xs">
            {groupCall.participants.length + 1} participant{groupCall.participants.length !== 0 ? 's' : ''} · {formatDuration(duration)}
          </p>
        </div>
      </div>

      {/* Participant grid */}
      <div className={`flex-1 grid ${gridCols} gap-2 p-2 min-h-0`}>
        {allParticipants.map(({ participant, stream, isLocal }) => (
          <ParticipantTile
            key={participant.userId}
            participant={participant}
            stream={stream}
            isLocal={isLocal}
            isVideo={isVideo}
          />
        ))}
      </div>

      {/* Controls */}
      <div className="h-24 flex items-center justify-center gap-6 shrink-0">
        <button
          onClick={onMute}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${muted ? 'bg-red-500' : 'bg-white/20 hover:bg-white/30'}`}
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
              <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
            </svg>
          )}
        </button>

        {isVideo && (
          <button
            onClick={onCamera}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${cameraOff ? 'bg-red-500' : 'bg-white/20 hover:bg-white/30'}`}
            title={cameraOff ? 'Turn on camera' : 'Turn off camera'}
          >
            {cameraOff ? (
              <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
                <path d="M21 6.5l-4-4-14 14 4 4 1.72-1.72c.63.23 1.3.35 2 .35 2.76 0 5-2.24 5-5 0-.7-.12-1.37-.35-2L21 6.5zm-11 5c0-1.66 1.34-3 3-3 .37 0 .72.08 1.05.2L9.2 13.55A2.96 2.96 0 0110 11.5zM21 18.17V7l-2 2v1.75l-3.72 3.72c.47.43.85.96 1.08 1.57l2.33-2.33c.05.17.08.35.09.53L21 18.17zm-9 1.33c-3.87 0-7.39-2.13-9.17-5.5.73-1.38 1.74-2.55 2.95-3.44l-1.42-1.42C2.73 10.54 1.35 12.41.55 14.5.99 15.93 4.04 21.5 12 21.5c1.58 0 3.05-.33 4.39-.88L14.95 19.1c-.93.26-1.93.4-2.95.4z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
                <path d="M17 10.5V7a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1v-3.5l4 4v-11l-4 4z" />
              </svg>
            )}
          </button>
        )}

        <button
          onClick={onLeave}
          className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors shadow-lg"
          title="Leave call"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="white" style={{ transform: 'rotate(135deg)' }}>
            <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.22.49 2.55.76 3.93.76a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.38.27 2.72.76 3.93a1 1 0 01-.27 1.11l-2.37 2.75z" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default function GroupCallManager() {
  const dispatch = useDispatch()
  const socket = useSocket()
  const groupCall = useSelector((s) => s.groupCall)
  const me = useSelector((s) => s.auth.user)

  const pcsRef = useRef(new Map())           // userId -> RTCPeerConnection
  const localStreamRef = useRef(null)
  const groupCallRef = useRef(groupCall)
  const meRef = useRef(me)

  const [localStream, setLocalStream] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState(new Map()) // userId -> MediaStream
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [duration, setDuration] = useState(0)

  useEffect(() => { groupCallRef.current = groupCall }, [groupCall])
  useEffect(() => { meRef.current = me }, [me])

  // Duration timer
  useEffect(() => {
    if (!groupCall.active) { setDuration(0); return }
    const id = setInterval(() => setDuration((d) => d + 1), 1000)
    return () => clearInterval(id)
  }, [groupCall.active])

  const createPC = useCallback((userId) => {
    if (pcsRef.current.has(userId)) return pcsRef.current.get(userId)

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    pc.onicecandidate = ({ candidate }) => {
      if (!candidate) return
      socket?.send('/app/group_call.ice', {
        to: userId,
        conversationId: groupCallRef.current.conversationId,
        candidate: candidate.toJSON(),
      })
    }

    pc.ontrack = ({ streams }) => {
      if (streams?.[0]) {
        setRemoteStreams((prev) => new Map(prev).set(userId, streams[0]))
      }
    }

    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        pcsRef.current.delete(userId)
        setRemoteStreams((prev) => { const n = new Map(prev); n.delete(userId); return n })
        dispatch(removeGroupParticipant(userId))
      }
    }

    // Add local tracks
    localStreamRef.current?.getTracks().forEach((t) =>
      pc.addTrack(t, localStreamRef.current)
    )

    pcsRef.current.set(userId, pc)
    return pc
  }, [socket, dispatch])

  const sendOffer = useCallback(async (userId) => {
    const pc = createPC(userId)
    try {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      socket?.send('/app/group_call.offer', {
        to: userId,
        conversationId: groupCallRef.current.conversationId,
        offer: { type: offer.type, sdp: offer.sdp },
        fromName: meRef.current?.username,
      })
    } catch (err) {
      console.error('GroupCall sendOffer:', err)
    }
  }, [createPC, socket])

  const sendAnswer = useCallback(async (fromUserId, offer) => {
    const pc = createPC(fromUserId)
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      socket?.send('/app/group_call.answer', {
        to: fromUserId,
        conversationId: groupCallRef.current.conversationId,
        answer: { type: answer.type, sdp: answer.sdp },
      })
    } catch (err) {
      console.error('GroupCall sendAnswer:', err)
    }
  }, [createPC, socket])

  const cleanup = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close())
    pcsRef.current.clear()
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    setLocalStream(null)
    setRemoteStreams(new Map())
    setMuted(false)
    setCameraOff(false)
  }, [])

  async function getMedia(type) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video',
      })
      localStreamRef.current = stream
      setLocalStream(stream)
      return stream
    } catch (err) {
      console.error('GroupCall getMedia:', err)
      return null
    }
  }

  // When active, get media and emit join/invite
  const prevActiveRef = useRef(false)
  useEffect(() => {
    if (!groupCall.active || prevActiveRef.current) {
      prevActiveRef.current = groupCall.active
      return
    }
    prevActiveRef.current = true

    getMedia(groupCall.type).then(() => {
      if (groupCall.isHost) {
        socket?.send('/app/group_call.invite', {
          conversationId: groupCall.conversationId,
          type: groupCall.type,
        })
      } else {
        socket?.send('/app/group_call.join', {
          conversationId: groupCall.conversationId,
          type: groupCall.type,
        })
      }
    })
  }, [groupCall.active]) // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup when call ends
  useEffect(() => {
    if (!groupCall.active && prevActiveRef.current) {
      prevActiveRef.current = false
      cleanup()
    }
  }, [groupCall.active, cleanup])

  // Window event listeners for group call signaling
  useEffect(() => {
    const handleJoin = ({ detail }) => {
      if (!groupCallRef.current.active) return
      const fromId = String(detail.from)
      if (fromId === String(meRef.current?.id)) return
      dispatch(addGroupParticipant({ userId: fromId, userName: detail.fromName }))
      sendOffer(fromId)
    }

    const handleLeave = ({ detail }) => {
      const fromId = String(detail.from)
      const pc = pcsRef.current.get(fromId)
      if (pc) { pc.close(); pcsRef.current.delete(fromId) }
      setRemoteStreams((prev) => { const n = new Map(prev); n.delete(fromId); return n })
      dispatch(removeGroupParticipant(fromId))
    }

    const handleOffer = ({ detail }) => {
      if (!groupCallRef.current.active) return
      const fromId = String(detail.from)
      dispatch(addGroupParticipant({ userId: fromId, userName: detail.fromName }))
      sendAnswer(fromId, detail.offer)
    }

    const handleAnswer = async ({ detail }) => {
      const fromId = String(detail.from)
      const pc = pcsRef.current.get(fromId)
      if (!pc) return
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(detail.answer))
      } catch (err) {
        console.error('GroupCall setRemoteDescription:', err)
      }
    }

    const handleIce = async ({ detail }) => {
      const fromId = String(detail.from)
      const pc = pcsRef.current.get(fromId)
      if (!pc || !detail.candidate) return
      try {
        await pc.addIceCandidate(new RTCIceCandidate(detail.candidate))
      } catch {}
    }

    window.addEventListener('group_call:join', handleJoin)
    window.addEventListener('group_call:leave', handleLeave)
    window.addEventListener('group_call:offer', handleOffer)
    window.addEventListener('group_call:answer', handleAnswer)
    window.addEventListener('group_call:ice', handleIce)

    return () => {
      window.removeEventListener('group_call:join', handleJoin)
      window.removeEventListener('group_call:leave', handleLeave)
      window.removeEventListener('group_call:offer', handleOffer)
      window.removeEventListener('group_call:answer', handleAnswer)
      window.removeEventListener('group_call:ice', handleIce)
    }
  }, [dispatch, sendOffer, sendAnswer])

  const leaveCall = () => {
    socket?.send('/app/group_call.leave', { conversationId: groupCall.conversationId })
    dispatch(endGroupCall())
  }

  const toggleMute = () => {
    const newMuted = !muted
    setMuted(newMuted)
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !newMuted })
  }

  const toggleCamera = () => {
    const newOff = !cameraOff
    setCameraOff(newOff)
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !newOff })
  }

  if (!groupCall.active && !groupCall.incomingInvite) return null

  if (groupCall.incomingInvite) {
    return (
      <InviteNotification
        invite={groupCall.incomingInvite}
        onAccept={() => dispatch(acceptGroupCall())}
        onDecline={() => dispatch(declineGroupInvite())}
      />
    )
  }

  return (
    <GroupCallOverlay
      groupCall={groupCall}
      localStream={localStream}
      remoteStreams={remoteStreams}
      muted={muted}
      cameraOff={cameraOff}
      duration={duration}
      onMute={toggleMute}
      onCamera={toggleCamera}
      onLeave={leaveCall}
    />
  )
}
