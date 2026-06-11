import { useState, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from './Avatar'
import { BackIcon, CameraIcon, PencilIcon } from './Icons'
import { setUser } from '../../store/slices/authSlice'
import { chatService } from '../../services/chatService'

function EditableField({ label, value, maxLength, onSave, validate }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState('')

  const save = async () => {
    const trimmed = draft.trim()
    if (trimmed === value) { setEditing(false); return }
    if (validate) {
      const err = validate(trimmed)
      if (err) { setError(err); return }
    }
    setError('')
    setEditing(false)
    await onSave(trimmed)
  }

  const startEdit = () => {
    setDraft(value)
    setError('')
    setEditing(true)
  }

  return (
    <div className="px-6 py-4 border-b border-wa-divider">
      <p className="text-xs text-wa-green mb-1">{label}</p>
      {editing ? (
        <div>
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={draft}
              onChange={(e) => { setDraft(e.target.value); setError('') }}
              onBlur={save}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
              maxLength={maxLength}
              className="flex-1 bg-transparent border-b border-wa-green text-wa-text text-sm outline-none pb-1"
            />
            {maxLength && <span className="text-xs text-wa-text-secondary">{draft.length}/{maxLength}</span>}
          </div>
          {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="text-wa-text text-sm flex-1">{value || <span className="text-wa-text-secondary italic">Tap to add</span>}</p>
          <button
            onClick={startEdit}
            className="p-1 text-wa-text-secondary hover:text-wa-text transition-colors flex-shrink-0"
          >
            <PencilIcon width={18} height={18} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function ProfilePanel({ onClose }) {
  const dispatch = useDispatch()
  const user = useSelector((s) => s.auth.user)
  const [uploading, setUploading] = useState(false)
  const [avatarMenu, setAvatarMenu] = useState(false)
  const fileRef = useRef(null)

  const patchUser = async (body) => {
    try {
      const updated = await chatService.updateProfile(body)
      dispatch(setUser({ ...user, ...updated }))
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Update failed'
      alert(msg)
    }
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setAvatarMenu(false)
    try {
      const { url } = await chatService.uploadAvatar(file)
      dispatch(setUser({ ...user, profilePicture: url }))
    } catch {
      alert('Avatar upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleRemovePicture = async () => {
    setAvatarMenu(false)
    try {
      const updated = await chatService.removeAvatar()
      dispatch(setUser({ ...user, profilePicture: updated.profilePicture }))
    } catch {
      alert('Failed to remove photo')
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
        <div className="relative">
          <div
            className="relative cursor-pointer group"
            onClick={() => setAvatarMenu((v) => !v)}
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

          {/* Avatar action menu */}
          {avatarMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setAvatarMenu(false)} />
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 bg-[#233138] rounded-lg shadow-xl min-w-[180px] overflow-hidden">
                <button
                  onClick={() => { setAvatarMenu(false); fileRef.current?.click() }}
                  className="w-full px-4 py-3 text-left text-sm text-wa-text hover:bg-white/10 transition-colors"
                >
                  Change photo
                </button>
                {user?.profilePicture && (
                  <button
                    onClick={handleRemovePicture}
                    className="w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-white/10 transition-colors border-t border-wa-divider"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </>
          )}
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
      <EditableField
        label="Your name"
        value={user?.username || ''}
        maxLength={50}
        validate={(v) => v.length < 3 ? 'Name must be at least 3 characters' : ''}
        onSave={(username) => patchUser({ username })}
      />

      {/* About */}
      <EditableField
        label="About"
        value={user?.about || ''}
        maxLength={139}
        onSave={(about) => patchUser({ about })}
      />

      {/* Email */}
      <EditableField
        label="Email"
        value={user?.email || ''}
        validate={(v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email address'}
        onSave={(email) => patchUser({ email })}
      />
    </div>
  )
}
