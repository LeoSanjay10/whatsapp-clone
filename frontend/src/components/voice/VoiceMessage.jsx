// [SCAFFOLD] Voice message playback UI. Waveform + play/pause + speed cycle.
// Visual is complete; actual <audio> wiring + real waveform is a phase-6 TODO.
import { useState } from 'react'
import Avatar from '../common/Avatar'
import { PlayIcon, PauseIcon } from '../common/Icons'

const SPEEDS = [1, 1.5, 2]

// Static bars to mimic a waveform until real amplitude data is computed.
const BARS = [8, 14, 20, 12, 26, 18, 10, 22, 16, 28, 14, 9, 24, 18, 12, 20, 8, 16]

export default function VoiceMessage({ message, mine }) {
  const [playing, setPlaying] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(0)

  // TODO(phase-6): create Audio(message.url), bind timeupdate -> progress,
  // set audio.playbackRate = SPEEDS[speedIdx], render real waveform peaks.
  const togglePlay = () => setPlaying((p) => !p)
  const cycleSpeed = () => setSpeedIdx((i) => (i + 1) % SPEEDS.length)

  return (
    <div className="flex items-center gap-2 min-w-[200px] py-1">
      {!mine && <Avatar name={message.senderName || ''} size={40} />}
      <button onClick={togglePlay} className="text-wa-text-secondary shrink-0" title={playing ? 'Pause' : 'Play'}>
        {playing ? <PauseIcon width={28} height={28} /> : <PlayIcon width={28} height={28} />}
      </button>
      <div className="flex items-center gap-[2px] h-7 flex-1">
        {BARS.map((h, i) => (
          <span key={i} className="w-[3px] rounded-full bg-wa-text-secondary/60" style={{ height: h }} />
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
