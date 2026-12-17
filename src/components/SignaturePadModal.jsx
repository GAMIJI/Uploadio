import React, { useEffect, useRef, useState } from 'react'
import { X, Undo2, RotateCcw, Check, PenTool } from 'lucide-react'

const INK_COLORS = [
  { id: 'black', label: 'Ink Black', hex: '#0f172a' },
  { id: 'blue', label: 'Pen Blue', hex: '#1d4ed8' },
  { id: 'navy', label: 'Deep Navy', hex: '#1e3a8a' },
]

const SignaturePadModal = ({ isOpen, onClose, onComplete }) => {
  const canvasRef = useRef(null)
  const isDrawingRef = useRef(false)
  const strokesRef = useRef([]) // array of stroke point arrays [{ x, y, color, width }]
  const currentStrokeRef = useRef(null)

  const [inkColor, setInkColor] = useState('#0f172a')
  const [lineWidth, setLineWidth] = useState(4)
  const [hasInk, setHasInk] = useState(false)

  const redrawCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Subtle baseline guide on screen (won't be exported!)
    strokesRef.current.forEach((stroke) => {
      if (!stroke.points.length) return
      ctx.save()
      ctx.strokeStyle = stroke.color
      ctx.lineWidth = stroke.width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1]
        const curr = stroke.points[i]
        const mx = (prev.x + curr.x) / 2
        const my = (prev.y + curr.y) / 2
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my)
      }
      const last = stroke.points[stroke.points.length - 1]
      ctx.lineTo(last.x, last.y)
      ctx.stroke()
      ctx.restore()
    })
    setHasInk(strokesRef.current.length > 0)
  }

  useEffect(() => {
    if (!isOpen) return
    strokesRef.current = []
    setHasInk(false)
    requestAnimationFrame(redrawCanvas)
  }, [isOpen])

  if (!isOpen) return null

  const getPoint = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const handleStart = (e) => {
    e.preventDefault()
    isDrawingRef.current = true
    const pt = getPoint(e)
    const stroke = { color: inkColor, width: lineWidth * 2, points: [pt] }
    currentStrokeRef.current = stroke
    strokesRef.current = [...strokesRef.current, stroke]
    redrawCanvas()
  }

  const handleMove = (e) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return
    e.preventDefault()
    currentStrokeRef.current.points.push(getPoint(e))
    redrawCanvas()
  }

  const handleEnd = () => {
    isDrawingRef.current = false
    currentStrokeRef.current = null
  }

  const handleUndo = () => {
    if (!strokesRef.current.length) return
    strokesRef.current = strokesRef.current.slice(0, -1)
    redrawCanvas()
  }

  const handleClear = () => {
    strokesRef.current = []
    redrawCanvas()
  }

  const handleFinish = () => {
    const canvas = canvasRef.current
    if (!canvas || !hasInk) return
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `uploadio-signature-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        const preview = URL.createObjectURL(file)
        onComplete({ file, preview })
        onClose()
      },
      'image/jpeg',
      0.96
    )
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Draw Digital Signature"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-extrabold text-gray-900">Draw Your Signature</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close signature pad"
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-slate-50/70">
          <div className="relative rounded-2xl border-2 border-dashed border-gray-300 bg-white overflow-hidden shadow-inner">
            <canvas
              ref={canvasRef}
              width={1000}
              height={400}
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
              className="w-full h-48 sm:h-56 block cursor-crosshair touch-none"
            />
            {!hasInk && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">
                  Sign here with mouse or finger
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setInkColor(c.hex)}
                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                    inkColor === c.hex
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-gray-500">Pen</span>
              <input
                type="range"
                min={2}
                max={8}
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
                className="w-20 accent-blue-600"
              />
            </div>
          </div>
        </div>

        <div className="px-4 py-3.5 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!hasInk}
              className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!hasInk}
              className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            disabled={!hasInk}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            <span>Use Signature</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default SignaturePadModal
