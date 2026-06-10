// [SCAFFOLD] Create-group modal. Layout present; member search, image upload,
// and POST /api/groups wiring are phase-5 TODOs.
import { useState } from 'react'

export default function NewGroupModal({ open, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  if (!open) return null

  const submit = () => {
    if (!name.trim()) return
    // TODO(phase-5): collect selected members, upload group image,
    // call groupService.create({ name, description, memberIds, image }).
    onCreate?.({ name: name.trim(), description: description.trim() })
    onClose?.()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-wa-panel-header w-[420px] max-w-[92vw] rounded-lg p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-wa-text text-lg mb-4">New group</h2>
        <input
          value={name} onChange={(e) => setName(e.target.value)}
          placeholder="Group name"
          className="w-full bg-wa-panel-input text-wa-text rounded px-3 py-2 mb-3 outline-none"
        />
        <textarea
          value={description} onChange={(e) => setDescription(e.target.value)}
          placeholder="Group description (optional)" rows={3}
          className="w-full bg-wa-panel-input text-wa-text rounded px-3 py-2 mb-4 outline-none resize-none"
        />
        {/* TODO(phase-5): member picker list with search + checkboxes */}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-wa-text-secondary">Cancel</button>
          <button onClick={submit} className="px-4 py-2 bg-wa-green text-wa-panel rounded font-medium">Create</button>
        </div>
      </div>
    </div>
  )
}
