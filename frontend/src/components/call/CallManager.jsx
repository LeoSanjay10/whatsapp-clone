import { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
  callActive,
  callEnded,
  clearSignals,
  setCallRecordId,
} from '../../store/slices/callSlice'
import { prependCall, updateCall } from '../../store/slices/callHistorySlice'
import { chatService } from '../../services/chatService'
import { useSocket } from '../../contexts/SocketContext'
import Avatar from '../common/Avatar'
import {
  PhoneIcon,
  PhoneDownIcon,
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
} from '../common/Icons'

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

function fmt(s) {
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

function CallButton({ onClick, color, Icon, label, size = 64, iconSize = 28 }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={onClick}
        style={{ width: size, height: size }}
        className={`rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${color}`}
      >
        <Icon width={iconSize} height={iconSize} className="text-white" />
      </button>
      {label && <span className="text-white/80 text-[13px]">{label}</span>}
    </div>
  )
}

function IncomingCallUI({ call, onAccept, onReject }) {
  return (
    <div className="h-full flex flex-col items-center justify-between py-16 px-8">
      <div className="flex flex-col items-center gap-5 mt-8">
        <p className="text-wa-text-secondary text-sm tracking-wide uppercase">
          Incoming {call.type} call
        </p>
        {/* Pulsing avatar rings */}
        <div className="relative flex items-center justify-center mt-4">
          <div className="absolute rounded-full bg-white/5 animate-ping" style={{ width: 180, height: 180 }} />
          <div
            className="absolute rounded-full bg-white/5 animate-ping"
            style={{ width: 150, height: 150, animationDelay: '0.4s' }}
          />
          <Avatar name={call.remoteUserName} size={120} />
        </div>
        <h2 className="text-3xl font-light text-white mt-2">{call.remoteUserName}</h2>
      </div>

      <div className="flex items-center justify-around w-full max-w-sm">
        <CallButton onClick={onReject} color="bg-red-500 hover:bg-red-600" Icon={PhoneDownIcon} label="Decline" size={72} iconSize={30} />
        <CallButton onClick={onAccept} color="bg-wa-green hover:bg-wa-green/90" Icon={PhoneIcon} label="Accept" size={72} iconSize={30} />
      </div>
    </div>
  )
}

function OutgoingCallUI({ call, onEnd }) {
  const [dots, setDots] = useState('')
  useEffect(() => {
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? '' : d + '.')), 500)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="h-full flex flex-col items-center justify-between py-16 px-8">
      <div className="flex flex-col items-center gap-5 mt-8">
        <p className="text-wa-text-secondary text-sm tracking-wide uppercase">
          {call.type} call
        </p>
        <div className="relative flex items-center justify-center mt-4">
          <div className="absolute rounded-full bg-white/5 animate-ping" style={{ width: 160, height: 160 }} />
          <Avatar name={call.remoteUserName} size={120} />
        </div>
        <h2 className="text-3xl font-light text-white mt-2">{call.remoteUserName}</h2>
        <p className="text-wa-text-secondary text-base">Ringing{dots}</p>
      </div>

      <CallButton onClick={onEnd} color="bg-red-500 hover:bg-red-600" Icon={PhoneDownIcon} label="End call" size={72} iconSize={30} />
    </div>
  )
}

function ActiveAudioCallUI({ call, duration, muted, onEnd, onToggleMute }) {
  return (
    <div className="h-full flex flex-col items-center justify-between py-16 px-8">
      <div className="flex flex-col items-center gap-4 mt-8">
        <Avatar name={call.remoteUserName} size={110} />
        <h2 className="text-2xl font-light text-white mt-2">{call.remoteUserName}</h2>
        <p className="text-wa-green text-lg font-mono">{fmt(duration)}</p>
      </div>

      <div className="flex items-center justify-around w-full max-w-sm pb-4">
        <CallButton
          onClick={onToggleMute}
          color={muted ? 'bg-white/20 hover:bg-white/30' : 'bg-wa-panel-input hover:bg-wa-active'}
          Icon={muted ? MicOffIcon : MicIcon}
          label={muted ? 'Unmute' : 'Mute'}
        />
        <CallButton onClick={onEnd} color="bg-red-500 hover:bg-red-600" Icon={PhoneDownIcon} label="End call" size={72} iconSize={30} />
      </div>
    </div>
  )
}

