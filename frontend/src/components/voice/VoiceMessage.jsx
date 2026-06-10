import { useState, useRef, useEffect } from 'react'
import Avatar from '../common/Avatar'
import { PlayIcon, PauseIcon } from '../common/Icons'

const SPEEDS = [1, 1.5, 2]
const BARS = [8, 14, 20, 12, 26, 18, 10, 22, 16, 28, 14, 9, 24, 18, 12, 20, 8, 16]

export default function VoiceMessage({ message, mine }) {
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speedIdx, setSpeedIdx] = useState(0)
  const audioRef = useRef(null)

  useEffect(() => {
    const url = message.content
    if (!url || url.startsWith('🎤')) return

    const audio = new Audio(url)
    audioRef.current = audio

    audio.onended = () => {
      setPlaying(false)
      setProgress(0)
    }
    audio.ontimeupdate = () => {
      if (audio.duration) setProgress(audio.currentTime / audio.duration)
    }

    return () => {
      audio.pause()
      audio.src = ''
      audioRef.current = null
    }
  }, [message.content])

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio.playbackRate = SPEEDS[speedIdx]
      audio.play().catch(console.error)
      setPlaying(true)
    }
  }

  const cycleSpeed = () => {
    const next = (speedIdx + 1) % SPEEDS.length
    setSpeedIdx(next)
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next]
  }

  return (
    <div className="flex items-center gap-2 min-w-[200px] py-1">
      {!mine && <Avatar name={message.senderName || ''} size={40} />}
      <button onClick={togglePlay} className="text-wa-text-secondary shrink-0" title={playing ? 'Pause' : 'Play'}>
        {playing ? <PauseIcon width={28} height={28} /> : <PlayIcon width={28} height={28} />}
      </button>
      <div className="flex items-center gap-[2px] h-7 flex-1">
        {BARS.map((h, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full transition-colors ${
              i / BARS.length < progress ? 'bg-wa-green' : 'bg-wa-text-secondary/60'
            }`}
            style={{ height: h }}
          />
        ))}
      </div>
      <button
        onClick={cycleSpeed}
        className="text-[11px] font-medium text-wa-text-secondary bg-wa-panel-input rounded-full px-1.5 py-0.5 shrink-0"
        title="Playback speed"
      >
        {SPEEDS[speedIdx]}x
      </button>
    </div>
  )
}
