import { useState, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from './Avatar'
import { BackIcon, CameraIcon, PencilIcon } from './Icons'
import { setUser } from '../../store/slices/authSlice'
import { chatService } from '../../services/chatService'

export default function ProfilePanel({ onClose }) {
  const dispatch = useDispatch()
  const user = useSelector((s) => s.auth.user)
  const [about, setAbout] = useState(user?.about || '')
  const [editingAbout, setEditingAbout] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await chatService.uploadAvatar(file)
      dispatch(setUser({ ...user, profilePicture: url }))
    } catch (err) {
      console.error('Avatar upload failed', err)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const saveAbout = async () => {
    setEditingAbout(false)
    try {
      const updated = await chatService.updateProfile({ about })
      dispatch(setUser({ ...user, about: updated.about }))
    } catch (err) {
      console.error('Profile update failed', err)
    }
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-wa-panel">
      <header className="h-[60px] px-4 flex items-center gap-4 bg-wa-panel-header">
        <button
          onClick={onClose}
          className="p-1 text-wa-text-secondary hover:text-wa-text transition-colors"
          title="Back"
        >
          <BackIcon width={24} height={24} />
        </button>
        <span className="text-wa-text font-medium text-base">Profile</span>
      </header>

      {/* Avatar section */}
      <div className="flex flex-col items-center py-8 bg-wa-panel-header border-b border-wa-divider">
        <div
          className="relative cursor-pointer group"
          onClick={() => fileRef.current?.click()}
          title="Change photo"
        >
          <Avatar name={user?.username} src={user?.profilePicture} size={120} />
          <div className="absolute inset-0 rounded-full bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            {uploading ? (
              <div className="w-8 h-8 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <CameraIcon width={30} height={30} className="text-white" />
                <span className="text-white text-[10px] mt-1 font-medium uppercase tracking-wide text-center px-1">
                  Change photo
                </span>
              </>
            )}
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Name */}
      <div className="px-6 py-4 border-b border-wa-divider">
        <p className="text-xs text-wa-green mb-1">Your name</p>
        <p className="text-wa-text text-base">{user?.username}</p>
      </div>

      {/* About */}
      <div className="px-6 py-4 border-b border-wa-divider">
        <p className="text-xs text-wa-green mb-1">About</p>
        {editingAbout ? (
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              onBlur={saveAbout}
              onKeyDown={(e) => { if (e.key === 'Enter') saveAbout() }}
              maxLength={139}
              className="flex-1 bg-transparent border-b border-wa-green text-wa-text text-sm outline-none pb-1"
            />
            <span className="text-xs text-wa-text-secondary">{about.length}/139</span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <p className="text-wa-text text-sm flex-1">{about || <span className="text-wa-text-secondary italic">Tap to add about</span>}</p>
            <button
              onClick={() => setEditingAbout(true)}
              className="p-1 text-wa-text-secondary hover:text-wa-text transition-colors flex-shrink-0"
            >
              <PencilIcon width={18} height={18} />
            </button>
          </div>
        )}
      </div>

      {/* Email */}
      <div className="px-6 py-4 border-b border-wa-divider">
        <p className="text-xs text-wa-green mb-1">Email</p>
        <p className="text-wa-text text-sm">{user?.email}</p>
      </div>
    </div>
  )
}