function ActiveVideoCallUI({ call, duration, muted, cameraOff, onEnd, onToggleMute, onToggleCamera, localVideoRef, remoteVideoRef }) {
  return (
    <div className="h-full relative bg-black flex items-center justify-center overflow-hidden">
      {/* Remote video (full screen) */}
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />

      {/* No video placeholder */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-3 text-white/30">
          <Avatar name={call.remoteUserName} size={100} />
          <span className="text-lg">{call.remoteUserName}</span>
        </div>
      </div>

      {/* Local video thumbnail (bottom right) */}
      <div className="absolute bottom-28 right-4 w-28 h-36 rounded-xl overflow-hidden border-2 border-white/20 shadow-xl bg-black">
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
      </div>

      {/* Top overlay: name + timer */}
      <div className="absolute top-0 left-0 right-0 px-4 pt-6 pb-8 bg-gradient-to-b from-black/60 to-transparent pointer-events-none">
        <p className="text-white font-medium text-lg">{call.remoteUserName}</p>
        <p className="text-white/70 text-sm font-mono">{fmt(duration)}</p>
      </div>

      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 px-8 pb-10 pt-6 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-around">
        <CallButton
          onClick={onToggleMute}
          color={muted ? 'bg-white/30' : 'bg-white/15 hover:bg-white/25'}
          Icon={muted ? MicOffIcon : MicIcon}
          label={muted ? 'Unmute' : 'Mute'}
        />
        <CallButton onClick={onEnd} color="bg-red-500 hover:bg-red-600" Icon={PhoneDownIcon} label="End call" size={72} iconSize={30} />
        <CallButton
          onClick={onToggleCamera}
          color={cameraOff ? 'bg-white/30' : 'bg-white/15 hover:bg-white/25'}
          Icon={cameraOff ? VideoOffIcon : VideoIcon}
          label={cameraOff ? 'Start video' : 'Stop video'}
        />
      </div>
    </div>
  )
}

// ─── Main manager ─────────────────────────────────────────────────────────────
export default function CallManager() {
  const dispatch = useDispatch()
  const call = useSelector((s) => s.call)
  const socket = useSocket()

  // Keep current values accessible inside callbacks without re-creating them
  const callRef = useRef(call)
  const socketRef = useRef(socket)
  useEffect(() => { callRef.current = call }, [call])
  useEffect(() => { socketRef.current = socket }, [socket])

  // WebRTC state
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const iceBufRef = useRef([])

  // Video element refs
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)

  // UI state
  const [localStream, setLocalStream] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [duration, setDuration] = useState(0)

  // Call duration timer
  useEffect(() => {
    if (call.status !== 'active') return
    setDuration(0)
    const id = setInterval(() => setDuration((d) => d + 1), 1000)
    return () => clearInterval(id)
  }, [call.status])

  // Attach remote stream to media element when available
  useEffect(() => {
    if (!remoteStream) return
    if (callRef.current.type === 'video' && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream
    }
  }, [remoteStream, call.status]) // re-run when status changes (element appears in DOM)

  // Attach local stream to local video preview
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream, call.status])

  // ICE candidates from the remote peer arrive via custom window event
  useEffect(() => {
    const handleIce = async ({ detail: { candidate } }) => {
      if (!candidate) return
      const pc = pcRef.current
      if (!pc) return
      if (pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {})
      } else {
        iceBufRef.current.push(candidate)
      }
    }
    window.addEventListener('call:ice', handleIce)
    return () => window.removeEventListener('call:ice', handleIce)
  }, [])

  // Remote party ended / rejected the call
  useEffect(() => {
    const handleEnded = () => cleanup()
    window.addEventListener('call:ended', handleEnded)
    return () => window.removeEventListener('call:ended', handleEnded)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // React to status transitions: 'outgoing' → start call
  const prevStatusRef = useRef(null)
  useEffect(() => {
    if (call.status === 'outgoing' && prevStatusRef.current !== 'outgoing') {
      const { type, remoteUserId, conversationId } = call
      startCall(type, remoteUserId, conversationId)
    }
    if (!call.status && prevStatusRef.current) {
      cleanup()
    }
    prevStatusRef.current = call.status
  }, [call.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Process incoming answer SDP (caller side)
  useEffect(() => {
    const answer = call.pendingSignals.find((s) => s.type === 'answer')
    if (!answer || !pcRef.current) return
    const pc = pcRef.current
    if (pc.signalingState !== 'have-local-offer') return

    pc.setRemoteDescription(new RTCSessionDescription(answer.data))
      .then(() => {
        dispatch(callActive())
        dispatch(clearSignals())
        return flushIce()
      })
      .catch(console.error)
  }, [call.pendingSignals]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── WebRTC helpers ──────────────────────────────────────────────────────────

  function createPC() {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    pc.onicecandidate = ({ candidate }) => {
      if (candidate && callRef.current.remoteUserId) {
        socketRef.current.send('/app/call.ice', {
          to: callRef.current.remoteUserId,
          candidate: candidate.toJSON(),
        })
      }
    }

    pc.ontrack = ({ streams }) => {
      if (streams?.[0]) setRemoteStream(streams[0])
    }

    pc.onconnectionstatechange = () => {
      const bad = ['disconnected', 'failed', 'closed']
      if (bad.includes(pc.connectionState) && callRef.current.status) {
        endCall()
      }
    }

    pcRef.current = pc
    return pc
  }

  async function getMedia(type) {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: type === 'video',
    })
    localStreamRef.current = stream
    setLocalStream(stream)
    return stream
  }

  async function flushIce() {
    const pc = pcRef.current
    if (!pc) return
    const buf = [...iceBufRef.current]
    iceBufRef.current = []
    for (const c of buf) {
      await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {})
    }
  }

  async function startCall(type, remoteUserId, conversationId) {
    try {
      const stream = await getMedia(type)
      const pc = createPC()
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      // Create backend call record
      try {
        const rec = await chatService.createCall({ calleeId: remoteUserId, type })
        dispatch(setCallRecordId(rec.id))
        dispatch(prependCall(rec))
      } catch {}

      socketRef.current.send('/app/call.invite', {
        to: remoteUserId,
        type,
        conversationId,
        offer: { type: offer.type, sdp: offer.sdp },
      })
    } catch (err) {
      console.error('startCall:', err)
      dispatch(callEnded())
      cleanup()
    }
  }

  async function acceptCall() {
    const offer = callRef.current.pendingSignals.find((s) => s.type === 'offer')
    if (!offer) return
    try {
      const stream = await getMedia(callRef.current.type)
      const pc = createPC()
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      await pc.setRemoteDescription(new RTCSessionDescription(offer.data))
      await flushIce()
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      socketRef.current.send('/app/call.accept', {
        to: callRef.current.remoteUserId,
        answer: { type: answer.type, sdp: answer.sdp },
      })
      dispatch(callActive())
      dispatch(clearSignals())
    } catch (err) {
      console.error('acceptCall:', err)
      rejectCall()
    }
  }

  function rejectCall() {
    rejectIncoming()
  }

  function endCall() {
    const { remoteUserId, status, callRecordId } = callRef.current
    if (remoteUserId && status) socketRef.current.send('/app/call.end', { to: remoteUserId })

    // Update call record
    if (callRecordId) {
      const finalStatus = status === 'active' ? 'answered' : 'missed'
      const dur = status === 'active' ? duration : undefined
      chatService.updateCall(callRecordId, {
        status: finalStatus,
        ...(dur !== undefined ? { durationSeconds: dur } : {}),
      }).then(() => {
        dispatch(updateCall({ id: callRecordId, status: finalStatus, durationSeconds: dur ?? null }))
      }).catch(() => {})
    }

    dispatch(callEnded())
    cleanup()
  }

  function rejectIncoming() {
    const { remoteUserId, callRecordId } = callRef.current
    if (remoteUserId) socketRef.current.send('/app/call.reject', { to: remoteUserId })
    dispatch(callEnded())
    cleanup()
  }

  function cleanup() {
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    setLocalStream(null)
    setRemoteStream(null)
    pcRef.current?.close()
    pcRef.current = null
    iceBufRef.current = []
    setMuted(false)
    setCameraOff(false)
  }

  function toggleMute() {
    const tracks = localStreamRef.current?.getAudioTracks() ?? []
    tracks.forEach((t) => { t.enabled = muted }) // muted→true means currently muted→re-enable
    setMuted((v) => !v)
  }

  function toggleCamera() {
    const tracks = localStreamRef.current?.getVideoTracks() ?? []
    tracks.forEach((t) => { t.enabled = cameraOff })
    setCameraOff((v) => !v)
  }

  // ── Nothing to show ─────────────────────────────────────────────────────────
  if (!call.status) return null

  const sharedProps = { call, onEnd: endCall }

  return (
    <div className="fixed inset-0 z-[100] bg-[#1a2026] flex flex-col select-none">
      {/* Hidden audio output for audio calls */}
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      {call.status === 'incoming' && (
        <IncomingCallUI {...sharedProps} onAccept={acceptCall} onReject={rejectCall} />
      )}
      {call.status === 'outgoing' && (
        <OutgoingCallUI {...sharedProps} />
      )}
      {call.status === 'active' && call.type === 'audio' && (
        <ActiveAudioCallUI
          {...sharedProps}
          duration={duration}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}
      {call.status === 'active' && call.type === 'video' && (
        <ActiveVideoCallUI
          {...sharedProps}
          duration={duration}
          muted={muted}
          cameraOff={cameraOff}
          onToggleMute={toggleMute}
          onToggleCamera={toggleCamera}
          localVideoRef={localVideoRef}
          remoteVideoRef={remoteVideoRef}
        />
      )}
    </div>
  )
}
