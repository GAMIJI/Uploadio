import React, { useEffect, useRef, useState } from 'react'
import { Camera, X, RotateCcw, Loader2, RefreshCw } from 'lucide-react'

const CameraModal = ({ isOpen, onClose, onCapture }) => {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [facingMode, setFacingMode] = useState('user')
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!isOpen) return

    let cancelled = false
    setStatus('loading')
    setErrorMsg('')

    const startCamera = async () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop())
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API not supported in this browser.')
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        setStatus('ready')
      } catch (err) {
        if (!cancelled) {
          setStatus('error')
          setErrorMsg(
            err?.name === 'NotAllowedError'
              ? 'Camera permission denied. Allow camera access or pick a photo instead.'
              : 'Could not open camera on this device. You can use the file button below.'
          )
        }
      }
    }

    startCamera()

    return () => {
      cancelled = true
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [isOpen, facingMode])

  if (!isOpen) return null

  const handleCapture = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `uploadio-selfie-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        const preview = URL.createObjectURL(file)
        onCapture({ file, preview })
        onClose()
      },
      'image/jpeg',
      0.95
    )
  }

  const handleFallbackInput = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    onCapture({ file, preview: URL.createObjectURL(file) })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Take a photo with camera"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-extrabold text-gray-900">Take Photo / Selfie</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative bg-slate-950 aspect-[4/3] flex items-center justify-center overflow-hidden">
          {status === 'loading' && (
            <div className="flex flex-col items-center gap-2 text-white/80">
              <Loader2 className="w-7 h-7 animate-spin" />
              <span className="text-xs font-semibold">Starting camera...</span>
            </div>
          )}

          {status === 'error' && (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs font-medium text-rose-200 leading-relaxed">{errorMsg}</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-gray-900 text-xs font-bold cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                <span>Use Device Camera / Gallery</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handleFallbackInput}
                  className="hidden"
                />
              </label>
            </div>
          )}

          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''} ${
              status === 'ready' ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Subtle Face Alignment Guide */}
          {status === 'ready' && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-44 h-56 rounded-[50%] border-2 border-dashed border-white/65 shadow-[0_0_0_999px_rgba(15,23,42,0.28)]" />
            </div>
          )}
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3 bg-white">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
            className="px-3.5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Flip</span>
          </button>

          <button
            type="button"
            onClick={handleCapture}
            disabled={status !== 'ready'}
            className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-95 text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <Camera className="w-4 h-4" />
            <span>Capture Photo</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default CameraModal
