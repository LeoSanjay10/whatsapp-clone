import { useState, useEffect, useRef } from 'react'
import { SendIcon } from '../common/Icons'

export default function MediaPreview({ file, onCancel, onSend }) {
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const objectUrl = useRef(URL.createObjectURL(file)).current
  const isVideo = file.type.startsWith('video/')

  useEffect(() => {
    return () => URL.revokeObjectURL(objectUrl)
  }, [objectUrl])

  const handleSend = async () => {
    if (uploading) return
    setUploading(true)
    try {
      await onSend({ file, caption })
    } catch {
      setUploading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#111b21] flex flex-col">
      {/* Header */}
      <div className="flex items-center px-4 py-3 bg-wa-panel-header border-b border-wa-divider shrink-0">
        <button
          onClick={onCancel}
          className="text-wa-text-secondary hover:text-wa-text mr-4 text-xl leading-none"
          disabled={uploading}
        >
          ✕
        </button>
        <span className="text-wa-text font-medium">
          {isVideo ? 'Send video' : 'Send photo'}
        </span>
      </div>

      {/* Preview area */}
      <div className="flex-1 flex items-center justify-center overflow-hidden p-6">
        {isVideo ? (
          <video
            src={objectUrl}
            controls
            className="max-w-full max-h-full rounded-lg shadow-xl"
          />
        ) : (
          <img
            src={objectUrl}
            alt=""
            className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
          />
        )}
      </div>

      {/* Caption + send bar */}
      <div className="px-4 py-3 bg-wa-panel-header border-t border-wa-divider flex items-center gap-3 shrink-0">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a caption…"
          disabled={uploading}
          autoFocus
          className="flex-1 bg-wa-panel-input text-wa-text text-[15px] rounded-full px-4 py-2 outline-none placeholder-wa-text-secondary disabled:opacity-50"
        />
        <button
          onClick={handleSend}
          disabled={uploading}
          className="w-11 h-11 rounded-full bg-wa-green flex items-center justify-center shrink-0 disabled:opacity-50 hover:bg-wa-green/90 transition-colors"
        >
          {uploading ? (
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <SendIcon width={20} height={20} className="text-white" />
          )}
        </button>
      </div>
    </div>
  )
}
