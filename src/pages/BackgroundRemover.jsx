import React, { useState, useRef, useEffect, useCallback, memo } from 'react'
import {
  Download, RotateCcw, Sparkles, Wand2, CheckCircle, Image as ImageIcon,
  Palette, Eraser, Undo2, Check, Zap, Layers, HelpCircle, Copy,
  SplitSquareHorizontal, Loader2, Shield, ArrowRight
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { useToolIntegration } from '../utils/useToolIntegration'
import PostActionBar from '../components/common/PostActionBar'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'

const SOLID_BACKDROPS = [
  { id: 'transparent', type: 'transparent', value: 'transparent', label: 'Transparent' },
  { id: 'white', type: 'solid', value: '#FFFFFF', label: 'White' },
  { id: 'gray', type: 'solid', value: '#F3F4F6', label: 'Soft Gray' },
  { id: 'slate', type: 'solid', value: '#0F172A', label: 'Dark Slate' },
  { id: 'blue', type: 'solid', value: '#2563EB', label: 'Studio Blue' },
  { id: 'pink', type: 'solid', value: '#EC4899', label: 'Pop Pink' },
]

const GRADIENT_BACKDROPS = [
  { id: 'grad-aurora', type: 'gradient', colors: ['#6366F1', '#EC4899'], label: 'Aurora' },
  { id: 'grad-ocean', type: 'gradient', colors: ['#06B6D4', '#3B82F6'], label: 'Ocean' },
  { id: 'grad-sunset', type: 'gradient', colors: ['#F97316', '#E11D48'], label: 'Sunset' },
  { id: 'grad-soft', type: 'gradient', colors: ['#F1F5F9', '#E0E7FF'], label: 'Studio Mist' },
]

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = src
  })

