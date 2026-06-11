import { useState, useRef } from 'react'

function UnderlineInput({ value, onChange, placeholder, maxLength, multiline }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <Tag
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      maxLength={maxLength}
      rows={multiline ? 2 : undefined}
      className="w-full bg-transparent text-wa-text placeholder-wa-text-secondary text-[15px] outline-none resize-none border-b border-wa-text-secondary/30 focus:border-wa-green pb-2 transition-colors"
    />
  )
}

function Toggle({ value, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="relative w-12 h-6 rounded-full transition-colors shrink-0"
      style={{ backgroundColor: value ? 'rgb(var(--c-wa-green))' : 'rgba(255,255,255,0.2)' }}
    >
      <span
        className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
        style={{ left: value ? '26px' : '2px' }}
      />
    </button>
  )
}

export default function PollCreator({ onSend, onClose }) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [allowMultiple, setAllowMultiple] = useState(false)
  const dragSrc = useRef(null)

  const updateOption = (i, val) => setOptions((o) => o.map((v, idx) => (idx === i ? val : v)))
  const addOption = () => { if (options.length < 12) setOptions((o) => [...o, '']) }
  const removeOption = (i) => { if (options.length > 2) setOptions((o) => o.filter((_, idx) => idx !== i)) }

  const valid = question.trim() && options.filter((o) => o.trim()).length >= 2

  const submit = () => {
    if (!valid) return
    const pollData = {
      question: question.trim(),
      options: options.filter((o) => o.trim()),
      votes: {},
      allowMultiple,
    }
    onSend(JSON.stringify(pollData))
    onClose()
  }

  // Drag-to-reorder
  const onDragStart = (i) => { dragSrc.current = i }
  const onDragOver = (e, i) => {
    e.preventDefault()
    if (dragSrc.current === null || dragSrc.current === i) return
    const next = [...options]
    const [moved] = next.splice(dragSrc.current, 1)
    next.splice(i, 0, moved)
    dragSrc.current = i
    setOptions(next)
  }
  const onDragEnd = () => { dragSrc.current = null }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ backgroundColor: '#111b21' }}>
      {/* Header */}
      <div className="flex items-center gap-4 px-4 py-4 shrink-0" style={{ backgroundColor: '#202c33' }}>
        <button onClick={onClose} className="text-wa-text-secondary hover:text-wa-text p-1">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
          </svg>
        </button>
        <h2 className="text-wa-text text-[17px] font-medium flex-1">Create poll</h2>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Question */}
        <div>
          <p className="text-wa-text-secondary text-[13px] mb-3">Question</p>
          <UnderlineInput
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question..."
            maxLength={300}
            multiline
          />
          <p className="text-right text-wa-text-secondary text-[12px] mt-1">{question.length}/300</p>
        </div>

        {/* Options */}
        <div>
          <p className="text-wa-text-secondary text-[13px] mb-3">Options</p>
          <div className="space-y-4">
            {options.map((opt, i) => (
              <div
                key={i}
                className="flex items-center gap-3"
                draggable
                onDragStart={() => onDragStart(i)}
                onDragOver={(e) => onDragOver(e, i)}
                onDragEnd={onDragEnd}
              >
                <div className="flex-1">
                  <UnderlineInput
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder="Add text"
                    maxLength={100}
                  />
                </div>
                {options.length > 2 ? (
                  <button
                    onClick={() => removeOption(i)}
                    className="text-wa-text-secondary hover:text-red-400 p-1 shrink-0"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                    </svg>
                  </button>
                ) : (
                  /* Drag handle placeholder */
                  <span className="text-wa-text-secondary/30 shrink-0 cursor-grab select-none">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <path d="M8 6h2v2H8V6zm0 4h2v2H8v-2zm0 4h2v2H8v-2zm6-8h2v2h-2V6zm0 4h2v2h-2v-2zm0 4h2v2h-2v-2z"/>
                    </svg>
                  </span>
                )}
              </div>
            ))}
          </div>

          {options.length < 12 && (
            <button
              onClick={addOption}
              className="mt-5 flex items-center gap-3 w-full py-2"
            >
              <div className="w-7 h-7 rounded-full border-2 border-wa-green flex items-center justify-center">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" className="text-wa-green">
                  <path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                </svg>
              </div>
              <span className="text-wa-green text-[15px]">Add option</span>
            </button>
          )}
        </div>

        {/* Allow multiple answers */}
        <div
          className="flex items-center justify-between py-3 border-t border-wa-divider"
        >
          <span className="text-wa-text text-[15px]">Allow multiple answers</span>
          <Toggle value={allowMultiple} onChange={setAllowMultiple} />
        </div>
      </div>

      {/* Send button — fixed bottom right */}
      <div className="px-4 pb-6 flex justify-end shrink-0" style={{ backgroundColor: '#111b21' }}>
        <button
          onClick={submit}
          disabled={!valid}
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-opacity disabled:opacity-30"
          style={{ backgroundColor: 'rgb(var(--c-wa-green))' }}
        >
          <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" className="text-white translate-x-0.5">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
