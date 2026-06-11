import { initials } from '../../utils/format'

// statusRing: null | 'unseen' | 'seen'
export default function Avatar({ name = '', src = null, size = 49, online = false, statusRing = null }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {src ? (
        <img src={src} alt={name} className="w-full h-full rounded-full object-cover" />
      ) : (
        <div
          className="w-full h-full rounded-full bg-wa-panel-input flex items-center justify-center text-wa-text-secondary font-medium"
          style={{ fontSize: size * 0.4 }}
        >
          {initials(name) || (
            <svg viewBox="0 0 212 212" width="60%" height="60%" fill="#6a7c85">
              <path d="M106.251.5C164.653.5 212 47.846 212 106.25S164.653 212 106.25 212 .5 164.654.5 106.25 47.846.5 106.251.5z" opacity=".1" />
              <path d="M173.561 171.615c-.601-.915-1.287-1.907-2.065-2.955-.777-1.049-1.645-2.155-2.608-3.299-.964-1.144-1.999-2.314-3.13-3.49-1.13-1.175-2.355-2.349-3.683-3.508-1.328-1.158-2.762-2.302-4.297-3.417-1.535-1.115-3.176-2.196-4.925-3.227-1.748-1.03-3.602-2.013-5.555-2.932-1.953-.92-4.01-1.778-6.158-2.563l-.484-.181c-.484-.18-.95-.358-1.379-.531a82.81 82.81 0 0 0-2.32-.876c-.66-.24-1.27-.456-1.838-.652-.567-.196-1.094-.374-1.582-.535-.487-.16-.94-.305-1.36-.435a92.46 92.46 0 0 0-1.34-.4l-.296-.085c-.435-.122-.842-.232-1.224-.33a82.91 82.91 0 0 0-1.477-.36c-.444-.1-.866-.193-1.266-.277a76.49 76.49 0 0 0-1.184-.235c-.379-.07-.741-.135-1.087-.193a73.34 73.34 0 0 0-1.06-.166 81.39 81.39 0 0 0-1.005-.137 65.36 65.36 0 0 0-.946-.108 71.04 71.04 0 0 0-.882-.08 57.5 57.5 0 0 0-1.564-.115 66.5 66.5 0 0 0-.71-.034c-.421-.016-.819-.027-1.187-.034a55.6 55.6 0 0 0-1.04-.008c-.317.003-.6.011-.844.022z" fill="#6a7c85" />
            </svg>
          )}
        </div>
      )}

      {/* Status ring */}
      {statusRing && (
        <div
          className={`absolute inset-0 rounded-full pointer-events-none ${
            statusRing === 'unseen'
              ? 'ring-[2.5px] ring-wa-green'
              : 'ring-[2px] ring-wa-text-secondary/40'
          }`}
        />
      )}

      {/* Online dot */}
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-wa-green rounded-full border-2 border-wa-panel" />
      )}
    </div>
  )
}