const BackgroundRemover = () => {
  const [originalImage, setOriginalImage] = useState(null)
  const [processedImage, setProcessedImage] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)

  // View & Backdrop State
  const [activeView, setActiveView] = useState('removed') // 'removed' | 'split' | 'original'
  const [splitPos, setSplitPos] = useState(50)
  const [backdrop, setBackdrop] = useState(SOLID_BACKDROPS[0])
  const [customColor, setCustomColor] = useState('#7C3AED')

  // Manual Touch-up Eraser State
  const [isEraserMode, setIsEraserMode] = useState(false)
  const [eraserSize, setEraserSize] = useState(22)
  const [isErasing, setIsErasing] = useState(false)
  const [eraserHistory, setEraserHistory] = useState([])

  const eraserCanvasRef = useRef(null)
  const lastPosRef = useRef({ x: 0, y: 0 })
  const hasErasedRef = useRef(false)
  const eraserRafRef = useRef(null)
  const splitContainerRef = useRef(null)
  const isDraggingSplitRef = useRef(false)
  const progressTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current)
      if (eraserRafRef.current) cancelAnimationFrame(eraserRafRef.current)
    }
  }, [])

  // --- AI BACKGROUND REMOVAL ENGINE ---

  const runRemoval = useCallback(async (previewUrl) => {
    if (!previewUrl) return
    setIsProcessing(true)
    setProgress(12)

    if (progressTimerRef.current) clearInterval(progressTimerRef.current)
    let sim = 12
    progressTimerRef.current = setInterval(() => {
      sim = Math.min(92, sim + Math.random() * 7 + 2)
      setProgress(sim)
    }, 110)

    try {
      const img = await loadImage(previewUrl)
      const { removeBackground } = await import('../services/backgroundRemoval')
      const result = await removeBackground(img, 'auto', (p) => {
        setProgress(Math.max(sim, Math.min(97, Math.round(p * 100))))
      })
      if (!result) throw new Error('Empty AI cutout result')

      setProcessedImage(result)
      setEraserHistory([result])
      setActiveView('removed')
      setProgress(100)
      toast.success('Background removed cleanly!', { icon: '✨' })
    } catch (error) {
      console.error('Background removal error:', error)
      setActiveView('original')
      toast.error('Background removal failed. Please try another photo.')
    } finally {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current)
      setIsProcessing(false)
    }
  }, [])

  const handleImageUpload = useCallback(
    (image) => {
      if (!image?.preview) return
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
      setOriginalImage(image)
      setProcessedImage(null)
      setBackdrop(SOLID_BACKDROPS[0])
      setIsEraserMode(false)
      setEraserHistory([])
      setActiveView('original')
      // Immediately start AI cutout on upload for zero-click speed
      runRemoval(image.preview)
    },
    [originalImage, runRemoval]
  )

  const handleUseSample = useCallback(
    (sampleUrl) => {
      handleImageUpload({ preview: sampleUrl, name: 'sample-portrait.webp' })
    },
    [handleImageUpload]
  )

  useToolIntegration(Boolean(originalImage), handleImageUpload)

  const resetAll = useCallback(() => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current)
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    setProcessedImage(null)
    setIsProcessing(false)
    setIsEraserMode(false)
    setEraserHistory([])
    setBackdrop(SOLID_BACKDROPS[0])
    setActiveView('removed')
  }, [originalImage])

  // --- SPLIT SLIDER ---

  const updateSplitFromClientX = useCallback((clientX) => {
    const el = splitContainerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPos(Math.min(96, Math.max(4, pct)))
  }, [])

  useEffect(() => {
    const onMove = (e) => {
      if (!isDraggingSplitRef.current) return
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      updateSplitFromClientX(clientX)
    }
    const onUp = () => {
      isDraggingSplitRef.current = false
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchend', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchend', onUp)
    }
  }, [updateSplitFromClientX])

  // --- MANUAL ERASER CANVAS ---

  useEffect(() => {
    if (!isEraserMode || !eraserCanvasRef.current || !processedImage) return
    const canvas = eraserCanvasRef.current
    const ctx = canvas.getContext('2d')
    loadImage(processedImage).then((img) => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      hasErasedRef.current = false
    })
  }, [isEraserMode])

  const getEraserPos = useCallback((e) => {
    const canvas = eraserCanvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const cx = e.touches ? e.touches[0].clientX : e.clientX
    const cy = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: ((cx - rect.left) * canvas.width) / rect.width,
      y: ((cy - rect.top) * canvas.height) / rect.height,
    }
  }, [])

  const strokeErase = useCallback(
    (x1, y1, x2, y2) => {
      const canvas = eraserCanvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      const scaleFactor = Math.max(1, canvas.width / 500)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.lineWidth = eraserSize * scaleFactor
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    },
    [eraserSize]
  )

  const handleEraserStart = useCallback(
    (e) => {
      if (!isEraserMode) return
      e.preventDefault()
      setIsErasing(true)
      hasErasedRef.current = true
      const pos = getEraserPos(e)
      lastPosRef.current = pos
      strokeErase(pos.x, pos.y, pos.x, pos.y)
    },
    [isEraserMode, getEraserPos, strokeErase]
  )

  const handleEraserMove = useCallback(
    (e) => {
      if (!isErasing || !isEraserMode) return
      e.preventDefault()
      hasErasedRef.current = true
      const pos = getEraserPos(e)
      if (eraserRafRef.current) cancelAnimationFrame(eraserRafRef.current)
      eraserRafRef.current = requestAnimationFrame(() => {
        strokeErase(lastPosRef.current.x, lastPosRef.current.y, pos.x, pos.y)
        lastPosRef.current = pos
      })
    },
    [isErasing, isEraserMode, getEraserPos, strokeErase]
  )

  const handleEraserEnd = useCallback(() => {
    if (!isErasing) return
    setIsErasing(false)
    if (hasErasedRef.current && eraserCanvasRef.current) {
      const updated = eraserCanvasRef.current.toDataURL('image/png')
      setProcessedImage(updated)
      setEraserHistory((prev) => [...prev, updated])
      hasErasedRef.current = false
    }
  }, [isErasing])

  const undoEraser = useCallback(() => {
    if (eraserHistory.length <= 1) return
    const next = eraserHistory.slice(0, -1)
    const prevUrl = next[next.length - 1]
    setEraserHistory(next)
    setProcessedImage(prevUrl)
    if (eraserCanvasRef.current) {
      const canvas = eraserCanvasRef.current
      const ctx = canvas.getContext('2d')
      loadImage(prevUrl).then((img) => {
        ctx.globalCompositeOperation = 'source-over'
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0)
      })
    }
  }, [eraserHistory])

  // --- EXPORT CANVAS COMPOSITOR ---

  const renderExportCanvas = useCallback(
    async (format = 'png') => {
      const img = await loadImage(processedImage)
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')

      if (backdrop.type === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
        grad.addColorStop(0, backdrop.colors[0])
        grad.addColorStop(1, backdrop.colors[1])
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (backdrop.type === 'solid') {
        ctx.fillStyle = backdrop.value
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (format === 'jpg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }

      ctx.drawImage(img, 0, 0)
      return canvas
    },
    [processedImage, backdrop]
  )

  const handleDownload = useCallback(
    async (format = 'png') => {
      if (!processedImage) return
      const toastId = toast.loading(`Preparing ${format.toUpperCase()}...`)
      try {
        const canvas = await renderExportCanvas(format)
        const mime = format === 'jpg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
        const dataUrl = canvas.toDataURL(mime, format === 'png' ? 1.0 : 0.95)
        const link = document.createElement('a')
        link.download = `uploadio-cutout-${Date.now()}.${format}`
        link.href = dataUrl
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        trackEvent('photo_downloaded', { tool: 'background_remover', format })
        toast.success(`Downloaded ${format.toUpperCase()}!`, { id: toastId, icon: '🎉' })
      } catch {
        toast.error('Export failed. Please try again.', { id: toastId })
      }
    },
    [processedImage, renderExportCanvas]
  )

  const handleCopyToClipboard = useCallback(async () => {
    if (!processedImage || !navigator.clipboard?.write) {
      toast.error('Clipboard copy is not supported in this browser.')
      return
    }
    try {
      const canvas = await renderExportCanvas('png')
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) throw new Error('Failed to create PNG blob')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Copied cutout image to clipboard!', { icon: '📋' })
    } catch {
      toast.error('Could not copy to clipboard.')
    }
  }, [processedImage, renderExportCanvas])

  // Preview stage CSS background
  const previewBackdropStyle = (() => {
    if (isEraserMode || activeView === 'original' || !processedImage || backdrop.type === 'transparent') {
      return undefined
    }
    if (backdrop.type === 'gradient') {
      return { backgroundImage: `linear-gradient(135deg, ${backdrop.colors[0]}, ${backdrop.colors[1]})` }
    }
    return { backgroundColor: backdrop.value }
  })()

  const structuredData = [
    generateWebApplicationSchema(
      'Uploadio AI Background Remover',
      '/background-remover',
      'Remove image backgrounds automatically in your browser. Swap in solid or gradient backdrops, refine edges manually, and export transparent PNGs with zero watermarks.'
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Background Remover', url: '/background-remover' },
    ]),
  ]

  return (
    <>
      <SEO
        title="Free AI Background Remover — Instant Transparent PNG & Studio Backdrops"
        description="Remove image backgrounds automatically in your browser. Swap in solid or gradient backdrops, refine edges manually, and export transparent PNGs with zero watermarks."
        url="/background-remover"
        structuredData={structuredData}
      />

      <style>{`
        @keyframes scanBeam {
          0% { top: 0%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { top: 98%; opacity: 0; }
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/25 to-pink-50/25 font-sans text-gray-800">
        {!originalImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-12 space-y-5 animate-in fade-in duration-300">
            {/* Compact Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  AI Background Remover
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                  <Shield className="w-3 h-3 text-emerald-600" />
                  <span>100% Private • Instant Cutout</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Auto-removes background immediately on upload
              </span>
            </div>

            {/* Top Workspace: Dropzone Left + Sample Demo & Perks Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-purple-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} theme="orange" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                {/* Try Demo */}
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant AI Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Click a sample portrait to test instant on-device background removal & studio backdrops:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-1.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-purple-50 border border-gray-200 hover:border-purple-300 transition-all text-left cursor-pointer"
                    >
                      <img src="/samples/sample-1.webp" alt="Outdoor sample" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Portrait 1</div>
                        <div className="text-[10px] text-gray-400">Outdoor</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-2.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-purple-50 border border-gray-200 hover:border-purple-300 transition-all text-left cursor-pointer"
                    >
                      <img src="/samples/sample-2.webp" alt="Studio sample" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Portrait 2</div>
                        <div className="text-[10px] text-gray-400">Studio</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 3 Compact Perks */}
                <div className="bg-white/90 rounded-3xl p-4 sm:p-5 border border-white shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Hair-Level Edge Precision</h3>
                      <p className="text-[11px] text-gray-500">Clean alpha matte with manual brush touch-up.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Solid & Gradient Backdrops</h3>
                      <p className="text-[11px] text-gray-500">Transparent PNG, pure white, or studio gradients.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: LIVE CUTOUT WORKSPACE ================= */
          <section className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-3">
            {/* Top Workspace Bar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              {/* View Switcher: Cutout / Split / Original */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  disabled={!processedImage}
                  onClick={() => { setActiveView('removed'); setIsEraserMode(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    activeView === 'removed' && !isEraserMode ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cutout</span>
                </button>
                <button
                  type="button"
                  disabled={!processedImage}
                  onClick={() => { setActiveView('split'); setIsEraserMode(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    activeView === 'split' && !isEraserMode ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <SplitSquareHorizontal className="w-3.5 h-3.5" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveView('original'); setIsEraserMode(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'original' && !isEraserMode ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Original</span>
                </button>
              </div>

              {/* Right Quick Actions */}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Photo</span>
                </button>

                {processedImage && (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyToClipboard}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold cursor-pointer"
                      title="Copy transparent PNG"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(backdrop.type === 'transparent' ? 'png' : 'jpg')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Main Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Viewport Canvas (8 cols) */}
              <div className="lg:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex items-center justify-center min-h-[340px] sm:min-h-[450px] relative overflow-hidden">
                <div className="w-full h-full min-h-[310px] sm:min-h-[420px] rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                  {/* Tight WYSIWYG Image Frame */}
                  <div
                    className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 transition-all"
                    style={previewBackdropStyle}
                  >
                    {/* Checkerboard for transparency */}
                    {(backdrop.type === 'transparent' || isEraserMode) && activeView !== 'original' && (
                      <div
                        className="absolute inset-0 pointer-events-none opacity-65"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%, #cbd5e1), repeating-linear-gradient(45deg, #cbd5e1 25%, #ffffff 25%, #ffffff 75%, #cbd5e1 75%, #cbd5e1)',
                          backgroundPosition: '0 0, 10px 10px',
                          backgroundSize: '20px 20px',
                        }}
                      />
                    )}

                    {isEraserMode && processedImage ? (
                      /* Eraser Canvas */
                      <canvas
                        ref={eraserCanvasRef}
                        className="relative z-10 max-w-full max-h-[48vh] w-auto h-auto cursor-crosshair touch-none block"
                        onMouseDown={handleEraserStart}
                        onMouseMove={handleEraserMove}
                        onMouseUp={handleEraserEnd}
                        onMouseLeave={handleEraserEnd}
                        onTouchStart={handleEraserStart}
                        onTouchMove={handleEraserMove}
                        onTouchEnd={handleEraserEnd}
                      />
                    ) : activeView === 'split' && processedImage ? (
                      /* Interactive Split Comparison */
                      <div
                        ref={splitContainerRef}
                        className="relative inline-block select-none cursor-ew-resize z-10"
                        onMouseDown={(e) => {
                          isDraggingSplitRef.current = true
                          updateSplitFromClientX(e.clientX)
                        }}
                        onTouchStart={(e) => {
                          isDraggingSplitRef.current = true
                          updateSplitFromClientX(e.touches[0].clientX)
                        }}
                      >
                        <img
                          src={processedImage}
                          alt="AI Cutout"
                          className="max-w-full max-h-[48vh] w-auto h-auto object-contain block pointer-events-none"
                        />
                        <div
                          className="absolute inset-0 bg-white/95"
                          style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                        >
                          <img
                            src={originalImage.preview}
                            alt="Original"
                            className="w-full h-full object-contain block pointer-events-none"
                          />
                        </div>
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-purple-600 shadow z-20"
                          style={{ left: `${splitPos}%` }}
                        >
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-lg border border-purple-200 flex items-center justify-center text-purple-600">
                            <ArrowRight className="w-3 h-3 -ml-0.5 rotate-180" />
                            <ArrowRight className="w-3 h-3 -ml-0.5" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Standard View */
                      <img
                        src={activeView === 'original' || !processedImage ? originalImage.preview : processedImage}
                        alt={activeView === 'original' ? 'Original upload' : 'Background removed cutout'}
                        className="relative z-10 max-w-full max-h-[48vh] w-auto h-auto object-contain block select-none"
                        draggable={false}
                      />
                    )}

                    {/* Scanning AI Progress Overlay */}
                    {isProcessing && (
                      <div className="absolute inset-0 z-30 bg-slate-900/45 backdrop-blur-[2px] flex flex-col items-center justify-center text-white">
                        <div
                          className="absolute left-0 right-0 h-1 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 shadow-[0_0_16px_4px_rgba(168,85,247,0.7)]"
                          style={{ animation: 'scanBeam 1.7s ease-in-out infinite' }}
                        />
                        <div className="bg-gray-900/85 px-6 py-4 rounded-2xl border border-white/15 text-center shadow-2xl">
                          <Loader2 className="w-7 h-7 animate-spin text-purple-400 mx-auto mb-2" />
                          <div className="text-xl font-black">{Math.round(progress)}%</div>
                          <div className="text-[11px] font-semibold text-gray-300">Isolating subject cleanly...</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Control Sidebar (4 cols) */}
              <div className="lg:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-5">
                {isEraserMode ? (
                  /* ERASER CONTROLS */
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <span className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                        <Eraser className="w-4 h-4 text-purple-600" />
                        Manual Edge Eraser
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsEraserMode(false)}
                        className="text-xs font-bold text-purple-600 hover:underline cursor-pointer"
                      >
                        Done
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold text-gray-700 mb-1.5">
                        <span>Brush Size</span>
                        <span className="font-mono text-purple-600">{eraserSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={80}
                        value={eraserSize}
                        onChange={(e) => setEraserSize(Number(e.target.value))}
                        className="w-full accent-purple-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        type="button"
                        onClick={undoEraser}
                        disabled={eraserHistory.length <= 1}
                        className="py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEraserMode(false)}
                        className="py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Apply Edits</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* BACKDROP & EXPORT CONTROLS */
                  <div className="space-y-5 animate-in fade-in duration-150">
                    {/* Solid Colors */}
                    <div className={!processedImage ? 'opacity-50 pointer-events-none' : ''}>
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                        Solid Backdrops
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {SOLID_BACKDROPS.map((item) => {
                          const selected = backdrop.id === item.id
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => { setBackdrop(item); setActiveView('removed'); }}
                              title={item.label}
                              className={`h-10 rounded-xl border-2 transition-all cursor-pointer ${
                                selected ? 'border-purple-600 scale-105 shadow-sm' : 'border-gray-200 hover:border-gray-300'
                              }`}
                              style={
                                item.type === 'transparent'
                                  ? {
                                      backgroundImage:
                                        'repeating-linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%, #cbd5e1), repeating-linear-gradient(45deg, #cbd5e1 25%, #ffffff 25%, #ffffff 75%, #cbd5e1 75%, #cbd5e1)',
                                      backgroundPosition: '0 0, 5px 5px',
                                      backgroundSize: '10px 10px',
                                    }
                                  : { backgroundColor: item.value }
                              }
                            />
                          )
                        })}

                        {/* Custom Hex Picker */}
                        <label
                          className={`col-span-2 h-10 rounded-xl border-2 flex items-center justify-center cursor-pointer relative overflow-hidden ${
                            backdrop.id === 'custom' ? 'border-purple-600 shadow-sm' : 'border-gray-200'
                          }`}
                          style={{ backgroundColor: customColor }}
                        >
                          <input
                            type="color"
                            value={customColor}
                            onChange={(e) => {
                              const val = e.target.value
                              setCustomColor(val)
                              setBackdrop({ id: 'custom', type: 'solid', value: val, label: 'Custom' })
                              setActiveView('removed')
                            }}
                            className="sr-only"
                          />
                          <span className="text-[11px] font-bold text-white drop-shadow">Custom</span>
                        </label>
                      </div>
                    </div>

                    {/* Studio Gradients */}
                    <div className={!processedImage ? 'opacity-50 pointer-events-none' : ''}>
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                        Studio Gradients
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {GRADIENT_BACKDROPS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => { setBackdrop(g); setActiveView('removed'); }}
                            className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                              backdrop.id === g.id ? 'border-purple-600 bg-purple-50/50' : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <span
                              className="w-6 h-6 rounded-lg shrink-0 border border-black/10"
                              style={{ backgroundImage: `linear-gradient(135deg, ${g.colors[0]}, ${g.colors[1]})` }}
                            />
                            <span className="text-xs font-bold text-gray-700 truncate">{g.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Refine Edge Button + Re-run */}
                    {processedImage ? (
                      <button
                        type="button"
                        onClick={() => { setIsEraserMode(true); setActiveView('removed'); }}
                        className="w-full py-2.5 px-4 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        <span>Refine Edges with Brush</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => runRemoval(originalImage.preview)}
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                      >
                        <Wand2 className="w-4 h-4" />
                        <span>{isProcessing ? 'Removing Background...' : 'Remove Background'}</span>
                      </button>
                    )}

                    {/* Export Panel */}
                    {processedImage && (
                      <div className="pt-4 border-t border-gray-100 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                          <span>Cutout Ready</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownload('png')}
                          className="w-full py-3 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download PNG {backdrop.type === 'transparent' ? '(Transparent)' : ''}</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload('jpg')}
                            className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                          >
                            JPG Format
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload('webp')}
                            className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                          >
                            WEBP Format
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <PostActionBar
              currentPath="/background-remover"
              getTransferImage={async () => {
                if (!processedImage) return originalImage?.preview || null
                const c = await renderExportCanvas('png')
                return c.toDataURL('image/png', 1.0)
              }}
              primaryLabel="Download Cutout PNG"
              onPrimaryDownload={() => handleDownload('png')}
              primaryDisabled={!processedImage || isProcessing}
              accentGradient="from-gray-900 to-slate-900"
            />
          </section>
        )}

        {/* Concise How-It-Works & FAQ */}
        <section className="bg-white/85 border-t border-slate-200/80 py-12 px-4 mt-6">
          <div className="max-w-5xl mx-auto space-y-10">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-600" />
                How AI Background Removal Works
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">01 • UPLOAD</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Drop Any Photo</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Processed locally in your browser — nothing leaves your device.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">02 • AUTO ISOLATE</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Instant Cutout</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Vision AI separates hair, portraits, and objects cleanly in ~2 seconds.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">03 • CUSTOMIZE</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Backdrops & Export</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Export transparent PNG or add solid & gradient studio colors.</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-purple-600" />
                Frequently Asked Questions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Which formats keep transparent backgrounds?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Export as <strong>PNG</strong> or <strong>WEBP</strong> with Transparent selected. Exporting as JPG automatically fills transparent areas with white.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">How do I touch up tiny missed pixels?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Click <strong>Refine Edges with Brush</strong> in the sidebar to erase any leftover spots with adjustable brush size and Undo support.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

export default memo(BackgroundRemover)
