import React, { useState, useEffect, useCallback, useMemo, memo } from 'react'
import {
  Download, RotateCcw, Maximize2, Image as ImageIcon, Sparkles,
  HelpCircle, Shield, Zap, Link2, Unlink2,
  ArrowLeftRight, Layers, Lock
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'

const SIZE_PRESETS = [
  { id: 'ig-sq', label: 'Instagram Post', w: 1080, h: 1080, ratio: '1:1' },
  { id: 'ig-story', label: 'Story / Reels', w: 1080, h: 1920, ratio: '9:16' },
  { id: 'yt-thumb', label: 'YouTube Thumb', w: 1280, h: 720, ratio: '16:9' },
  { id: 'hd-1080', label: 'Full HD', w: 1920, h: 1080, ratio: '16:9' },
  { id: 'og-blog', label: 'Web / OG Card', w: 1200, h: 630, ratio: '1.9:1' },
  { id: 'passport-px', label: 'Passport 300DPI', w: 413, h: 531, ratio: '35:45' },
]

const SCALE_PERCENTS = [25, 50, 75, 100, 150]

const FORMAT_OPTIONS = [
  { id: 'jpg', label: 'JPG', mime: 'image/jpeg' },
  { id: 'png', label: 'PNG', mime: 'image/png' },
  { id: 'webp', label: 'WEBP', mime: 'image/webp' },
]

const estimateKbFromDataUrl = (dataUrl) => {
  if (!dataUrl) return 0
  const base64 = dataUrl.split(',')[1] || ''
  return Math.max(1, Math.round((base64.length * 3) / 4 / 1024))
}

const drawCoverToCanvas = (ctx, img, targetW, targetH) => {
  const imgW = img.naturalWidth || img.width
  const imgH = img.naturalHeight || img.height
  const imgAspect = imgW / imgH
  const targetAspect = targetW / targetH

  let sx = 0
  let sy = 0
  let sw = imgW
  let sh = imgH

  if (imgAspect > targetAspect) {
    sw = imgH * targetAspect
    sx = (imgW - sw) / 2
  } else {
    sh = imgW / targetAspect
    sy = (imgH - sh) / 2
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH)
}

const ImageResizer = () => {
  const [originalImage, setOriginalImage] = useState(null) // { preview, img, origW, origH, origKb }
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [lockAspect, setLockAspect] = useState(true)
  const [fitMode, setFitMode] = useState('cover') // 'cover' | 'stretch'
  const [format, setFormat] = useState('jpg')
  const [quality, setQuality] = useState(90)

  const [resizedDataUrl, setResizedDataUrl] = useState(null)
  const [resizedKb, setResizedKb] = useState(0)
  const [activeView, setActiveView] = useState('resized') // 'resized' | 'original'

  useEffect(() => {
    return () => {
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [originalImage])

  const renderResized = useCallback(
    (sourceImg, targetW, targetH, fmt, qual, mode) => {
      if (!sourceImg || !targetW || !targetH || targetW <= 0 || targetH <= 0) return
      const w = Math.min(8000, Math.round(targetW))
      const h = Math.min(8000, Math.round(targetH))

      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      if (fmt === 'jpg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, w, h)
      }

      if (mode === 'cover') {
        drawCoverToCanvas(ctx, sourceImg, w, h)
      } else {
        ctx.drawImage(sourceImg, 0, 0, w, h)
      }

      const mime = FORMAT_OPTIONS.find((f) => f.id === fmt)?.mime || 'image/jpeg'
      const url = canvas.toDataURL(mime, fmt === 'png' ? 1.0 : qual / 100)
      setResizedDataUrl(url)
      setResizedKb(estimateKbFromDataUrl(url))
    },
    []
  )

  const handleImageUpload = useCallback(
    (image) => {
      if (!image?.preview) return
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (originalImage?.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(originalImage.preview)
        }
        const origW = img.naturalWidth || img.width
        const origH = img.naturalHeight || img.height
        const origKb = image.file ? Math.max(1, Math.round(image.file.size / 1024)) : 0
        setOriginalImage({ ...image, img, origW, origH, origKb })
        setWidth(String(origW))
        setHeight(String(origH))
        setLockAspect(true)
        setActiveView('resized')
        renderResized(img, origW, origH, format, quality, fitMode)
      }
      img.onerror = () => toast.error('Could not load image file.')
      img.src = image.preview
    },
    [originalImage, format, quality, fitMode, renderResized]
  )

  const handleUseSample = useCallback(
    (url) => {
      handleImageUpload({ preview: url, name: 'sample.webp' })
    },
    [handleImageUpload]
  )

  // Live re-render whenever dimensions, format, quality, or fit mode change
  useEffect(() => {
    if (!originalImage?.img) return
    const w = parseInt(width, 10)
    const h = parseInt(height, 10)
    if (!w || !h || w <= 0 || h <= 0) return

    const timer = setTimeout(() => {
      renderResized(originalImage.img, w, h, format, quality, fitMode)
    }, 60)
    return () => clearTimeout(timer)
  }, [originalImage, width, height, format, quality, fitMode, renderResized])

  const handleWidthChange = (val) => {
    setWidth(val)
    const n = parseInt(val, 10)
    if (lockAspect && originalImage && n > 0) {
      const ratio = originalImage.origW / originalImage.origH
      setHeight(String(Math.max(1, Math.round(n / ratio))))
    }
  }

  const handleHeightChange = (val) => {
    setHeight(val)
    const n = parseInt(val, 10)
    if (lockAspect && originalImage && n > 0) {
      const ratio = originalImage.origW / originalImage.origH
      setWidth(String(Math.max(1, Math.round(n * ratio))))
    }
  }

  const applyScalePercent = (pct) => {
    if (!originalImage) return
    const w = Math.max(1, Math.round((originalImage.origW * pct) / 100))
    const h = Math.max(1, Math.round((originalImage.origH * pct) / 100))
    setWidth(String(w))
    setHeight(String(h))
    toast.success(`Scaled to ${pct}% (${w}×${h})`)
  }

  const applyPreset = (preset) => {
    setLockAspect(false)
    setFitMode('cover')
    setWidth(String(preset.w))
    setHeight(String(preset.h))
    setActiveView('resized')
    toast.success(`${preset.label}: ${preset.w}×${preset.h}px`)
  }

  const swapDimensions = () => {
    setWidth(height)
    setHeight(width)
  }

  const resetDimensions = () => {
    if (!originalImage) return
    setLockAspect(true)
    setWidth(String(originalImage.origW))
    setHeight(String(originalImage.origH))
  }

  const handleStartOver = () => {
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    setResizedDataUrl(null)
    setWidth('')
    setHeight('')
    setResizedKb(0)
  }

  const handleDownload = () => {
    if (!resizedDataUrl) return
    const link = document.createElement('a')
    link.download = `uploadio-${width}x${height}.${format}`
    link.href = resizedDataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    trackEvent('photo_downloaded', { tool: 'image_resizer', format })
    toast.success(`Downloaded ${width}×${height} ${format.toUpperCase()} (${resizedKb} KB)`, { icon: '🎉' })
  }

  const activeScalePct = useMemo(() => {
    if (!originalImage || !width) return null
    const pct = Math.round((parseInt(width, 10) / originalImage.origW) * 100)
    return Number.isFinite(pct) ? pct : null
  }, [originalImage, width])

  const structuredData = [
    generateWebApplicationSchema(
      'Uploadio Smart Image Resizer',
      '/image-resizer',
      'Resize JPG, PNG, and WEBP images in seconds. Scale by percentage, pick social media presets with smart cover-crop, and export cleanly in your browser.'
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Image Resizer', url: '/image-resizer' },
    ]),
  ]

  return (
    <>
      <SEO
        title="Smart Image Resizer — Resize Pixels, Presets & Formats Online"
        description="Resize JPG, PNG, and WEBP images in seconds. Scale by percentage, pick social media presets with smart cover-crop, and export cleanly in your browser."
        url="/image-resizer"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/25 to-indigo-50/30 font-sans text-gray-800">
        {!originalImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            {/* Compact Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  Smart Image Resizer
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Free</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Exact pixels, social presets & smart crop-fit
              </span>
            </div>

            {/* Top Grid: Upload Dropzone + Quick Demo & Capabilities */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-blue-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} theme="blue" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                {/* Instant Sample */}
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Test instant scaling, social media presets, and format conversion using a sample photo:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-1.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-all text-left cursor-pointer"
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
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-all text-left cursor-pointer"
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
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Zero-Distortion Smart Fit</h3>
                      <p className="text-[11px] text-gray-500">Center-crops cleanly when changing aspect ratios.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">JPG, PNG & WEBP Export</h3>
                      <p className="text-[11px] text-gray-500">See real-time output KB before downloading.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: LIVE RESIZE WORKSPACE ================= */
          <section className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-3">
            {/* Top Workspace Bar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveView('resized')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'resized' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Resized ({width}×{height})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('original')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'original' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Original ({originalImage.origW}×{originalImage.origH})</span>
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
                  disabled={!resizedDataUrl}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {format.toUpperCase()}</span>
                </button>
              </div>
            </div>

            {/* Main Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Preview Canvas (7/8 cols) */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex flex-col justify-between min-h-[340px] sm:min-h-[460px]">
                <div className="flex-1 w-full rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                  <div className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 bg-white">
                    <img
                      src={activeView === 'original' ? originalImage.preview : (resizedDataUrl || originalImage.preview)}
                      alt={activeView === 'original' ? 'Original image preview' : 'Resized image preview'}
                      className="max-w-full max-h-[48vh] w-auto h-auto object-contain block select-none"
                      draggable={false}
                    />
                  </div>
                </div>

                {/* Live Dimensions & Size Bar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                  <span className="font-mono font-bold text-gray-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {activeView === 'original'
                      ? `${originalImage.origW} × ${originalImage.origH} px`
                      : `${width || 0} × ${height || 0} px • ${format.toUpperCase()} (~${resizedKb} KB)`}
                  </span>
                  {activeScalePct && (
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                      {activeScalePct}% of original width
                    </span>
                  )}
                </div>
              </div>

              {/* Controls Panel (5/4 cols) */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                {/* Width & Height Inputs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                      Dimensions (PX)
                    </span>
                    <button
                      type="button"
                      onClick={resetDimensions}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Reset ({originalImage.origW}×{originalImage.origH})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Width</label>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={width}
                        onChange={(e) => handleWidthChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={swapDimensions}
                      title="Swap width & height"
                      className="mt-5 p-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 cursor-pointer shrink-0"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                    </button>

                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Height</label>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={height}
                        onChange={(e) => handleHeightChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  {/* Aspect Lock & Fit Mode */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !lockAspect
                        setLockAspect(next)
                        if (next && width && originalImage) {
                          const ratio = originalImage.origW / originalImage.origH
                          setHeight(String(Math.max(1, Math.round(parseInt(width, 10) / ratio))))
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        lockAspect ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-gray-200 text-gray-600'
                      }`}
                    >
                      {lockAspect ? <Link2 className="w-3.5 h-3.5" /> : <Unlink2 className="w-3.5 h-3.5" />}
                      <span>{lockAspect ? 'Ratio Locked' : 'Unlocked Ratio'}</span>
                    </button>

                    {!lockAspect && (
                      <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setFitMode('cover')}
                          className={`px-2.5 py-1 rounded-lg cursor-pointer ${fitMode === 'cover' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-500'}`}
                        >
                          Crop Fit
                        </button>
                        <button
                          type="button"
                          onClick={() => setFitMode('stretch')}
                          className={`px-2.5 py-1 rounded-lg cursor-pointer ${fitMode === 'stretch' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-500'}`}
                        >
                          Stretch
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick % Scale */}
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-1.5">
                    Quick Scale %
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {SCALE_PERCENTS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyScalePercent(pct)}
                        className={`py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          activeScalePct === pct
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1-Click Presets */}
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-1.5">
                    Social & Standard Presets
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SIZE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="p-2 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-left transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-bold text-gray-900 truncate">{p.label}</div>
                        <div className="text-[10px] font-mono text-gray-400">
                          {p.w}×{p.h} ({p.ratio})
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Output Format & Quality */}
                <div className="pt-2 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                      Format
                    </span>
                    <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                      {FORMAT_OPTIONS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFormat(f.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                            format === f.id ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {format !== 'png' && (
                    <div>
                      <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                        <span>Quality</span>
                        <span className="font-mono text-blue-600">{quality}%</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={100}
                        value={quality}
                        onChange={(e) => setQuality(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!resizedDataUrl}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {format.toUpperCase()} (~{resizedKb} KB)</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Concise Reference Table & Quick FAQs */}
        <section className="bg-white/85 border-t border-slate-200/80 py-12 px-4 mt-6">
          <div className="max-w-5xl mx-auto space-y-10">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Popular Image Sizes Reference
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {SIZE_PRESETS.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xs font-extrabold text-slate-900">{p.label}</div>
                    <div className="text-xs font-mono font-bold text-blue-600 mt-0.5">{p.w} × {p.h}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Ratio {p.ratio}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                Frequently Asked Questions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">How do I avoid stretching when resizing to 1:1 or 16:9?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    When picking a preset or unlocking the aspect ratio, keep <strong>Crop Fit</strong> enabled so Uploadio center-crops cleanly instead of squishing the subject.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Which format gives the smallest file size?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Choose <strong>WEBP</strong> or <strong>JPG</strong> and adjust the Quality slider to preview the exact output KB size before downloading.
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

export default memo(ImageResizer)
