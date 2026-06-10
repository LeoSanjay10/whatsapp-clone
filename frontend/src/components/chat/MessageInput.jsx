import { useState, useRef } from 'react'
import { EmojiIcon, AttachIcon, MicIcon, SendIcon } from '../common/Icons'
import VoiceRecorder from '../voice/VoiceRecorder'
import { useSocket } from '../../contexts/SocketContext'

export default function MessageInput({ onSend, conversationId }) {
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const socket = useSocket()
  const isTypingRef = useRef(false)
  const typingTimerRef = useRef(null)

  const sendTypingEvent = (typing) => {
    if (!conversationId || !socket?.client?.connected) return
    socket.send('/app/chat.typing', { conversationId, typing })
    isTypingRef.current = typing
  }

  const handleChange = (e) => {
    setText(e.target.value)
    if (e.target.value && !isTypingRef.current) {
      sendTypingEvent(true)
    }
    clearTimeout(typingTimerRef.current)
    if (e.target.value) {
      typingTimerRef.current = setTimeout(() => sendTypingEvent(false), 3000)
    } else {
      sendTypingEvent(false)
    }
  }

  const submit = () => {
    const value = text.trim()
    if (!value) return
    clearTimeout(typingTimerRef.current)
    sendTypingEvent(false)
    onSend?.({ content: value, type: 'text' })
    setText('')
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }

  if (recording) {
    return (
      <VoiceRecorder
        onCancel={() => setRecording(false)}
        onSend={(v) => { onSend?.(v); setRecording(false) }}
      />
    )
  }

  return (
    <div className="min-h-[62px] px-4 py-2 flex items-end gap-3 bg-wa-panel-header">
      <button className="p-1.5 text-wa-text-secondary" title="Emoji">
        <EmojiIcon width={26} height={26} />
      </button>
      <button className="p-1.5 text-wa-text-secondary" title="Attach">
        <AttachIcon width={26} height={26} />
      </button>
      <textarea
        rows={1}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKey}
        placeholder="Type a message"
        className="flex-1 resize-none bg-wa-panel-input text-wa-text placeholder-wa-text-secondary text-[15px] rounded-lg px-4 py-2 outline-none max-h-32"
      />
      {text.trim() ? (
        <button onClick={submit} className="p-2 text-wa-text-secondary hover:text-wa-text" title="Send">
          <SendIcon width={24} height={24} />
        </button>
      ) : (
        <button onClick={() => setRecording(true)} className="p-2 text-wa-text-secondary" title="Record">
          <MicIcon width={24} height={24} />
        </button>
      )}
    </div>
  )
}
