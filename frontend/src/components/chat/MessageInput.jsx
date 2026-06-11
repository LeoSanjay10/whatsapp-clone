import { useState, useRef, useEffect } from 'react'
import Picker from '@emoji-mart/react'
import data from '@emoji-mart/data'
import { EmojiIcon, MicIcon, SendIcon } from '../common/Icons'
import VoiceRecorder from '../voice/VoiceRecorder'
import MediaPreview from './MediaPreview'
import AttachMenu from './AttachMenu'
import PollCreator from './PollCreator'
import CameraCapture from './CameraCapture'
import { chatService } from '../../services/chatService'
import { useSocket } from '../../contexts/SocketContext'

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
    <path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z" />
  </svg>
)

export default function MessageInput({ onSend, conversationId, replyingTo, onCancelReply }) {
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [showPollCreator, setShowPollCreator] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [previewFile, setPreviewFile] = useState(null)

  const socket = useSocket()
  const isTypingRef = useRef(false)
  const typingTimerRef = useRef(null)
  const textareaRef = useRef(null)
  const cursorRef = useRef({ start: 0, end: 0 })
  const mediaFileInputRef = useRef(null)
  const documentFileInputRef = useRef(null)
  const audioFileInputRef = useRef(null)
  const emojiPickerRef = useRef(null)
  const emojiBtnRef = useRef(null)

  useEffect(() => {
    if (!showEmojiPicker) return
    const handler = (e) => {
      if (!emojiPickerRef.current?.contains(e.target) && !emojiBtnRef.current?.contains(e.target))
        setShowEmojiPicker(false)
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
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }

  const handleEmojiSelect = (emoji) => {
    const native = emoji.native
    const { start, end } = cursorRef.current
    const newText = text.slice(0, start) + native + text.slice(end)
    const newCursor = start + native.length
    setText(newText)
    cursorRef.current = { start: newCursor, end: newCursor }
    setTimeout(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(newCursor, newCursor)
    }, 10)
  }

  // Attach menu actions
  const handleAttachSelect = (key) => {
    if (key === 'media') mediaFileInputRef.current?.click()
    else if (key === 'document') documentFileInputRef.current?.click()
    else if (key === 'audio') audioFileInputRef.current?.click()
    else if (key === 'camera') setShowCamera(true)
    else if (key === 'poll') setShowPollCreator(true)
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setPreviewFile(file)
    setShowEmojiPicker(false)
    setShowAttachMenu(false)
  }

  const handleMediaSend = async ({ file, caption }) => {
    const { url, mediaType } = await chatService.uploadMedia(file)
    const content = JSON.stringify({ url, caption })
    onSend?.({ content, type: mediaType, replyToId: replyingTo?.id || undefined })
    setPreviewFile(null)
    onCancelReply?.()
  }

  const handleDocumentSend = async ({ file }) => {
    const { url, fileName, fileSize } = await chatService.uploadDocument(file)
    const content = JSON.stringify({ url, fileName, fileSize })
    onSend?.({ content, type: 'document', replyToId: replyingTo?.id || undefined })
    setPreviewFile(null)
    onCancelReply?.()
  }

  const handleAudioFileSend = async ({ file }) => {
    const { url } = await chatService.uploadAudioFile(file)
    const content = JSON.stringify({ url, fileName: file.name, fileSize: file.size })
    onSend?.({ content, type: 'audio_file', replyToId: replyingTo?.id || undefined })
    setPreviewFile(null)
    onCancelReply?.()
  }

  const handlePollSend = (content) => {
    onSend?.({ content, type: 'poll', replyToId: replyingTo?.id || undefined })
    onCancelReply?.()
  }

  const handleCameraCapture = (file) => {
    setPreviewFile(file)
  }

  // Route preview send based on file type
  const handlePreviewSend = async ({ file, caption }) => {
    const docExts = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.zip', '.rar']
    const audioExts = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac']
    const ext = '.' + file.name.split('.').pop().toLowerCase()
    if (docExts.includes(ext)) {
      await handleDocumentSend({ file })
    } else if (audioExts.includes(ext)) {
      await handleAudioFileSend({ file })
    } else {
      await handleMediaSend({ file, caption })
    }
  }

  if (previewFile) {
    return (
      <MediaPreview
        file={previewFile}
        onCancel={() => setPreviewFile(null)}
        onSend={handlePreviewSend}
      />
    )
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
    <>
      {showPollCreator && (
        <PollCreator onSend={handlePollSend} onClose={() => setShowPollCreator(false)} />
      )}
      {showCamera && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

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
                  : replyingTo.type === 'document' ? '📄 Document'
                  : replyingTo.type === 'poll' ? '📊 Poll'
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

        {/* Attach menu */}
        {showAttachMenu && (
          <AttachMenu
            onSelect={handleAttachSelect}
            onClose={() => setShowAttachMenu(false)}
          />
        )}

        {/* Hidden file inputs */}
        <input ref={mediaFileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect} className="hidden" />
        <input ref={documentFileInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar" onChange={handleFileSelect} className="hidden" />
        <input ref={audioFileInputRef} type="file" accept="audio/*" onChange={handleFileSelect} className="hidden" />

        {/* Input bar */}
        <div className="min-h-[62px] px-4 py-2 flex items-end gap-3 bg-wa-panel-header">
          {/* Emoji */}
          <button
            ref={emojiBtnRef}
            onClick={() => { setShowEmojiPicker((v) => !v); setShowAttachMenu(false) }}
            className={`p-1.5 transition-colors shrink-0 ${showEmojiPicker ? 'text-wa-green' : 'text-wa-text-secondary hover:text-wa-text'}`}
            title="Emoji"
          >
            <EmojiIcon width={26} height={26} />
          </button>

          {/* Attach (plus) */}
          <button
            onClick={() => { setShowAttachMenu((v) => !v); setShowEmojiPicker(false) }}
            className={`p-1.5 transition-colors shrink-0 ${showAttachMenu ? 'text-wa-green' : 'text-wa-text-secondary hover:text-wa-text'}`}
            title="Attach"
          >
            <PlusIcon />
          </button>

          {/* Textarea */}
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
            <button onClick={submit} className="p-2 text-wa-text-secondary hover:text-wa-text transition-colors shrink-0" title="Send">
              <SendIcon width={24} height={24} />
            </button>
          ) : (
            <button onClick={() => setRecording(true)} className="p-2 text-wa-text-secondary shrink-0" title="Record voice message">
              <MicIcon width={24} height={24} />
            </button>
          )}
        </div>
      </div>
    </>
  )
}
