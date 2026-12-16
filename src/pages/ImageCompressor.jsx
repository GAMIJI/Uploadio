import React, { useState, useRef, useEffect, useCallback, memo } from 'react'
import {
  Download, RotateCcw, Sliders, Image as ImageIcon, Zap,
  HelpCircle, Layers, Lock, Shield, SplitSquareHorizontal,
  ArrowRight, Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'

const TARGET_KB_PRESETS = [
  { id: '20', label: '< 20 KB', kb: 20 },
  { id: '50', label: '< 50 KB', kb: 50 },
  { id: '100', label: '< 100 KB', kb: 100 },
  { id: '200', label: '< 200 KB', kb: 200 },
  { id: '500', label: '< 500 KB', kb: 500 },
]

const FORMAT_OPTIONS = [
  { id: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  { id: 'image/webp', ext: 'webp', label: 'WEBP' },
  { id: 'image/png', ext: 'png', label: 'PNG' },
]

const formatBytes = (bytes) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

const canvasToBlobAsync = (canvas, mime, quality) =>
  new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality)
  })

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image decode error'))
    img.src = src
  })

const ImageCompressor = () => {
  const [originalImage, setOriginalImage] = useState(null) // { preview, img, origW, origH, origBytes }
  const [compressedUrl, setCompressedUrl] = useState(null)
  const [compressedBytes, setCompressedBytes] = useState(0)
  const [outputDims, setOutputDims] = useState({ w: 0, h: 0 })

  const [mode, setMode] = useState('quality') // 'quality' | 'targetKb'
  const [quality, setQuality] = useState(75)
  const [targetKb, setTargetKb] = useState(100)
  const [outputFormat, setOutputFormat] = useState('image/jpeg')

  const [activeView, setActiveView] = useState('compressed') // 'compressed' | 'split' | 'original'
  const [splitPos, setSplitPos] = useState(50)
  const [isCompressing, setIsCompressing] = useState(false)

  const compressedUrlRef = useRef(null)
  const splitContainerRef = useRef(null)
  const isDraggingSplitRef = useRef(false)

  const revokeCompressed = useCallback(() => {
    if (compressedUrlRef.current) {
      URL.revokeObjectURL(compressedUrlRef.current)
      compressedUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      revokeCompressed()
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [revokeCompressed, originalImage])

  const runCompression = useCallback(
    async (sourceImg, { compressMode, qual, maxKb, mime }) => {
      if (!sourceImg) return
      setIsCompressing(true)
      try {
        const origW = sourceImg.naturalWidth || sourceImg.width
        const origH = sourceImg.naturalHeight || sourceImg.height
        const effectiveMime = compressMode === 'targetKb' && mime === 'image/png' ? 'image/jpeg' : mime

        const drawToCanvas = (w, h) => {
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          if (effectiveMime === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(0, 0, w, h)
          }
          ctx.drawImage(sourceImg, 0, 0, w, h)
          return canvas
        }

        let finalBlob = null
        let finalW = origW
        let finalH = origH

        if (compressMode === 'quality') {
          const canvas = drawToCanvas(origW, origH)
          finalBlob = await canvasToBlobAsync(canvas, effectiveMime, effectiveMime === 'image/png' ? undefined : qual / 100)
        } else {
          const maxBytes = maxKb * 1024
          let scale = 1
          let canvas = drawToCanvas(origW, origH)

          // Binary search quality first; if still above maxBytes, scale down cleanly
          for (let pass = 0; pass < 4; pass++) {
            finalW = Math.max(120, Math.round(origW * scale))
            finalH = Math.max(120, Math.round(origH * scale))
            canvas = drawToCanvas(finalW, finalH)

            let low = 0.15
            let high = 0.94
            let bestBlob = await canvasToBlobAsync(canvas, effectiveMime, low)

            for (let i = 0; i < 6; i++) {
              const mid = (low + high) / 2
              const candidate = await canvasToBlobAsync(canvas, effectiveMime, mid)
              if (candidate && candidate.size <= maxBytes) {
                bestBlob = candidate
                low = mid
              } else {
                high = mid
              }
            }

            finalBlob = bestBlob
            if (bestBlob && bestBlob.size <= maxBytes) break
            scale *= 0.65
          }
        }

        if (!finalBlob) throw new Error('Compression failed')
        revokeCompressed()
        const url = URL.createObjectURL(finalBlob)
        compressedUrlRef.current = url
        setCompressedUrl(url)
        setCompressedBytes(finalBlob.size)
        setOutputDims({ w: finalW, h: finalH })
      } catch {
        toast.error('Failed to compress image.')
      } finally {
        setIsCompressing(false)
      }
    },
    [revokeCompressed]
  )

  const handleImageUpload = useCallback(
    async (image) => {
      if (!image?.preview) return
      try {
        const img = await loadImage(image.preview)
        if (originalImage?.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(originalImage.preview)
        }

        let origBytes = image.file?.size || 0
        if (!origBytes) {
          const resp = await fetch(image.preview)
          const b = await resp.blob()
          origBytes = b.size
        }

        const origW = img.naturalWidth || img.width
        const origH = img.naturalHeight || img.height
        const defaultFmt = image.file?.type === 'image/webp' ? 'image/webp' : 'image/jpeg'

        setOutputFormat(defaultFmt)
        setOriginalImage({ preview: image.preview, img, origW, origH, origBytes })
        setActiveView('compressed')
        runCompression(img, {
          compressMode: mode,
          qual: quality,
          maxKb: targetKb,
          mime: defaultFmt,
        })
      } catch {
        toast.error('Could not load image file.')
      }
    },
    [originalImage, mode, quality, targetKb, runCompression]
  )

  const handleUseSample = useCallback(
    (sampleUrl) => {
      handleImageUpload({ preview: sampleUrl })
    },
    [handleImageUpload]
  )

  // Auto re-compress when settings change
  useEffect(() => {
    if (!originalImage?.img) return
    const timer = setTimeout(() => {
      runCompression(originalImage.img, {
        compressMode: mode,
        qual: quality,
        maxKb: targetKb,
        mime: outputFormat,
      })
    }, 80)
    return () => clearTimeout(timer)
  }, [originalImage, mode, quality, targetKb, outputFormat, runCompression])

  // Split slider drag handling
  const updateSplit = useCallback((clientX) => {
    const el = splitContainerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPos(Math.min(96, Math.max(4, pct)))
  }, [])

  useEffect(() => {
    const onMove = (e) => {
      if (!isDraggingSplitRef.current) return
      updateSplit(e.touches ? e.touches[0].clientX : e.clientX)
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
  }, [updateSplit])

  const handleStartOver = () => {
    revokeCompressed()
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    setCompressedUrl(null)
    setCompressedBytes(0)
  }

  const activeExt =
    FORMAT_OPTIONS.find((f) => f.id === (mode === 'targetKb' && outputFormat === 'image/png' ? 'image/jpeg' : outputFormat))
      ?.ext || 'jpg'

  const handleDownload = () => {
    if (!compressedUrl) return
    const link = document.createElement('a')
    link.download = `uploadio-compressed-${Date.now()}.${activeExt}`
    link.href = compressedUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    trackEvent('photo_downloaded', { tool: 'image_compressor', format: activeExt })
    toast.success(`Downloaded ${activeExt.toUpperCase()} (${formatBytes(compressedBytes)})`, { icon: '🎉' })
  }

  const savingsPct =
    originalImage?.origBytes && compressedBytes
      ? Math.round((1 - compressedBytes / originalImage.origBytes) * 100)
      : 0

  const structuredData = [
    generateWebApplicationSchema(
      'Uploadio Smart Image Compressor',
      '/image-compressor',
      'Compress images instantly in your browser. Adjust quality live or target exact KB limits (<20 KB, <50 KB, <100 KB) with zero server uploads.'
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Image Compressor', url: '/image-compressor' },
    ]),
  ]

  return (
    <>
      <SEO
        title="Smart Image Compressor — Shrink JPG, WEBP & PNG Online"
        description="Compress images instantly in your browser. Adjust quality live or target exact KB limits (<20 KB, <50 KB, <100 KB) with zero server uploads."
        url="/image-compressor"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/25 to-teal-50/25 font-sans text-gray-800">
        {!originalImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  Smart Image Compressor
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Free</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Quality slider & exact Target KB compression
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-emerald-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} theme="emerald" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                {/* Try Demo */}
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Test live KB reduction, quality comparison, and exact under-50 KB export on a sample photo:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-1.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-gray-200 hover:border-emerald-300 transition-all text-left cursor-pointer"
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
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-gray-200 hover:border-emerald-300 transition-all text-left cursor-pointer"
                    >
                      <img src="/samples/sample-2.webp" alt="Studio sample" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Portrait 2</div>
                        <div className="text-[10px] text-gray-400">Studio</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Highlights */}
                <div className="bg-white/90 rounded-3xl p-4 sm:p-5 border border-white shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Sliders className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Target Exact File Sizes</h3>
                      <p className="text-[11px] text-gray-500">Hit &lt;20 KB, &lt;50 KB, or &lt;100 KB for online portals.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">100% Local Processing</h3>
                      <p className="text-[11px] text-gray-500">Zero uploads — instant side-by-side split preview.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: LIVE COMPRESSOR WORKSPACE ================= */
          <section className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-3">
            {/* Top Bar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveView('compressed')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'compressed' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Compressed ({formatBytes(compressedBytes)})</span>
                </button>
                <button
                  type="button"
                  disabled={!compressedUrl}
                  onClick={() => setActiveView('split')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    activeView === 'split' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <SplitSquareHorizontal className="w-3.5 h-3.5" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('original')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'original' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Original ({formatBytes(originalImage.origBytes)})</span>
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleStartOver}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Photo</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!compressedUrl || isCompressing}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {activeExt.toUpperCase()}</span>
                </button>
              </div>
            </div>

            {/* Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Preview Canvas */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex flex-col justify-between min-h-[340px] sm:min-h-[450px]">
                <div className="flex-1 w-full rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                  <div className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 bg-white">
                    {activeView === 'split' && compressedUrl ? (
                      <div
                        ref={splitContainerRef}
                        className="relative inline-block select-none cursor-ew-resize"
                        onMouseDown={(e) => {
                          isDraggingSplitRef.current = true
                          updateSplit(e.clientX)
                        }}
                        onTouchStart={(e) => {
                          isDraggingSplitRef.current = true
                          updateSplit(e.touches[0].clientX)
                        }}
                      >
                        <img
                          src={compressedUrl}
                          alt="Compressed preview"
                          className="max-w-full max-h-[48vh] w-auto h-auto object-contain block pointer-events-none"
                        />
                        <div
                          className="absolute inset-0 bg-white"
                          style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                        >
                          <img
                            src={originalImage.preview}
                            alt="Original preview"
                            className="w-full h-full object-contain block pointer-events-none"
                          />
                        </div>
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-emerald-600 shadow z-20"
                          style={{ left: `${splitPos}%` }}
                        >
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-lg border border-emerald-200 flex items-center justify-center text-emerald-600">
                            <ArrowRight className="w-3 h-3 -ml-0.5 rotate-180" />
                            <ArrowRight className="w-3 h-3 -ml-0.5" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={activeView === 'original' || !compressedUrl ? originalImage.preview : compressedUrl}
                        alt={activeView === 'original' ? 'Original image' : 'Compressed image'}
                        className="max-w-full max-h-[48vh] w-auto h-auto object-contain block select-none"
                        draggable={false}
                      />
                    )}

                    {isCompressing && (
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-20">
                        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Savings Summary Bar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-gray-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                      {outputDims.w || originalImage.origW} × {outputDims.h || originalImage.origH} px
                    </span>
                    <span className="font-mono font-bold text-gray-500">
                      {formatBytes(originalImage.origBytes)} →{' '}
                      <strong className="text-emerald-700">{formatBytes(compressedBytes)}</strong>
                    </span>
                  </div>

                  {compressedBytes > 0 && (
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                        savingsPct > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {savingsPct > 0 ? `${savingsPct}% smaller` : 'Minimal size reached'}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Controls Sidebar */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                {/* Mode Toggle */}
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                    Compression Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setMode('quality')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        mode === 'quality' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600'
                      }`}
                    >
                      Quality Slider
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('targetKb')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        mode === 'targetKb' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600'
                      }`}
                    >
                      Target KB Limit
                    </button>
                  </div>
                </div>

                {mode === 'quality' ? (
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-gray-200/70 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-700">Compression Quality</span>
                      <span className="text-xs font-mono font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {quality}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'High (85%)', val: 85 },
                        { label: 'Balanced (70%)', val: 70 },
                        { label: 'Compact (45%)', val: 45 },
                      ].map((q) => (
                        <button
                          key={q.val}
                          type="button"
                          onClick={() => setQuality(q.val)}
                          className={`py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                            quality === q.val
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-gray-200/70 space-y-2.5">
                    <span className="text-xs font-bold text-gray-700 block">
                      Compress Automatically Under:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TARGET_KB_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setTargetKb(p.kb)}
                          className={`py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                            targetKb === p.kb
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Automatically optimizes quality & dimensions to fit under <strong>{targetKb} KB</strong>.
                    </p>
                  </div>
                )}

                {/* Output Format */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block">
                    Output Format
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FORMAT_OPTIONS.map((f) => {
                      const disabled = mode === 'targetKb' && f.id === 'image/png'
                      const selected = outputFormat === f.id && !disabled
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => setOutputFormat(f.id)}
                          className={`py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            selected
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {f.label}
                        </button>
                      )
                    })}
                  </div>
                  {outputFormat === 'image/png' && mode === 'quality' && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/70 rounded-xl px-2.5 py-1.5">
                      PNG is lossless — switch to <strong>JPG</strong> or <strong>WEBP</strong> for smaller file sizes.
                    </p>
                  )}
                </div>

                {/* Live File Stats & Download CTA */}
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-gray-100">
                      <div className="text-[10px] font-bold uppercase text-gray-400">Original</div>
                      <div className="text-xs font-extrabold text-gray-800 mt-0.5">
                        {formatBytes(originalImage.origBytes)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">New Size</div>
                      <div className="text-xs font-extrabold text-emerald-800 mt-0.5">
                        {formatBytes(compressedBytes)}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!compressedUrl || isCompressing}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {activeExt.toUpperCase()} ({formatBytes(compressedBytes)})</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Concise Guide & FAQs */}
        <section className="bg-white/85 border-t border-slate-200/80 py-12 px-4 mt-6">
          <div className="max-w-5xl mx-auto space-y-10">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                How Browser Image Compression Works
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-emerald-600 font-mono">01 • UPLOAD</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">100% Local Privacy</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Photos stay in your browser memory — zero uploads to servers.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-emerald-600 font-mono">02 • TARGET KB OR %</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Live Optimization</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Slide quality or lock a max KB target (&lt;50 KB, &lt;100 KB) automatically.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-emerald-600 font-mono">03 • VERIFY & SAVE</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Split Compare & Export</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Inspect sharpness side-by-side before downloading JPG or WEBP.</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-600" />
                Frequently Asked Questions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">How do I compress under 50 KB for exam or job forms?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Switch to <strong>Target KB Limit</strong> and select <strong>&lt; 50 KB</strong>. Uploadio automatically tunes JPG/WEBP quality to stay sharp under the exact limit.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Should I pick JPG or WEBP?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Use <strong>JPG</strong> for passport portals, emails, and forms; use <strong>WEBP</strong> for websites needing the smallest file sizes with transparency support.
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

export default memo(ImageCompressor)
