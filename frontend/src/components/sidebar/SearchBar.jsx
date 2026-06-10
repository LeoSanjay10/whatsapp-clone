// [COMPLETE] Chat search input (controlled). Filtering handled by parent.
import { SearchIcon } from '../common/Icons'

export default function SearchBar({ value, onChange }) {
  return (
    <div className="px-3 py-2 bg-wa-panel">
      <div className="flex items-center bg-wa-panel-header rounded-lg px-3">
        <SearchIcon width={18} height={18} className="text-wa-text-secondary shrink-0" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search or start new chat"
          className="w-full bg-transparent text-sm text-wa-text placeholder-wa-text-secondary px-4 py-2 outline-none"
        />
      </div>
    </div>
  )
}
