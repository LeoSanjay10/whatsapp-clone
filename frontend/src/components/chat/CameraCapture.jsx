import { useEffect, useRef, useState } from 'react'

export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)
  const [captured, setCaptured] = useState(null) // dataURL

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((stream) => {
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadedmetadata = () => setReady(true)
        }
      })
      .catch(() => setError('Camera access denied. Please allow camera permission.'))

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const capture = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    setCaptured(canvas.toDataURL('image/jpeg', 0.9))
  }

  const retake = () => setCaptured(null)

  const send = () => {
    if (!captured) return
    // Convert dataURL to File
    const arr = captured.split(',')
    const mime = arr[0].match(/:(.*?);/)[1]
    const bstr = atob(arr[1])
    let n = bstr.length
    const u8arr = new Uint8Array(n)
    while (n--) u8arr[n] = bstr.charCodeAt(n)
    const file = new File([u8arr], `camera_${Date.now()}.jpg`, { type: mime })
    onCapture(file)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
      {/* Close */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/80 hover:text-white p-2 z-10"
      >
        <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </button>

      {error ? (
        <p className="text-white text-sm px-6 text-center">{error}</p>
      ) : captured ? (
        /* Preview captured photo */
        <div className="flex flex-col items-center gap-6 w-full max-w-lg px-4">
          <img src={captured} alt="Captured" className="rounded-lg max-h-[60vh] object-contain" />
          <div className="flex gap-4">
            <button
              onClick={retake}
              className="px-5 py-2.5 rounded-full border border-white/40 text-white text-sm"
            >
              Retake
            </button>
            <button
              onClick={send}
              className="px-6 py-2.5 rounded-full bg-wa-green text-white text-sm font-medium"
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        /* Live camera view */
        <div className="flex flex-col items-center gap-6 w-full">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-[70vh] rounded-lg"
            style={{ transform: 'scaleX(-1)' }}
          />
          <button
            onClick={capture}
            disabled={!ready}
            className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-40"
          >
            <span className="w-12 h-12 rounded-full bg-white block" />
          </button>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
