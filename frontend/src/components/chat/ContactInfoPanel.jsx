import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import { BackIcon, BellOffIcon, BlockIcon } from '../common/Icons'
import { chatService } from '../../services/chatService'
import { formatTime } from '../../utils/format'

function MediaGrid({ media }) {
  const [lightbox, setLightbox] = useState(null)
  if (!media.length) {
    return <p className="text-wa-text-secondary text-xs text-center py-4">No media shared yet</p>
  }
  return (
    <>
      <div className="grid grid-cols-3 gap-0.5">
        {media.map((m) => {
          let url = m.content || ''
          try {
            if (url.startsWith('{')) url = JSON.parse(url).url || url
          } catch {}
          return (
            <button
              key={m.id}
              onClick={() => setLightbox({ url, type: m.type })}
              className="aspect-square overflow-hidden bg-wa-panel-input"
            >
              {m.type === 'video' ? (
                <div className="w-full h-full relative flex items-center justify-center bg-black">
                  <video src={url} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="white" className="opacity-80">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              ) : (
                <img src={url} alt="" className="w-full h-full object-cover" />
              )}
            </button>
          )
        })}
      </div>
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          {lightbox.type === 'video' ? (
            <video src={lightbox.url} controls autoPlay className="max-w-full max-h-full" onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={lightbox.url} alt="" className="max-w-full max-h-full object-contain" />
          )}
          <button className="absolute top-4 right-4 text-white/80 hover:text-white">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
      )}
    </>
  )
}

function StarredList({ messages }) {
  if (!messages.length) {
    return <p className="text-wa-text-secondary text-xs text-center py-4">No starred messages</p>
  }
  return (
    <div className="divide-y divide-wa-divider">
      {messages.map((m) => {
        let preview = m.content || ''
        if (m.type === 'image') preview = '📷 Photo'
        if (m.type === 'video') preview = '🎥 Video'
        if (m.type === 'voice') preview = '🎤 Voice message'
        return (
          <div key={m.id} className="px-4 py-3 flex gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-wa-text-secondary text-xs mb-0.5">{m.senderName}</p>
              <p className="text-wa-text text-sm truncate">{preview}</p>
            </div>
            <p className="text-wa-text-secondary text-[11px] shrink-0 mt-1">{formatTime(m.createdAt)}</p>
          </div>
        )
      })}
    </div>
  )
}

export default function ContactInfoPanel({ conversation, onClose }) {
  const { title, avatar, online, type, otherUser, members, groupDescription } = conversation
  const [section, setSection] = useState('main') // 'main' | 'media' | 'starred'
  const [media, setMedia] = useState([])
  const [starred, setStarred] = useState([])
  const [loadingMedia, setLoadingMedia] = useState(false)
  const [loadingStarred, setLoadingStarred] = useState(false)

  const blockedIds = useSelector((s) => s.block.blockedIds)
  const isBlocked = otherUser?.id ? blockedIds.includes(String(otherUser.id)) : false

  const openMedia = async () => {
    setSection('media')
    if (media.length) return
    setLoadingMedia(true)
    try { setMedia(await chatService.getConversationMedia(conversation.id)) } catch {}
    setLoadingMedia(false)
  }

  const openStarred = async () => {
    setSection('starred')
    setLoadingStarred(true)
    try { setStarred(await chatService.getStarredMessages(conversation.id)) } catch {}
    setLoadingStarred(false)
  }

  const subtitle = type === 'direct'
    ? (online ? 'Online' : otherUser?.about || 'Hey there! I am using WhatsApp.')
    : groupDescription || ''

  return (
    <div className="w-[340px] border-l border-wa-divider flex flex-col bg-wa-panel h-full overflow-hidden">
      {/* Header */}
      <header className="h-[60px] px-4 flex items-center gap-4 bg-wa-panel-header shrink-0">
        <button onClick={onClose} className="text-wa-text-secondary hover:text-wa-text">
          <BackIcon width={24} height={24} />
        </button>
        <span className="text-wa-text font-medium">
          {type === 'group' ? 'Group info' : 'Contact info'}
        </span>
      </header>

      {section === 'main' && (
        <div className="flex-1 overflow-y-auto">
          {/* Profile hero */}
          <div className="flex flex-col items-center py-8 px-4 bg-wa-panel-header">
            <Avatar name={title} src={avatar} size={120} online={type === 'direct' ? online : false} />
            <h2 className="text-wa-text text-xl font-medium mt-4 text-center">{title}</h2>
            {subtitle && <p className="text-wa-text-secondary text-sm mt-1 text-center max-w-xs">{subtitle}</p>}
            {type === 'direct' && otherUser?.email && (
              <p className="text-wa-text-secondary text-xs mt-1">{otherUser.email}</p>
            )}
          </div>

          {/* Group members */}
          {type === 'group' && members?.length > 0 && (
            <div className="mt-2">
              <p className="px-4 py-2 text-xs text-wa-green uppercase tracking-wide">
                {members.length} participant{members.length !== 1 ? 's' : ''}
              </p>
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 border-b border-wa-divider">
                  <Avatar name={m.username} src={m.profilePicture} size={44} />
                  <div className="flex-1 min-w-0">
                    <p className="text-wa-text text-sm truncate">{m.username}</p>
                    {m.about && <p className="text-wa-text-secondary text-xs truncate">{m.about}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Info buttons */}
          <div className="mt-2 divide-y divide-wa-divider border-t border-wa-divider">
            <button
              onClick={openMedia}
              className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-wa-hover transition-colors"
            >
              <div className="flex items-center gap-3">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" className="text-wa-text-secondary">
                  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                </svg>
                <span className="text-wa-text text-sm">Media, links and docs</span>
              </div>
              <span className="text-wa-text-secondary text-xs">›</span>
            </button>

            <button
              onClick={openStarred}
              className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-wa-hover transition-colors"
            >
              <div className="flex items-center gap-3">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" className="text-wa-text-secondary">
                  <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                </svg>
                <span className="text-wa-text text-sm">Starred messages</span>
              </div>
              <span className="text-wa-text-secondary text-xs">›</span>
            </button>

            {type === 'direct' && (
              <div className="px-5 py-4">
                <div className="flex items-center gap-3">
                  {isBlocked ? (
                    <BlockIcon width={20} height={20} className="text-red-400" />
                  ) : (
                    <BellOffIcon width={20} height={20} className="text-wa-text-secondary" />
                  )}
                  <span className={`text-sm font-medium ${isBlocked ? 'text-red-400' : 'text-wa-text-secondary'}`}>
                    {isBlocked ? `${title} is blocked` : 'Not blocked'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'media' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 bg-wa-panel-header border-b border-wa-divider shrink-0">
            <button onClick={() => setSection('main')} className="text-wa-text-secondary hover:text-wa-text">
              <BackIcon width={20} height={20} />
            </button>
            <span className="text-wa-text text-sm font-medium">Media, links and docs</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingMedia ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-wa-green/40 border-t-wa-green rounded-full animate-spin" />
              </div>
            ) : (
              <MediaGrid media={media} />
            )}
          </div>
        </div>
      )}

      {section === 'starred' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 bg-wa-panel-header border-b border-wa-divider shrink-0">
            <button onClick={() => setSection('main')} className="text-wa-text-secondary hover:text-wa-text">
              <BackIcon width={20} height={20} />
            </button>
            <span className="text-wa-text text-sm font-medium">Starred messages</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingStarred ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-wa-green/40 border-t-wa-green rounded-full animate-spin" />
              </div>
            ) : (
              <StarredList messages={starred} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
