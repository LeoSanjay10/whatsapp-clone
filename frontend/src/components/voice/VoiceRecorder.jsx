import { useState, useEffect, useRef } from 'react'
import { MicIcon, SendIcon, PauseIcon, PlayIcon } from '../common/Icons'
import { chatService } from '../../services/chatService'

function fmt(s) {
  const m = Math.floor(s / 60)
  const sec = String(s % 60).padStart(2, '0')
  return `${m}:${sec}`
}

export default function VoiceRecorder({ onCancel, onSend }) {
  const [seconds, setSeconds] = useState(0)
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const timerRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        streamRef.current = stream
        const recorder = new MediaRecorder(stream)
        recorderRef.current = recorder
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data)
        }
        recorder.start(250)
        setReady(true)
      })
      .catch(() => onCancel?.())

    return () => {
      clearInterval(timerRef.current)
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || paused) return
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timerRef.current)
  }, [ready, paused])

  const togglePause = () => {
    const recorder = recorderRef.current
    if (!recorder) return
    if (paused) recorder.resume()
    else recorder.pause()
    setPaused((p) => !p)
  }

  const handleSend = async () => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') return
    setSending(true)
    clearInterval(timerRef.current)

    await new Promise((resolve) => {
      recorder.onstop = resolve
      recorder.stop()
    })
    streamRef.current?.getTracks().forEach((t) => t.stop())

    const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
    try {
      const { url } = await chatService.uploadVoice(blob)
      onSend?.({ type: 'voice', content: url, durationSec: seconds })
    } catch {
      setSending(false)
    }
  }

  return (
    <div className="min-h-[62px] px-4 py-2 flex items-center gap-3 bg-wa-panel-header">
      <button onClick={onCancel} className="text-red-400 p-1.5" title="Cancel recording">✕</button>
      <div className="flex items-center gap-2 flex-1 text-wa-text-secondary">
        <MicIcon
          width={22}
          height={22}
          className={ready && !paused ? 'text-red-400 animate-pulse' : 'text-wa-text-secondary'}
        />
        <span className="text-sm tabular-nums">{fmt(seconds)}</span>
      </div>
      <button
        onClick={togglePause}
        disabled={!ready || sending}
        className="p-1.5 text-wa-text-secondary disabled:opacity-40"
        title={paused ? 'Resume' : 'Pause'}
      >
        {paused ? <PlayIcon width={24} height={24} /> : <PauseIcon width={24} height={24} />}
      </button>
      <button
        onClick={handleSend}
        disabled={!ready || sending}
        className="p-2 text-wa-green disabled:opacity-40"
        title="Send voice message"
      >
        <SendIcon width={24} height={24} />
      </button>
    </div>
  )
}
