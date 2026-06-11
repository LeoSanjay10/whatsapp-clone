import { useState, useEffect, useRef } from 'react'
import { SendIcon } from '../common/Icons'

const DOC_EXTS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.zip', '.rar'])
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac'])

function getFileCategory(file) {
  if (file.type.startsWith('video/')) return 'video'
  if (file.type.startsWith('image/')) return 'image'
  if (file.type.startsWith('audio/')) return 'audio'
  const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
  if (AUDIO_EXTS.has(ext)) return 'audio'
  if (DOC_EXTS.has(ext)) return 'document'
  // fallback: treat as image if browser can render it
  if (file.type.startsWith('image/')) return 'image'
  return 'document'
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB'
  return bytes + ' B'
}

const TITLE_MAP = { image: 'Send photo', video: 'Send video', audio: 'Send audio', document: 'Send document' }

const DOC_ICON_COLORS = {
  '.pdf': '#e53935', '.doc': '#1565c0', '.docx': '#1565c0',
  '.xls': '#2e7d32', '.xlsx': '#2e7d32',
  '.ppt': '#e64a19', '.pptx': '#e64a19',
  '.zip': '#6d4c41', '.rar': '#6d4c41',
  '.txt': '#546e7a', '.csv': '#00695c',
}

function DocIcon({ ext }) {
  const color = DOC_ICON_COLORS[ext] || '#5157AE'
  const label = ext.replace('.', '').toUpperCase().slice(0, 4)
  return (
    <div className="w-24 h-24 rounded-2xl flex flex-col items-center justify-center shadow-xl" style={{ backgroundColor: color }}>
      <svg viewBox="0 0 24 24" width="36" height="36" fill="white">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z" />
      </svg>
      <span className="text-white text-[10px] font-bold mt-1">{label}</span>
    </div>
  )
}

export default function MediaPreview({ file, onCancel, onSend }) {
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [objectUrl, setObjectUrl] = useState('')
  const category = getFileCategory(file)
  const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()

  // Create blob URL inside effect so React Strict Mode double-invocation
  // doesn't revoke the URL before the component renders.
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setObjectUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const handleSend = async () => {
    if (uploading) return
    setUploading(true)
    setError('')
    try {
      await onSend({ file, caption })
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Upload failed. Please try again.')
      setUploading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const showCaption = category === 'image' || category === 'video'
  const mediaReady = objectUrl !== ''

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
        <span className="text-wa-text font-medium">{TITLE_MAP[category]}</span>
      </div>

      {/* Preview area */}
      <div className="flex-1 flex flex-col items-center justify-center overflow-hidden p-6 gap-4">
        {!mediaReady && (category === 'image' || category === 'video') && (
          <div className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        )}

        {mediaReady && category === 'video' && (
          <video
            src={objectUrl}
            controls
            className="max-w-full max-h-full rounded-lg shadow-xl"
          />
        )}

        {mediaReady && category === 'image' && (
          <img
            src={objectUrl}
            alt=""
            className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
          />
        )}

        {category === 'audio' && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-24 h-24 rounded-full bg-[#202c33] flex items-center justify-center shadow-xl">
              <svg viewBox="0 0 24 24" width="44" height="44" fill="#00a884">
                <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
              </svg>
            </div>
            <p className="text-wa-text text-sm font-medium text-center max-w-xs truncate">{file.name}</p>
            <p className="text-wa-text-secondary text-xs">{formatSize(file.size)}</p>
            {mediaReady && <audio src={objectUrl} controls className="mt-2 w-72" />}
          </div>
        )}

        {category === 'document' && (
          <div className="flex flex-col items-center gap-4">
            <DocIcon ext={ext} />
            <p className="text-wa-text text-sm font-medium text-center max-w-xs break-all">{file.name}</p>
            <p className="text-wa-text-secondary text-xs">{formatSize(file.size)}</p>
          </div>
        )}

        {error && (
          <p className="text-red-400 text-sm mt-2 text-center px-4">{error}</p>
        )}
      </div>

      {/* Bottom bar */}
      <div className="px-4 py-3 bg-wa-panel-header border-t border-wa-divider flex items-center gap-3 shrink-0">
        {showCaption ? (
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
        ) : (
          <div className="flex-1 text-wa-text-secondary text-sm px-2">
            {uploading ? 'Uploading…' : 'Ready to send'}
          </div>
        )}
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
