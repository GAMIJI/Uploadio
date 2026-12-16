import React, { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react'
import {
  Download, RotateCcw, Sliders, Image as ImageIcon, Sparkles,
  Wand2, Crop, RotateCw, FlipHorizontal, FlipVertical, Type,
  Palette, Sun, Contrast, Droplet, Eye, Lock, Zap,
  SplitSquareHorizontal, ArrowRight, Copy, Check, Frame, Layers, HelpCircle
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'

const FILTER_PRESETS = [
  { id: 'normal', name: 'Original', brightness: 0, contrast: 0, saturation: 0, sepia: 0, grayscale: 0, hue: 0 },
  { id: 'vivid', name: 'Vivid Pop', brightness: 4, contrast: 14, saturation: 28, sepia: 0, grayscale: 0, hue: 0 },
  { id: 'warm', name: 'Warm Gold', brightness: 5, contrast: 6, saturation: 14, sepia: 25, grayscale: 0, hue: -6 },
  { id: 'cool', name: 'Cool Crisp', brightness: 4, contrast: 10, saturation: -5, sepia: 0, grayscale: 0, hue: 12 },
  { id: 'film', name: 'Matte Film', brightness: 6, contrast: -10, saturation: -14, sepia: 16, grayscale: 0, hue: 0 },
  { id: 'bw', name: 'B&W Classic', brightness: 4, contrast: 18, saturation: 0, sepia: 0, grayscale: 100, hue: 0 },
  { id: 'noir', name: 'Noir Drama', brightness: -6, contrast: 36, saturation: 0, sepia: 0, grayscale: 100, hue: 0 },
  { id: 'vintage', name: 'Retro Fade', brightness: 8, contrast: -8, saturation: -18, sepia: 42, grayscale: 0, hue: -8 },
]

const ASPECT_RATIOS = [
  { id: 'orig', label: 'Original', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
  { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
  { id: '9:16', label: '9:16 Story', ratio: 9 / 16 },
  { id: '3:4', label: '3:4 Classic', ratio: 3 / 4 },
]

const FORMAT_OPTIONS = [
  { id: 'jpg', label: 'JPG', mime: 'image/jpeg' },
  { id: 'png', label: 'PNG', mime: 'image/png' },
  { id: 'webp', label: 'WEBP', mime: 'image/webp' },
]

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = src
  })

const PhotoEditor = () => {
  const [originalImage, setOriginalImage] = useState(null) // { preview, img, origW, origH }
  const [activeTab, setActiveTab] = useState('filters') // 'filters' | 'adjust' | 'transform' | 'export'
  const [activeView, setActiveView] = useState('edited') // 'edited' | 'split' | 'original'
  const [splitPos, setSplitPos] = useState(50)

  // Filter & Adjustment States
  const [activeFilterId, setActiveFilterId] = useState('normal')
  const [autoEnhanced, setAutoEnhanced] = useState(false)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [saturation, setSaturation] = useState(0)
  const [sepia, setSepia] = useState(0)
  const [grayscale, setGrayscale] = useState(0)
  const [hue, setHue] = useState(0)
  const [blur, setBlur] = useState(0)
  const [vignette, setVignette] = useState(0)

  // Transform & Frame States
  const [rotate90, setRotate90] = useState(0)
  const [straighten, setStraighten] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [aspectId, setAspectId] = useState('orig')
  const [borderSize, setBorderSize] = useState(0)
  const [borderColor, setBorderColor] = useState('#FFFFFF')

  // Text Overlay States
  const [overlayText, setOverlayText] = useState('')
  const [textPosition, setTextPosition] = useState('bottom') // 'top' | 'center' | 'bottom'
  const [textColor, setTextColor] = useState('#FFFFFF')
  const [textSize, setTextSize] = useState(24)

  // Export States
  const [format, setFormat] = useState('jpg')
  const [quality, setQuality] = useState(92)
  const [isExporting, setIsExporting] = useState(false)

  const splitContainerRef = useRef(null)
  const isDraggingSplitRef = useRef(false)

  useEffect(() => {
    return () => {
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [originalImage])

  const resetEdits = useCallback((silent = false) => {
    setActiveFilterId('normal')
    setAutoEnhanced(false)
    setBrightness(0)
    setContrast(0)
    setSaturation(0)
    setSepia(0)
    setGrayscale(0)
    setHue(0)
    setBlur(0)
    setVignette(0)
    setRotate90(0)
    setStraighten(0)
    setFlipX(false)
    setFlipY(false)
    setAspectId('orig')
    setBorderSize(0)
    setBorderColor('#FFFFFF')
    setOverlayText('')
    setTextPosition('bottom')
    setTextColor('#FFFFFF')
    setTextSize(24)
    if (!silent) toast.success('All edits reset!')
  }, [])

  const handleImageUpload = useCallback(
    async (image) => {
      if (!image?.preview) return
      try {
        const img = await loadImage(image.preview)
        if (originalImage?.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(originalImage.preview)
        }
        setOriginalImage({
          preview: image.preview,
          img,
          origW: img.naturalWidth || img.width,
          origH: img.naturalHeight || img.height,
        })
        resetEdits(true)
        setActiveTab('filters')
        setActiveView('edited')
      } catch {
        toast.error('Could not load image file.')
      }
    },
    [originalImage, resetEdits]
  )

  const handleUseSample = useCallback(
    (url) => {
      handleImageUpload({ preview: url })
    },
    [handleImageUpload]
  )

  const handleStartOver = () => {
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    resetEdits(true)
  }

  const applyFilterPreset = (preset) => {
    setActiveFilterId(preset.id)
    setAutoEnhanced(false)
    setBrightness(preset.brightness)
    setContrast(preset.contrast)
    setSaturation(preset.saturation)
    setSepia(preset.sepia)
    setGrayscale(preset.grayscale)
    setHue(preset.hue)
  }

  const toggleAutoEnhance = () => {
    if (!autoEnhanced) {
      setActiveFilterId('auto')
      setBrightness(6)
      setContrast(12)
      setSaturation(14)
      setSepia(0)
      setGrayscale(0)
      setHue(0)
      setAutoEnhanced(true)
      toast.success('Auto Enhance applied!', { icon: '✨' })
    } else {
      applyFilterPreset(FILTER_PRESETS[0])
    }
  }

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

  // CSS Filter String
  const cssFilterString = useMemo(() => {
    const parts = []
    if (brightness !== 0) parts.push(`brightness(${100 + brightness}%)`)
    if (contrast !== 0) parts.push(`contrast(${100 + contrast}%)`)
    if (saturation !== 0) parts.push(`saturate(${100 + saturation}%)`)
    if (sepia > 0) parts.push(`sepia(${sepia}%)`)
    if (grayscale > 0) parts.push(`grayscale(${grayscale}%)`)
    if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`)
    if (blur > 0) parts.push(`blur(${blur}px)`)
    return parts.join(' ') || 'none'
  }, [brightness, contrast, saturation, sepia, grayscale, hue, blur])

  // Output Pixel Dimensions
  const outputDimensions = useMemo(() => {
    if (!originalImage) return { w: 0, h: 0 }
    const isSwapped = Math.abs(rotate90 % 180) === 90
    const baseW = isSwapped ? originalImage.origH : originalImage.origW
    const baseH = isSwapped ? originalImage.origW : originalImage.origH

    const selectedRatio = ASPECT_RATIOS.find((r) => r.id === aspectId)?.ratio
    if (!selectedRatio) return { w: baseW, h: baseH }

    let targetW = baseW
    let targetH = Math.round(targetW / selectedRatio)
    if (targetH > baseH) {
      targetH = baseH
      targetW = Math.round(targetH * selectedRatio)
    }
    return { w: Math.max(10, targetW), h: Math.max(10, targetH) }
  }, [originalImage, rotate90, aspectId])

  // WYSIWYG High-Res Canvas Renderer
  const renderToCanvas = useCallback(async () => {
    if (!originalImage?.img) throw new Error('No source image')
    const img = originalImage.img

    // Clamp max side at 2200px so high-res phone shots render fast & crisp
    const maxEdge = 2200
    let outW = outputDimensions.w
    let outH = outputDimensions.h
    if (outW > maxEdge || outH > maxEdge) {
      const s = maxEdge / Math.max(outW, outH)
      outW = Math.round(outW * s)
      outH = Math.round(outH * s)
    }

    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    // Frame border background
    const pad = borderSize > 0 ? Math.round((borderSize / 400) * Math.min(outW, outH)) : 0
    if (pad > 0 || format === 'jpg') {
      ctx.fillStyle = pad > 0 ? borderColor : '#FFFFFF'
      ctx.fillRect(0, 0, outW, outH)
    }

    const innerX = pad
    const innerY = pad
    const innerW = Math.max(20, outW - pad * 2)
    const innerH = Math.max(20, outH - pad * 2)

    ctx.save()
    ctx.beginPath()
    ctx.rect(innerX, innerY, innerW, innerH)
    ctx.clip()

    ctx.filter = cssFilterString
    ctx.translate(outW / 2, outH / 2)

    const totalRad = ((rotate90 + straighten) * Math.PI) / 180
    ctx.rotate(totalRad)
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)

    // Cover-fit image inside inner frame + subtle zoom when straightening to prevent blank triangles
    const straightZoom = straighten !== 0 ? 1 + Math.abs(Math.sin((straighten * Math.PI) / 180)) * 0.85 : 1
    const isSwapped = Math.abs(rotate90 % 180) === 90
    const drawW = isSwapped ? innerH : innerW
    const drawH = isSwapped ? innerW : innerH

    const imgAspect = img.width / img.height
    const boxAspect = drawW / drawH
    let renderW = drawW * straightZoom
    let renderH = drawH * straightZoom
    if (imgAspect > boxAspect) {
      renderW = renderH * imgAspect
    } else {
      renderH = renderW / imgAspect
    }

    ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH)
    ctx.restore()

    // Vignette radial overlay
    if (vignette > 0) {
      ctx.save()
      const grad = ctx.createRadialGradient(
        outW / 2,
        outH / 2,
        Math.min(outW, outH) * 0.25,
        outW / 2,
        outH / 2,
        Math.max(outW, outH) * 0.72
      )
      grad.addColorStop(0, 'rgba(0,0,0,0)')
      grad.addColorStop(1, `rgba(0,0,0,${(vignette / 100) * 0.85})`)
      ctx.fillStyle = grad
      ctx.fillRect(innerX, innerY, innerW, innerH)
      ctx.restore()
    }

    // Text overlay
    if (overlayText.trim()) {
      ctx.save()
      const scaledFont = Math.max(16, Math.round((textSize / 350) * Math.min(outW, outH)))
      ctx.font = `800 ${scaledFont}px sans-serif`
      ctx.fillStyle = textColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(0,0,0,0.65)'
      ctx.shadowBlur = Math.round(scaledFont * 0.35)
      ctx.shadowOffsetY = Math.round(scaledFont * 0.08)

      const yPos =
        textPosition === 'top'
          ? innerY + innerH * 0.12
          : textPosition === 'center'
            ? outH / 2
            : innerY + innerH * 0.88

      ctx.fillText(overlayText, outW / 2, yPos, innerW * 0.9)
      ctx.restore()
    }

    return canvas
  }, [
    originalImage,
    outputDimensions,
    borderSize,
    borderColor,
    format,
    cssFilterString,
    rotate90,
    straighten,
    flipX,
    flipY,
    vignette,
    overlayText,
    textSize,
    textColor,
    textPosition,
  ])

  const handleDownload = async () => {
    if (!originalImage) return
    setIsExporting(true)
    const toastId = toast.loading(`Rendering ${format.toUpperCase()}...`)
    try {
      const canvas = await renderToCanvas()
      const mime = FORMAT_OPTIONS.find((f) => f.id === format)?.mime || 'image/jpeg'
      const blob = await new Promise((res) => canvas.toBlob(res, mime, format === 'png' ? 1.0 : quality / 100))
      if (!blob) throw new Error('Export failed')

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.download = `uploadio-edited-${Date.now()}.${format}`
      link.href = url
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 1000)

      const kb = Math.max(1, Math.round(blob.size / 1024))
      trackEvent('photo_downloaded', { tool: 'photo_editor', format })
      toast.success(`Saved ${format.toUpperCase()} (${kb} KB)`, { id: toastId, icon: '🎉' })
    } catch {
      toast.error('Export failed. Try again.', { id: toastId })
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyPng = async () => {
    if (!originalImage || !navigator.clipboard?.write) {
      toast.error('Clipboard copy is not supported in this browser.')
      return
    }
    try {
      const canvas = await renderToCanvas()
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) throw new Error('Blob failed')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Edited image copied to clipboard!', { icon: '📋' })
    } catch {
      toast.error('Could not copy image.')
    }
  }

  const previewAspectRatio =
    outputDimensions.w && outputDimensions.h ? `${outputDimensions.w} / ${outputDimensions.h}` : undefined

  const straightZoomPreview =
    straighten !== 0 ? 1 + Math.abs(Math.sin((straighten * Math.PI) / 180)) * 0.85 : 1

  const editorTabs = [
    { id: 'filters', label: 'Filters', icon: Sparkles },
    { id: 'adjust', label: 'Adjust', icon: Sliders },
    { id: 'transform', label: 'Crop & Frame', icon: Crop },
    { id: 'export', label: 'Text & Save', icon: Type },
  ]

  const structuredData = [
    generateWebApplicationSchema(
      'Uploadio AI Photo Editor',
      '/photo-editor',
      'Edit photos instantly in your browser: apply color filters, tune brightness & contrast, crop aspect ratios, add frames & text captions, and export in JPG, PNG, or WEBP.'
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Photo Editor', url: '/photo-editor' },
    ]),
  ]

  return (
    <>
      <SEO
        title="Free AI Photo Editor — Filters, Crop, Text & Adjustments Online"
        description="Edit photos instantly in your browser: apply color filters, tune brightness & contrast, crop aspect ratios, add frames & text captions, and export in JPG, PNG, or WEBP."
        url="/photo-editor"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/25 to-pink-50/25 font-sans text-gray-800">
        {!originalImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  AI Photo Editor
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Free</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Filters, lighting, crop, frames & text captions
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-purple-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} theme="blue" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                {/* Try Demo */}
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Test real-time color grading, vignette, crop ratios, and frame overlays immediately:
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

                {/* Feature Cards */}
                <div className="bg-white/90 rounded-3xl p-4 sm:p-5 border border-white shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">1-Click Auto Enhance & Filters</h3>
                      <p className="text-[11px] text-gray-500">8 color presets, vignette, warmth, and lighting sliders.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                      <Frame className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Crop, Borders & Captions</h3>
                      <p className="text-[11px] text-gray-500">Rotate, flip, ratio crop, custom borders & text overlay.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: FULL STUDIO WORKSPACE ================= */
          <section className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-3">
            {/* Top Workspace Bar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              {/* View Mode Switcher */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveView('edited')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'edited' ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Edited</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('split')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'split' ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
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
                  <Eye className="w-3.5 h-3.5" />
                  <span>Original</span>
                </button>
              </div>

              {/* Desktop Tab Switcher */}
              <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {editorTabs.map((tab) => {
                  const Icon = tab.icon
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => resetEdits(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="Reset all edits"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartOver}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyPng}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Main Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Viewport Canvas (7/8 cols) */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex flex-col justify-between min-h-[340px] sm:min-h-[470px]">
                <div className="flex-1 w-full rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                  {activeView === 'original' ? (
                    <div className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 bg-white">
                      <img
                        src={originalImage.preview}
                        alt="Original photo"
                        className="max-w-full max-h-[50vh] w-auto h-auto object-contain block select-none"
                        draggable={false}
                      />
                    </div>
                  ) : activeView === 'split' ? (
                    <div
                      ref={splitContainerRef}
                      className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 select-none cursor-ew-resize bg-white"
                      onMouseDown={(e) => {
                        isDraggingSplitRef.current = true
                        updateSplit(e.clientX)
                      }}
                      onTouchStart={(e) => {
                        isDraggingSplitRef.current = true
                        updateSplit(e.touches[0].clientX)
                      }}
                    >
                      {/* Edited Base */}
                      <img
                        src={originalImage.preview}
                        alt="Edited comparison"
                        className="max-w-full max-h-[50vh] w-auto h-auto object-contain block pointer-events-none"
                        style={{ filter: cssFilterString }}
                      />
                      {vignette > 0 && (
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${(vignette / 100) * 0.85}) 100%)`,
                          }}
                        />
                      )}
                      {/* Original Left Overlay */}
                      <div
                        className="absolute inset-0 bg-white"
                        style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                      >
                        <img
                          src={originalImage.preview}
                          alt="Original comparison"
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
                    /* Live WYSIWYG Edited Preview */
                    <div
                      className="relative inline-flex items-center justify-center rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 transition-all"
                      style={{
                        aspectRatio: aspectId !== 'orig' ? previewAspectRatio : undefined,
                        maxHeight: '50vh',
                        maxWidth: '100%',
                        padding: borderSize > 0 ? `${Math.round(borderSize * 0.6)}px` : 0,
                        backgroundColor: borderSize > 0 ? borderColor : 'transparent',
                      }}
                    >
                      <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
                        <img
                          src={originalImage.preview}
                          alt="Edited preview"
                          className={`${
                            aspectId !== 'orig' ? 'w-full h-full object-cover' : 'max-w-full max-h-[50vh] w-auto h-auto object-contain'
                          } block select-none transition-transform duration-100`}
                          style={{
                            filter: cssFilterString,
                            transform: `rotate(${rotate90 + straighten}deg) scale(${flipX ? -straightZoomPreview : straightZoomPreview}, ${flipY ? -straightZoomPreview : straightZoomPreview})`,
                          }}
                          draggable={false}
                        />

                        {vignette > 0 && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${(vignette / 100) * 0.85}) 100%)`,
                            }}
                          />
                        )}

                        {overlayText.trim() && (
                          <div
                            className={`absolute inset-x-3 flex justify-center pointer-events-none ${
                              textPosition === 'top'
                                ? 'top-4'
                                : textPosition === 'center'
                                  ? 'top-1/2 -translate-y-1/2'
                                  : 'bottom-4'
                            }`}
                          >
                            <span
                              className="font-extrabold text-center break-words max-w-full"
                              style={{
                                color: textColor,
                                fontSize: `${Math.max(12, Math.round(textSize * 0.85))}px`,
                                textShadow: '0 2px 10px rgba(0,0,0,0.65)',
                              }}
                            >
                              {overlayText}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Dimensions & Format Info */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                  <span className="font-mono font-bold text-gray-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {outputDimensions.w} × {outputDimensions.h} px
                  </span>
                  <span className="text-[11px] font-bold text-gray-500">
                    {aspectId === 'orig' ? 'Original Ratio' : `Crop ${aspectId}`} • {format.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Right Control Sidebar (5/4 cols) */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg overflow-hidden flex flex-col">
                {/* Mobile Tab Bar */}
                <div className="grid grid-cols-4 border-b border-gray-100 bg-slate-50/80 p-1.5 gap-1 lg:hidden">
                  {editorTabs.map((tab) => {
                    const Icon = tab.icon
                    const active = activeTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer ${
                          active ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate max-w-full">{tab.label.split(' ')[0]}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* TAB 1: FILTERS & AUTO */}
                  {activeTab === 'filters' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                      <button
                        type="button"
                        onClick={toggleAutoEnhance}
                        className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          autoEnhanced
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200 text-purple-800 hover:border-purple-300'
                        }`}
                      >
                        <Wand2 className="w-4 h-4 text-purple-600" />
                        <span>{autoEnhanced ? '✓ Auto Enhance Applied (Reset)' : '1-Click Auto Enhance'}</span>
                      </button>

                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                          Color Presets
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {FILTER_PRESETS.map((preset) => {
                            const selected = activeFilterId === preset.id
                            const thumbFilter = `brightness(${100 + preset.brightness}%) contrast(${100 + preset.contrast}%) saturate(${100 + preset.saturation}%) sepia(${preset.sepia}%) grayscale(${preset.grayscale}%) hue-rotate(${preset.hue}deg)`
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => applyFilterPreset(preset)}
                                className={`flex items-center gap-2.5 p-2 rounded-2xl border text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-xs'
                                    : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                                }`}
                              >
                                <img
                                  src={originalImage.preview}
                                  alt={preset.name}
                                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-black/10"
                                  style={{ filter: thumbFilter }}
                                />
                                <span className="text-xs font-bold truncate flex-1">{preset.name}</span>
                                {selected && <Check className="w-3.5 h-3.5 text-purple-600 shrink-0" />}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: FINE ADJUSTMENTS */}
                  {activeTab === 'adjust' && (
                    <div className="space-y-3 animate-in fade-in duration-150">
                      {[
                        { label: 'Brightness', value: brightness, set: setBrightness, min: -50, max: 50, icon: Sun },
                        { label: 'Contrast', value: contrast, set: setContrast, min: -50, max: 50, icon: Contrast },
                        { label: 'Saturation', value: saturation, set: setSaturation, min: -100, max: 100, icon: Droplet },
                        { label: 'Warmth / Sepia', value: sepia, set: setSepia, min: 0, max: 80, icon: Palette },
                        { label: 'Hue Shift', value: hue, set: setHue, min: -180, max: 180, icon: Sparkles, suffix: '°' },
                        { label: 'Soft Blur', value: blur, set: setBlur, min: 0, max: 8, step: 0.5, icon: Eye, suffix: 'px' },
                        { label: 'Vignette', value: vignette, set: setVignette, min: 0, max: 80, icon: Layers, suffix: '%' },
                      ].map((ctrl) => {
                        const Icon = ctrl.icon
                        return (
                          <div key={ctrl.label} className="bg-slate-50/80 px-3 py-2 rounded-xl border border-gray-200/70">
                            <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                              <span className="flex items-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 text-purple-600" />
                                {ctrl.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => ctrl.set(0)}
                                className="font-mono text-[11px] text-purple-700 hover:underline cursor-pointer"
                                title="Click to reset"
                              >
                                {ctrl.value > 0 && !ctrl.suffix ? `+${ctrl.value}` : `${ctrl.value}${ctrl.suffix || ''}`}
                              </button>
                            </div>
                            <input
                              type="range"
                              min={ctrl.min}
                              max={ctrl.max}
                              step={ctrl.step || 1}
                              value={ctrl.value}
                              onChange={(e) => ctrl.set(Number(e.target.value))}
                              className="w-full accent-purple-600"
                            />
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* TAB 3: TRANSFORM, CROP & FRAME */}
                  {activeTab === 'transform' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                      {/* Rotate & Flip */}
                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                          Rotate & Flip
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            type="button"
                            onClick={() => setRotate90((r) => (r - 90) % 360)}
                            className="py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> -90°
                          </button>
                          <button
                            type="button"
                            onClick={() => setRotate90((r) => (r + 90) % 360)}
                            className="py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" /> +90°
                          </button>
                          <button
                            type="button"
                            onClick={() => setFlipX((f) => !f)}
                            className={`py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                              flipX ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-gray-200 bg-white hover:bg-gray-50'
                            }`}
                          >
                            <FlipHorizontal className="w-3.5 h-3.5" /> Flip
                          </button>
                          <button
                            type="button"
                            onClick={() => setFlipY((f) => !f)}
                            className={`py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                              flipY ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-gray-200 bg-white hover:bg-gray-50'
                            }`}
                          >
                            <FlipVertical className="w-3.5 h-3.5" /> Flip
                          </button>
                        </div>

                        <div className="mt-3 bg-slate-50 p-3 rounded-xl border border-gray-200/70">
                          <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                            <span>Fine Straighten</span>
                            <span className="font-mono text-purple-600">{straighten}°</span>
                          </div>
                          <input
                            type="range"
                            min={-30}
                            max={30}
                            value={straighten}
                            onChange={(e) => setStraighten(Number(e.target.value))}
                            className="w-full accent-purple-600"
                          />
                        </div>
                      </div>

                      {/* Crop Ratio */}
                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                          Crop Aspect Ratio
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {ASPECT_RATIOS.map((ar) => (
                            <button
                              key={ar.id}
                              type="button"
                              onClick={() => setAspectId(ar.id)}
                              className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                aspectId === ar.id
                                  ? 'border-purple-600 bg-purple-50 text-purple-700'
                                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              {ar.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Frame Border */}
                      <div className="bg-slate-50 p-3 rounded-2xl border border-gray-200/70 space-y-2.5">
                        <div className="flex justify-between text-xs font-bold text-gray-700">
                          <span>Frame Border</span>
                          <span className="font-mono text-purple-600">{borderSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={24}
                          value={borderSize}
                          onChange={(e) => setBorderSize(Number(e.target.value))}
                          className="w-full accent-purple-600"
                        />
                        {borderSize > 0 && (
                          <div className="flex items-center gap-2 pt-1">
                            <span className="text-[11px] font-bold text-gray-500">Color:</span>
                            {['#FFFFFF', '#111827', '#FDF6EC'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setBorderColor(c)}
                                className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                  borderColor === c ? 'border-purple-600 scale-110' : 'border-gray-300'
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                            <input
                              type="color"
                              value={borderColor}
                              onChange={(e) => setBorderColor(e.target.value)}
                              className="w-7 h-7 rounded-lg border border-gray-300 cursor-pointer ml-auto"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: TEXT OVERLAY & EXPORT */}
                  {activeTab === 'export' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                      {/* Text Overlay */}
                      <div className="bg-slate-50 p-3.5 rounded-2xl border border-gray-200/70 space-y-3">
                        <label className="text-xs font-extrabold text-gray-800 flex items-center gap-1.5">
                          <Type className="w-3.5 h-3.5 text-purple-600" />
                          <span>Add Caption / Watermark</span>
                        </label>
                        <input
                          type="text"
                          value={overlayText}
                          onChange={(e) => setOverlayText(e.target.value)}
                          placeholder="Type overlay text..."
                          className="w-full px-3 py-2 text-xs font-semibold border border-gray-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-purple-500/20"
                        />

                        {overlayText.trim() && (
                          <div className="space-y-2.5 pt-1">
                            <div className="grid grid-cols-3 gap-1.5">
                              {['top', 'center', 'bottom'].map((pos) => (
                                <button
                                  key={pos}
                                  type="button"
                                  onClick={() => setTextPosition(pos)}
                                  className={`py-1.5 rounded-lg border text-[11px] font-bold capitalize cursor-pointer ${
                                    textPosition === pos
                                      ? 'bg-purple-600 text-white border-purple-600'
                                      : 'bg-white border-gray-200 text-gray-600'
                                  }`}
                                >
                                  {pos}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <input
                                type="range"
                                min={14}
                                max={48}
                                value={textSize}
                                onChange={(e) => setTextSize(Number(e.target.value))}
                                className="flex-1 accent-purple-600"
                              />
                              <input
                                type="color"
                                value={textColor}
                                onChange={(e) => setTextColor(e.target.value)}
                                className="w-7 h-7 rounded-lg border border-gray-300 cursor-pointer shrink-0"
                                aria-label="Text color"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Format & Export */}
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                            Export Format
                          </span>
                          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                            {FORMAT_OPTIONS.map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setFormat(f.id)}
                                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                  format === f.id ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600'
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
                              <span>Export Quality</span>
                              <span className="font-mono text-purple-600">{quality}%</span>
                            </div>
                            <input
                              type="range"
                              min={40}
                              max={100}
                              value={quality}
                              onChange={(e) => setQuality(Number(e.target.value))}
                              className="w-full accent-purple-600"
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleDownload}
                          disabled={isExporting}
                          className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download {format.toUpperCase()}</span>
                        </button>
                      </div>
                    </div>
                  )}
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
                <Layers className="w-5 h-5 text-purple-600" />
                Complete Browser Photo Editing
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">01 • COLOR & LIGHT</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Filters & Auto Enhance</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Apply 8 studio looks or dial in brightness, contrast, warmth, blur, and vignette.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">02 • CROP & FRAME</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Transform & Borders</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Rotate, straighten horizon tilt, flip, crop to 1:1 / 16:9 / 9:16, and add borders.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-purple-600 font-mono">03 • TEXT & EXPORT</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Captions & HD Save</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Add custom captions, compare live with the Split slider, and download JPG, PNG, or WEBP.</p>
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
                  <h4 className="text-xs font-bold text-slate-900">Are my edits processed privately?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Yes. All filters, transformations, vignette, and text overlays run 100% locally on HTML5 canvas in your browser.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Can I undo or compare my edits before downloading?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Use the <strong>Split</strong> slider in the top toolbar to compare Original vs. Edited side-by-side, or click <strong>Reset</strong> anytime.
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

export default memo(PhotoEditor)
