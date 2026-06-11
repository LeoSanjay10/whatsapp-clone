import { useState, useRef, useEffect } from 'react'
import Picker from '@emoji-mart/react'
import data from '@emoji-mart/data'
import { EmojiIcon, AttachIcon, MicIcon, SendIcon } from '../common/Icons'
import VoiceRecorder from '../voice/VoiceRecorder'
import MediaPreview from './MediaPreview'
import { chatService } from '../../services/chatService'
import { useSocket } from '../../contexts/SocketContext'

export default function MessageInput({ onSend, conversationId, replyingTo, onCancelReply }) {
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [previewFile, setPreviewFile] = useState(null)
  const socket = useSocket()
  const isTypingRef = useRef(false)
  const typingTimerRef = useRef(null)
  const textareaRef = useRef(null)
  const cursorRef = useRef({ start: 0, end: 0 })
  const fileInputRef = useRef(null)
  const emojiPickerRef = useRef(null)
  const emojiBtnRef = useRef(null)

  // Close emoji picker on outside click
  useEffect(() => {
    if (!showEmojiPicker) return
    const handler = (e) => {
      if (
        !emojiPickerRef.current?.contains(e.target) &&
        !emojiBtnRef.current?.contains(e.target)
      ) {
        setShowEmojiPicker(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showEmojiPicker])

  const sendTypingEvent = (typing) => {
    if (!conversationId || !socket?.client?.connected) return
    socket.send('/app/chat.typing', { conversationId, typing })
    isTypingRef.current = typing
  }

  const handleChange = (e) => {
    setText(e.target.value)
    cursorRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }
    if (e.target.value && !isTypingRef.current) sendTypingEvent(true)
    clearTimeout(typingTimerRef.current)
    if (e.target.value) {
      typingTimerRef.current = setTimeout(() => sendTypingEvent(false), 3000)
    } else {
      sendTypingEvent(false)
    }
  }

  const handleTextareaSelect = (e) => {
    cursorRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }
  }

  const submit = () => {
    const value = text.trim()
    if (!value) return
    clearTimeout(typingTimerRef.current)
    sendTypingEvent(false)
    onSend?.({ content: value, type: 'text', replyToId: replyingTo?.id || undefined })
    setText('')
    cursorRef.current = { start: 0, end: 0 }
    onCancelReply?.()
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const handleEmojiSelect = (emoji) => {
    const native = emoji.native
    const { start, end } = cursorRef.current
    const newText = text.slice(0, start) + native + text.slice(end)
    const newCursor = start + native.length
    setText(newText)
    cursorRef.current = { start: newCursor, end: newCursor }
    // Restore focus and cursor position in the textarea
    setTimeout(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(newCursor, newCursor)
    }, 10)
  }

  const handleAttachClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setPreviewFile(file)
    setShowEmojiPicker(false)
  }

  const handleMediaSend = async ({ file, caption }) => {
    const { url, mediaType } = await chatService.uploadMedia(file)
    const content = JSON.stringify({ url, caption })
    onSend?.({ content, type: mediaType, replyToId: replyingTo?.id || undefined })
    setPreviewFile(null)
    onCancelReply?.()
  }

  // Media preview overlay
  if (previewFile) {
    return (
      <MediaPreview
        file={previewFile}
        onCancel={() => setPreviewFile(null)}
        onSend={handleMediaSend}
      />
    )
  }

  // Voice recorder
  if (recording) {
    return (
      <VoiceRecorder
        onCancel={() => setRecording(false)}
        onSend={(v) => { onSend?.(v); setRecording(false) }}
      />
    )
  }

  return (
    <div className="relative">
      {/* Reply banner */}
      {replyingTo && (
        <div className="flex items-center gap-3 px-4 py-2 bg-wa-panel-input border-t border-wa-divider border-l-[3px] border-l-wa-green">
          <div className="flex-1 min-w-0">
            <p className="text-wa-green text-xs font-medium truncate">{replyingTo.senderName}</p>
            <p className="text-wa-text-secondary text-xs truncate">
              {replyingTo.type === 'image' ? '📷 Photo'
                : replyingTo.type === 'video' ? '🎥 Video'
                : replyingTo.type === 'voice' ? '🎤 Voice message'
                : replyingTo.content || ''}
            </p>
          </div>
          <button onClick={onCancelReply} className="text-wa-text-secondary hover:text-wa-text shrink-0 p-1">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
      )}

      {/* Emoji picker */}
      {showEmojiPicker && (
        <div ref={emojiPickerRef} className="absolute bottom-full left-0 mb-1 z-30">
          <Picker
            data={data}
            onEmojiSelect={handleEmojiSelect}
            theme="dark"
            previewPosition="none"
            skinTonePosition="search"
            maxFrequentRows={2}
          />
        </div>
      )}

      {/* Input bar */}
      <div className="min-h-[62px] px-4 py-2 flex items-end gap-3 bg-wa-panel-header">
        {/* Emoji button */}
        <button
          ref={emojiBtnRef}
          onClick={() => setShowEmojiPicker((v) => !v)}
          className={`p-1.5 transition-colors shrink-0 ${
            showEmojiPicker ? 'text-wa-green' : 'text-wa-text-secondary hover:text-wa-text'
          }`}
          title="Emoji"
        >
          <EmojiIcon width={26} height={26} />
        </button>

        {/* Attach button */}
        <button
          onClick={handleAttachClick}
          className="p-1.5 text-wa-text-secondary hover:text-wa-text transition-colors shrink-0"
          title="Attach photo or video"
        >
          <AttachIcon width={26} height={26} />
        </button>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Text area */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleChange}
          onSelect={handleTextareaSelect}
          onKeyDown={handleKey}
          placeholder="Type a message"
          className="flex-1 resize-none bg-wa-panel-input text-wa-text placeholder-wa-text-secondary text-[15px] rounded-lg px-4 py-2 outline-none max-h-32"
        />

        {/* Send / Mic */}
        {text.trim() ? (
          <button
            onClick={submit}
            className="p-2 text-wa-text-secondary hover:text-wa-text transition-colors shrink-0"
            title="Send"
          >
            <SendIcon width={24} height={24} />
          </button>
        ) : (
          <button
            onClick={() => setRecording(true)}
            className="p-2 text-wa-text-secondary shrink-0"
            title="Record voice message"
          >
            <MicIcon width={24} height={24} />
          </button>
        )}
      </div>
    </div>
  )
}
