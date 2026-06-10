// [COMPLETE] Three-dot typing animation bubble.
export default function TypingIndicator() {
  return (
    <div className="flex px-[5%] mb-1 justify-start">
      <div className="bg-wa-incoming rounded-lg px-3 py-3 flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 bg-wa-text-secondary rounded-full animate-typing-dot"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  )
}
