import { useState } from 'react'

function parseContent(content) {
  if (!content) return { url: '', caption: '' }
  if (content.startsWith('{')) {
    try {
      const p = JSON.parse(content)
      return { url: p.url || '', caption: p.caption || '' }
    } catch {
      // fall through
    }
  }
  return { url: content, caption: '' }
}

export default function MediaMessage({ message }) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const { url, caption } = parseContent(message.content)

  if (message.type === 'video') {
    return (
      <div className="max-w-[280px]">
        <video
          src={url}
          controls
          className="rounded-lg w-full max-h-60 object-cover block"
        />
        {caption && (
          <p className="text-[14.2px] text-wa-text mt-1 break-words whitespace-pre-wrap">{caption}</p>
        )}
      </div>
    )
  }

  return (
    <>
      <div
        className="max-w-[280px] cursor-pointer"
        onClick={() => setLightboxOpen(true)}
      >
        <img
          src={url}
          alt=""
          className="rounded-lg w-full max-h-80 object-cover block"
        />
        {caption && (
          <p className="text-[14.2px] text-wa-text mt-1 break-words whitespace-pre-wrap">{caption}</p>
        )}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxOpen(false)}
        >
          <img
            src={url}
            alt=""
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="absolute top-4 right-4 text-white text-2xl w-10 h-10 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60"
            onClick={() => setLightboxOpen(false)}
          >
            ✕
          </button>
        </div>
      )}
    </>
  )
}
