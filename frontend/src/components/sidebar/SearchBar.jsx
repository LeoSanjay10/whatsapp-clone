import { SearchIcon } from '../common/Icons'

export default function SearchBar({ value, onChange }) {
  return (
    <div className="px-2 py-2 bg-wa-panel shrink-0">
      <div className="flex items-center gap-2 bg-wa-panel-input rounded-lg px-3 h-[35px]">
        <SearchIcon width={16} height={16} className="text-wa-text-secondary shrink-0" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search or start new chat"
          className="flex-1 bg-transparent text-[14px] text-wa-text placeholder-wa-text-secondary/70 outline-none"
        />
        {value && (
          <button
            onClick={() => onChange('')}
            className="text-wa-text-secondary hover:text-wa-text text-lg leading-none"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}
