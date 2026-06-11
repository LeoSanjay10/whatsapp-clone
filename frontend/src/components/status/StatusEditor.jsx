import { useState, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { createStatus } from '../../store/slices/statusSlice'
import { BackIcon, CameraIcon } from '../common/Icons'

const BG_COLORS = [
  '#1f2c33', '#7b2ff7', '#fc58a9', '#fd9d3a', '#20c154', '#e84c4c', '#2195f3',
  '#00bcd4', '#795548', '#607d8b',
]

export default function StatusEditor({ onClose, onCreated }) {
  const dispatch = useDispatch()
  const [mode, setMode] = useState('text') // 'text' | 'media'
  const [text, setText] = useState('')
  const [bgColor, setBgColor] = useState(BG_COLORS[1])
  const [caption, setCaption] = useState('')
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [mediaUrl, setMediaUrl] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [posting, setPosting] = useState(false)
  const fileRef = useRef()

  const handleFileChange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    setMediaFile(f)
    setMediaPreview(URL.createObjectURL(f))
    setMode('media')

    setUploading(true)
    try {
      const { chatService } = await import('../../services/chatService')
      const data = await chatService.uploadMedia(f)
      setMediaUrl(data.url)
    } catch {}
    setUploading(false)
  }

  const handlePost = async () => {
    if (mode === 'text' && !text.trim()) return
    if (mode === 'media' && !mediaUrl) return
    setPosting(true)
    try {
      const isVideo = mediaFile?.type?.startsWith('video')
      await dispatch(createStatus({
        contentType: mode === 'text' ? 'text' : (isVideo ? 'video' : 'image'),
        textContent: mode === 'text' ? text.trim() : undefined,
        bgColor: mode === 'text' ? bgColor : undefined,
        mediaUrl: mode === 'media' ? mediaUrl : undefined,
        caption: mode === 'media' ? caption.trim() || undefined : undefined,
      })).unwrap()
      onCreated?.()
      onClose()
    } catch {}
    setPosting(false)
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-black">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 h-[60px] bg-black/80 z-10">
        <button onClick={onClose} className="text-white/80 hover:text-white">
          <BackIcon width={24} height={24} />
        </button>
        <span className="text-white font-medium flex-1">
          {mode === 'text' ? 'Text status' : 'Add caption'}
        </span>
        <button
          onClick={() => { setMode('text'); setMediaFile(null); setMediaPreview(null); setMediaUrl(null) }}
          className={`text-sm px-3 py-1 rounded-full border transition-colors ${
            mode === 'text'
              ? 'border-wa-green text-wa-green'
              : 'border-white/30 text-white/70 hover:border-white/60'
          }`}
        >
          Text
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className={`text-sm px-3 py-1 rounded-full border transition-colors ${
            mode === 'media'
              ? 'border-wa-green text-wa-green'
              : 'border-white/30 text-white/70 hover:border-white/60'
          }`}
        >
          Media
        </button>
      </header>

      <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileChange} />

      {/* Canvas */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {mode === 'text' ? (
          <div
            className="w-full h-full flex items-center justify-center p-8"
            style={{ backgroundColor: bgColor }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a status"
              maxLength={700}
              className="w-full text-center text-white text-2xl font-medium bg-transparent border-none outline-none resize-none placeholder-white/50 leading-relaxed"
              rows={5}
              autoFocus
            />
          </div>
        ) : mediaPreview ? (
          <div className="w-full h-full relative">
            {mediaFile?.type?.startsWith('video') ? (
              <video src={mediaPreview} className="w-full h-full object-contain" controls={false} autoPlay muted loop />
            ) : (
              <img src={mediaPreview} alt="" className="w-full h-full object-contain" />
            )}
            {uploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center gap-3 text-white/60 hover:text-white/80 transition-colors"
          >
            <CameraIcon width={48} height={48} />
            <span className="text-sm">Tap to add photo or video</span>
          </button>
        )}
      </div>

      {/* Bottom controls */}
      <div className="bg-black/80 px-4 pb-6 pt-3">
        {mode === 'text' && (
          <div className="flex gap-2 mb-3 justify-center flex-wrap">
            {BG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setBgColor(c)}
                style={{ backgroundColor: c }}
                className={`w-7 h-7 rounded-full border-2 transition-all ${
                  bgColor === c ? 'border-white scale-110' : 'border-transparent'
                }`}
              />
            ))}
          </div>
        )}

        {mode === 'media' && (
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption…"
            className="w-full bg-white/10 text-white text-sm px-4 py-2 rounded-full outline-none placeholder-white/40 mb-3"
          />
        )}

        <div className="flex items-center justify-between">
          <button
            onClick={() => fileRef.current?.click()}
            className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <CameraIcon width={22} height={22} />
          </button>

          <button
            onClick={handlePost}
            disabled={posting || uploading || (mode === 'text' ? !text.trim() : !mediaUrl)}
            className="w-14 h-14 rounded-full bg-wa-green flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-wa-green-dark transition-colors"
          >
            {posting ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
