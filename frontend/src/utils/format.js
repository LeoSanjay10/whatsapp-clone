// Normalize bare ISO strings (no timezone) to UTC before parsing.
// FastAPI/Pydantic serializes naive datetimes without 'Z'; JS interprets them
// as local time without it, which causes wrong times for REST-fetched messages.
function toUtc(iso) {
  if (!iso) return ''
  return /Z$|[+-]\d{2}:\d{2}$/.test(iso) ? iso : iso + 'Z'
}

export function formatTime(iso) {
  if (!iso) return ''
  return new Date(toUtc(iso)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function formatDateDivider(iso) {
  const d = new Date(toUtc(iso))
  const today = new Date()
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })
}

export function initials(name = '') {
  return name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
}

export function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
