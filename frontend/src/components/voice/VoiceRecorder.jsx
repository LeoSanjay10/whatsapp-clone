// [SCAFFOLD] Voice recording bar (record / pause / resume / cancel / send).
// UI + timer complete; MediaRecorder capture and upload are a phase-6 TODO.
import { useState, useEffect, useRef } from 'react'
import { MicIcon, SendIcon, PauseIcon, PlayIcon } from '../common/Icons'

function fmt(s) {
  const m = Math.floor(s / 60)
  const sec = String(s % 60).padStart(2, '0')
  return `${m}:${sec}`
}

export default function VoiceRecorder({ onCancel, onSend }) {
  const [seconds, setSeconds] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef(null)

  // TODO(phase-6): navigator.mediaDevices.getUserMedia({ audio: true }),
  // new MediaRecorder(stream); pause()/resume() should also gate the timer.
  useEffect(() => {
    if (!paused) {
      timer.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    }
    return () => clearInterval(timer.current)
  }, [paused])

  const handleSend = () => {
    // TODO(phase-6): stop recorder, collect Blob, upload via chatService.uploadVoice
    onSend?.({ type: 'voice', content: `🎤 Voice message (${fmt(seconds)})`, durationSec: seconds })
  }

  return (
    <div className="min-h-[62px] px-4 py-2 flex items-center gap-3 bg-wa-panel-header">
      <button onClick={onCancel} className="text-red-400 p-1.5" title="Cancel recording">✕</button>
      <div className="flex items-center gap-2 flex-1 text-wa-text-secondary">
        <MicIcon width={22} height={22} className="text-red-400 animate-pulse" />
        <span className="text-sm tabular-nums">{fmt(seconds)}</span>
      </div>
      <button onClick={() => setPaused((p) => !p)} className="p-1.5 text-wa-text-secondary" title={paused ? 'Resume' : 'Pause'}>
        {paused ? <PlayIcon width={24} height={24} /> : <PauseIcon width={24} height={24} />}
      </button>
      <button onClick={handleSend} className="p-2 text-wa-green" title="Send voice message">
        <SendIcon width={24} height={24} />
      </button>
    </div>
  )
}
