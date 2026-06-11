import { useEffect, useRef } from 'react'

const ITEMS = [
  {
    key: 'document',
    label: 'Document',
    bg: '#5157AE',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z" />
      </svg>
    ),
  },
  {
    key: 'media',
    label: 'Photos & videos',
    bg: '#0063CB',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.9 13.98l2.1 2.53 3.1-3.99c.2-.26.6-.26.8.01l3.51 4.68c.25.33.01.8-.4.8H6.02c-.42 0-.65-.48-.39-.81L8.12 14c.19-.26.57-.27.78-.02z" />
      </svg>
    ),
  },
  {
    key: 'camera',
    label: 'Camera',
    bg: '#D3396D',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4z" />
        <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
      </svg>
    ),
  },
  {
    key: 'audio',
    label: 'Audio',
    bg: '#E07819',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
      </svg>
    ),
  },
  {
    key: 'poll',
    label: 'Poll',
    bg: '#1F7A60',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4zm2 2H5V5h14v14zm0-16H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
      </svg>
    ),
  },
]

export default function AttachMenu({ onSelect, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute bottom-full left-2 mb-2 z-40 rounded-xl overflow-hidden shadow-2xl"
      style={{ backgroundColor: '#1f2c33', minWidth: 200 }}
    >
      {ITEMS.map((item, idx) => (
        <button
          key={item.key}
          onClick={() => { onSelect(item.key); onClose() }}
          className="w-full flex items-center gap-4 px-5 py-3.5 text-left hover:bg-white/5 transition-colors"
          style={{ borderBottom: idx < ITEMS.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}
        >
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: item.bg }}
          >
            {item.icon}
          </span>
          <span className="text-[15px] text-wa-text">{item.label}</span>
        </button>
      ))}
    </div>
  )
}
