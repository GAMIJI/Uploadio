import React, { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react'
import {
  Download, RotateCcw, Maximize2, Image as ImageIcon, Sparkles,
  HelpCircle, Shield, Zap, Link2, Unlink2,
  ArrowLeftRight, Layers, Lock, Loader2, CheckCircle
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { useToolIntegration } from '../utils/useToolIntegration'
import PostActionBar from '../components/common/PostActionBar'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'
import {
  compressImageElement,
  downloadBlobUrl,
  formatFileBytes,
  loadImageElement,
} from '../utils/imageProcessing'

const DPI = 300

const UNIT_OPTIONS = [
  { id: 'px', label: 'PX', step: 1, min: 10 },
  { id: 'mm', label: 'MM', step: 0.5, min: 5 },
  { id: 'cm', label: 'CM', step: 0.1, min: 0.5 },
  { id: 'in', label: 'IN', step: 0.1, min: 0.2 },
]

const MAX_KB_OPTIONS = [
  { id: 'none', label: 'No Limit', kb: null },
  { id: '20', label: '< 20 KB', kb: 20 },
  { id: '50', label: '< 50 KB', kb: 50 },
  { id: '100', label: '< 100 KB', kb: 100 },
  { id: '200', label: '< 200 KB', kb: 200 },
]

const SIZE_PRESETS = [
  { id: 'ig-sq', label: 'Instagram Post', w: 1080, h: 1080, ratio: '1:1', unit: 'px' },
  { id: 'ig-story', label: 'Story / Reels', w: 1080, h: 1920, ratio: '9:16', unit: 'px' },
  { id: 'yt-thumb', label: 'YouTube Thumb', w: 1280, h: 720, ratio: '16:9', unit: 'px' },
  { id: 'hd-1080', label: 'Full HD', w: 1920, h: 1080, ratio: '16:9', unit: 'px' },
  { id: 'passport-mm', label: 'Passport 35×45', w: 35, h: 45, ratio: '35:45', unit: 'mm' },
  { id: 'pan-cm', label: 'Form 3.5×4.5cm', w: 3.5, h: 4.5, ratio: '35:45', unit: 'cm' },
]

const SCALE_PERCENTS = [25, 50, 75, 100, 150]

const FORMAT_OPTIONS = [
  { id: 'jpg', label: 'JPG', mime: 'image/jpeg' },
  { id: 'png', label: 'PNG', mime: 'image/png' },
  { id: 'webp', label: 'WEBP', mime: 'image/webp' },
]

const toPixels = (val, unit) => {
  const n = Number(val)
  if (!Number.isFinite(n) || n <= 0) return 0
  if (unit === 'in') return Math.round(n * DPI)
  if (unit === 'cm') return Math.round((n * DPI) / 2.54)
  if (unit === 'mm') return Math.round((n * DPI) / 25.4)
  return Math.round(n)
}

const fromPixels = (px, unit) => {
  if (!Number.isFinite(px) || px <= 0) return ''
  if (unit === 'in') return String(Math.round((px / DPI) * 100) / 100)
  if (unit === 'cm') return String(Math.round(((px * 2.54) / DPI) * 10) / 10)
  if (unit === 'mm') return String(Math.round(((px * 25.4) / DPI) * 10) / 10)
  return String(Math.round(px))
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

const resizeImageCore = async (sourceImg, { targetW, targetH, format, quality, fitMode, targetMaxKb }) => {
  const w = Math.max(10, Math.min(8000, Math.round(targetW)))
  const h = Math.max(10, Math.min(8000, Math.round(targetH)))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const effectiveMime =
    targetMaxKb && format === 'png'
      ? 'image/jpeg'
      : FORMAT_OPTIONS.find((f) => f.id === format)?.mime || 'image/jpeg'

  if (effectiveMime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, w, h)
  }

  if (fitMode === 'cover') {
    drawCoverToCanvas(ctx, sourceImg, w, h)
  } else {
    ctx.drawImage(sourceImg, 0, 0, w, h)
  }

  if (targetMaxKb) {
    const res = await compressImageElement(canvas, {
      compressMode: 'targetKb',
      maxKb: targetMaxKb,
      mime: effectiveMime,
    })
    return {
      url: res.url,
      bytes: res.bytes,
      outW: res.width,
      outH: res.height,
      ext: effectiveMime === 'image/webp' ? 'webp' : 'jpg',
    }
  }

  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), effectiveMime, effectiveMime === 'image/png' ? undefined : quality / 100)
  )
  if (!blob) throw new Error('Resize failed')

  return {
    url: URL.createObjectURL(blob),
    bytes: blob.size,
    outW: w,
    outH: h,
    ext: format,
  }
}

const ImageResizer = ({
  defaultUnit = 'px',
  pageHeading = 'Smart Image Resizer',
  seoTitle = 'Smart Image Resizer — Resize PX, CM, MM, Inches & Batch Online',
  seoDescription = 'Resize single or batch images in px, cm, mm, or inches at 300 DPI. Lock max KB size (<20 KB, <50 KB) and convert JPG, PNG, or WEBP free in browser.',
  seoUrl = '/image-resizer',
} = {}) => {
  const [originalImage, setOriginalImage] = useState(null)
  const [batchItems, setBatchItems] = useState([]) // [{ id, name, preview, img, origW, origH, origBytes, resizedUrl, resizedBytes, outW, outH, ext }]

  const [unit, setUnit] = useState(defaultUnit)
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [lockAspect, setLockAspect] = useState(true)
  const [fitMode, setFitMode] = useState('cover')
  const [format, setFormat] = useState('jpg')
  const [quality, setQuality] = useState(90)
  const [targetMaxKb, setTargetMaxKb] = useState(null)
  const [batchScalePct, setBatchScalePct] = useState(null) // optional percentage override for batch

  const [resizedDataUrl, setResizedDataUrl] = useState(null)
  const [resizedBytes, setResizedBytes] = useState(0)
  const [actualOutDims, setActualOutDims] = useState({ w: 0, h: 0 })
  const [activeView, setActiveView] = useState('resized')
  const [isProcessing, setIsProcessing] = useState(false)

  const resizedUrlRef = useRef(null)
  const batchRef = useRef([])

  useEffect(() => {
    batchRef.current = batchItems
  }, [batchItems])

  const revokeResized = useCallback(() => {
    if (resizedUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(resizedUrlRef.current)
      resizedUrlRef.current = null
    }
  }, [])

  const revokeBatch = useCallback((items) => {
    items.forEach((it) => {
      if (it.preview?.startsWith('blob:')) URL.revokeObjectURL(it.preview)
      if (it.resizedUrl?.startsWith('blob:')) URL.revokeObjectURL(it.resizedUrl)
    })
  }, [])

  useEffect(() => {
    return () => {
      revokeResized()
      revokeBatch(batchRef.current)
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [originalImage, revokeResized, revokeBatch])

  const pxWidth = useMemo(() => toPixels(width, unit), [width, unit])
  const pxHeight = useMemo(() => toPixels(height, unit), [height, unit])

  const renderSingleResized = useCallback(
    async (sourceImg, targetW, targetH, fmt, qual, mode, maxKb) => {
      if (!sourceImg || !targetW || !targetH || targetW <= 0 || targetH <= 0) return
      setIsProcessing(true)
      try {
        const res = await resizeImageCore(sourceImg, {
          targetW,
          targetH,
          format: fmt,
          quality: qual,
          fitMode: mode,
          targetMaxKb: maxKb,
        })
        revokeResized()
        resizedUrlRef.current = res.url
        setResizedDataUrl(res.url)
        setResizedBytes(res.bytes)
        setActualOutDims({ w: res.outW, h: res.outH })
      } catch {
        toast.error('Resize failed for these dimensions.')
      } finally {
        setIsProcessing(false)
      }
    },
    [revokeResized]
  )

  const handleImageUpload = useCallback(
    (image) => {
      if (!image?.preview) return
      revokeBatch(batchRef.current)
      setBatchItems([])
      setBatchScalePct(null)

      loadImageElement(image.preview)
        .then((img) => {
          if (originalImage?.preview?.startsWith('blob:')) {
            URL.revokeObjectURL(originalImage.preview)
          }
          const origW = img.naturalWidth || img.width
          const origH = img.naturalHeight || img.height
          const origKb = image.file ? Math.max(1, Math.round(image.file.size / 1024)) : 0
          setOriginalImage({ ...image, img, origW, origH, origKb })
          setWidth(fromPixels(origW, unit))
          setHeight(fromPixels(origH, unit))
          setLockAspect(true)
          setActiveView('resized')
        })
        .catch(() => toast.error('Could not load image file.'))
    },
    [originalImage, unit, revokeBatch]
  )

  const handleBatchUpload = useCallback(
    async (images) => {
      if (!images?.length) return
      if (images.length === 1) {
        handleImageUpload(images[0])
        return
      }

      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
      revokeResized()
      setOriginalImage(null)
      setResizedDataUrl(null)
      revokeBatch(batchRef.current)
      setIsProcessing(true)

      try {
        const loaded = await Promise.all(
          images.slice(0, 20).map(async (item, idx) => {
            const img = await loadImageElement(item.preview)
            return {
              id: `${Date.now()}-${idx}`,
              name: item.name || `photo-${idx + 1}.jpg`,
              preview: item.preview,
              img,
              origW: img.naturalWidth || img.width,
              origH: img.naturalHeight || img.height,
              origBytes: item.file?.size || 0,
              resizedUrl: null,
              resizedBytes: 0,
              outW: 0,
              outH: 0,
              ext: format,
            }
          })
        )

        const first = loaded[0]
        setUnit('px')
        setWidth(String(first.origW))
        setHeight(String(first.origH))
        setBatchScalePct(100)
        setBatchItems(loaded)
        toast.success(`Loaded ${loaded.length} images for batch resize!`)
      } catch {
        toast.error('Failed to load batch images.')
      } finally {
        setIsProcessing(false)
      }
    },
    [handleImageUpload, originalImage, revokeResized, revokeBatch, format]
  )

  useToolIntegration(Boolean(originalImage || batchItems.length > 0), handleImageUpload)

  const handleUseSample = useCallback(
    (url) => {
      handleImageUpload({ preview: url, name: 'sample.webp' })
    },
    [handleImageUpload]
  )

  // Live single re-render
  useEffect(() => {
    if (!originalImage?.img || !pxWidth || !pxHeight) return
    const timer = setTimeout(() => {
      renderSingleResized(originalImage.img, pxWidth, pxHeight, format, quality, fitMode, targetMaxKb)
    }, 80)
    return () => clearTimeout(timer)
  }, [originalImage, pxWidth, pxHeight, format, quality, fitMode, targetMaxKb, renderSingleResized])

  // Live batch re-render
  useEffect(() => {
    if (!batchItems.length) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setIsProcessing(true)
      try {
        const updated = await Promise.all(
          batchItems.map(async (item) => {
            if (item.resizedUrl?.startsWith('blob:')) URL.revokeObjectURL(item.resizedUrl)
            const tW = batchScalePct
              ? Math.max(10, Math.round((item.origW * batchScalePct) / 100))
              : pxWidth || item.origW
            const tH = batchScalePct
              ? Math.max(10, Math.round((item.origH * batchScalePct) / 100))
              : lockAspect
              ? Math.max(10, Math.round(tW / (item.origW / item.origH)))
              : pxHeight || item.origH

            const res = await resizeImageCore(item.img, {
              targetW: tW,
              targetH: tH,
              format,
              quality,
              fitMode,
              targetMaxKb,
            })
            return {
              ...item,
              resizedUrl: res.url,
              resizedBytes: res.bytes,
              outW: res.outW,
              outH: res.outH,
              ext: res.ext,
            }
          })
        )
        if (!cancelled) setBatchItems(updated)
      } catch {
        // Ignore transient batch error
      } finally {
        if (!cancelled) setIsProcessing(false)
      }
    }, 120)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [batchItems.length, pxWidth, pxHeight, batchScalePct, lockAspect, format, quality, fitMode, targetMaxKb]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleUnitChange = (nextUnit) => {
    const curW = pxWidth || originalImage?.origW || 1000
    const curH = pxHeight || originalImage?.origH || 1000
    setUnit(nextUnit)
    setWidth(fromPixels(curW, nextUnit))
    setHeight(fromPixels(curH, nextUnit))
  }

  const handleWidthChange = (val) => {
    setBatchScalePct(null)
    setWidth(val)
    const targetPx = toPixels(val, unit)
    const refRatio = originalImage
      ? originalImage.origW / originalImage.origH
      : batchItems[0]
      ? batchItems[0].origW / batchItems[0].origH
      : null
    if (lockAspect && refRatio && targetPx > 0) {
      setHeight(fromPixels(Math.max(1, Math.round(targetPx / refRatio)), unit))
    }
  }

  const handleHeightChange = (val) => {
    setBatchScalePct(null)
    setHeight(val)
    const targetPx = toPixels(val, unit)
    const refRatio = originalImage
      ? originalImage.origW / originalImage.origH
      : batchItems[0]
      ? batchItems[0].origW / batchItems[0].origH
      : null
    if (lockAspect && refRatio && targetPx > 0) {
      setWidth(fromPixels(Math.max(1, Math.round(targetPx * refRatio)), unit))
    }
  }

  const applyScalePercent = (pct) => {
    if (batchItems.length > 0) {
      setBatchScalePct(pct)
      const first = batchItems[0]
      const w = Math.max(10, Math.round((first.origW * pct) / 100))
      const h = Math.max(10, Math.round((first.origH * pct) / 100))
      setWidth(fromPixels(w, unit))
      setHeight(fromPixels(h, unit))
      toast.success(`Batch scaled to ${pct}%`)
      return
    }
    if (!originalImage) return
    const w = Math.max(1, Math.round((originalImage.origW * pct) / 100))
    const h = Math.max(1, Math.round((originalImage.origH * pct) / 100))
    setWidth(fromPixels(w, unit))
    setHeight(fromPixels(h, unit))
    toast.success(`Scaled to ${pct}% (${w}×${h} px)`)
  }

  const applyPreset = (preset) => {
    setBatchScalePct(null)
    setLockAspect(false)
    setFitMode('cover')
    setUnit(preset.unit || 'px')
    setWidth(String(preset.w))
    setHeight(String(preset.h))
    setActiveView('resized')
    toast.success(`${preset.label}: ${preset.w}×${preset.h} ${preset.unit || 'px'}`)
  }

  const swapDimensions = () => {
    setBatchScalePct(null)
    setWidth(height)
    setHeight(width)
  }

  const resetDimensions = () => {
    const src = originalImage || batchItems[0]
    if (!src) return
    setBatchScalePct(batchItems.length ? 100 : null)
    setLockAspect(true)
    setTargetMaxKb(null)
    setWidth(fromPixels(src.origW, unit))
    setHeight(fromPixels(src.origH, unit))
  }

  const handleStartOver = () => {
    revokeResized()
    revokeBatch(batchItems)
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    setBatchItems([])
    setResizedDataUrl(null)
    setWidth('')
    setHeight('')
    setResizedBytes(0)
    setTargetMaxKb(null)
  }

  const handleDownload = () => {
    if (!resizedDataUrl) return
    const ext = targetMaxKb && format === 'png' ? 'jpg' : format
    downloadBlobUrl(resizedDataUrl, `uploadio-${actualOutDims.w || pxWidth}x${actualOutDims.h || pxHeight}.${ext}`)
    trackEvent('photo_downloaded', { tool: 'image_resizer', format: ext, unit, maxKb: targetMaxKb })
    toast.success(
      `Downloaded ${actualOutDims.w || pxWidth}×${actualOutDims.h || pxHeight}px (${formatFileBytes(resizedBytes)})`,
      { icon: '🎉' }
    )
  }

  const handleDownloadAllBatch = () => {
    batchItems.forEach((item, idx) => {
      if (!item.resizedUrl) return
      setTimeout(() => {
        const baseName = item.name.replace(/\.[^.]+$/, '')
        downloadBlobUrl(item.resizedUrl, `${baseName}-${item.outW}x${item.outH}.${item.ext}`)
      }, idx * 140)
    })
    trackEvent('batch_resize_download', { count: batchItems.length, format, unit })
    toast.success(`Downloading ${batchItems.length} resized images!`)
  }

  const activeScalePct = useMemo(() => {
    if (batchItems.length > 0) return batchScalePct
    if (!originalImage || !pxWidth) return null
    const pct = Math.round((pxWidth / originalImage.origW) * 100)
    return Number.isFinite(pct) ? pct : null
  }, [originalImage, batchItems.length, batchScalePct, pxWidth])

  const unitMeta = UNIT_OPTIONS.find((u) => u.id === unit) || UNIT_OPTIONS[0]
  const hasWorkspace = Boolean(originalImage || batchItems.length > 0)

  const structuredData = [
    generateWebApplicationSchema(
      pageHeading,
      seoUrl,
      seoDescription
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: pageHeading, url: seoUrl },
    ]),
  ]

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDescription}
        url={seoUrl}
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/25 to-indigo-50/30 font-sans text-gray-800">
        {!hasWorkspace ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  {pageHeading}
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>PX • CM • MM • Batch + KB Lock</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Drop 1 or up to 20 images at once
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-blue-500/5 flex flex-col justify-center">
                <ImageUploader
                  onImageUpload={(payload) => (Array.isArray(payload) ? handleBatchUpload(payload) : handleImageUpload(payload))}
                  multiple={true}
                  theme="blue"
                  compact={true}
                />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Test pixel / centimeter resizing, presets, and KB targets with a sample photo:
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

                <div className="bg-white/90 rounded-3xl p-4 sm:p-5 border border-white shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">PX, CM, MM &amp; Inches @ 300 DPI</h3>
                      <p className="text-[11px] text-gray-500">Exact government form &amp; print dimensions.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Batch Mode + Max KB Lock</h3>
                      <p className="text-[11px] text-gray-500">Resize up to 20 images under 50 KB / 100 KB at once.</p>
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
              {batchItems.length > 0 ? (
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-800">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Batch Resize ({batchItems.length} photos)</span>
                  {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />}
                </div>
              ) : (
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveView('resized')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeView === 'resized' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Resized ({actualOutDims.w || pxWidth}×{actualOutDims.h || pxHeight})</span>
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
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleStartOver}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Photo</span>
                </button>
                {batchItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleDownloadAllBatch}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download All ({batchItems.length})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!resizedDataUrl || isProcessing}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download {(targetMaxKb && format === 'png' ? 'JPG' : format).toUpperCase()}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Main Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Preview Canvas OR Batch Grid */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex flex-col justify-between min-h-[340px] sm:min-h-[460px]">
                {batchItems.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[62vh] overflow-y-auto p-1">
                    {batchItems.map((it) => (
                      <div key={it.id} className="p-2.5 rounded-2xl border border-gray-200 bg-slate-50 flex flex-col gap-2">
                        <div className="h-28 rounded-xl bg-white border border-gray-100 flex items-center justify-center overflow-hidden p-1">
                          <img src={it.resizedUrl || it.preview} alt={it.name} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="text-[11px] font-bold text-gray-800 truncate">{it.name}</div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-gray-500 -mt-1">
                          <span>{it.outW || it.origW}×{it.outH || it.origH}</span>
                          <span className="font-bold text-emerald-700">{formatFileBytes(it.resizedBytes || it.origBytes)}</span>
                        </div>
                        <button
                          type="button"
                          disabled={!it.resizedUrl}
                          onClick={() => {
                            const baseName = it.name.replace(/\.[^.]+$/, '')
                            downloadBlobUrl(it.resizedUrl, `${baseName}-${it.outW}x${it.outH}.${it.ext}`)
                          }}
                          className="w-full py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-gray-200 text-[11px] font-bold text-blue-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Save
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="flex-1 w-full rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                      <div className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 bg-white">
                        <img
                          src={activeView === 'original' ? originalImage.preview : (resizedDataUrl || originalImage.preview)}
                          alt={activeView === 'original' ? 'Original image preview' : 'Resized image preview'}
                          className="max-w-full max-h-[48vh] w-auto h-auto object-contain block select-none"
                          draggable={false}
                        />
                        {isProcessing && (
                          <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                      <span className="font-mono font-bold text-gray-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {activeView === 'original'
                          ? `${originalImage.origW} × ${originalImage.origH} px`
                          : `${actualOutDims.w || pxWidth} × ${actualOutDims.h || pxHeight} px • ${(targetMaxKb && format === 'png' ? 'JPG' : format).toUpperCase()} (${formatFileBytes(resizedBytes)})`}
                      </span>
                      {activeScalePct && (
                        <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                          {activeScalePct}% of original width
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Controls Panel */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                {/* Unit Switcher + Reset */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                      {UNIT_OPTIONS.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleUnitChange(u.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer transition-all ${
                            unit === u.id ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          {u.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={resetDimensions}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">
                        Width ({unit})
                      </label>
                      <input
                        type="number"
                        step={unitMeta.step}
                        min={unitMeta.min}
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
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">
                        Height ({unit})
                      </label>
                      <input
                        type="number"
                        step={unitMeta.step}
                        min={unitMeta.min}
                        value={height}
                        onChange={(e) => handleHeightChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  {unit !== 'px' && (
                    <div className="text-[10px] font-mono font-bold text-blue-700 mt-1.5">
                      @ 300 DPI = {pxWidth} × {pxHeight} px
                    </div>
                  )}

                  {/* Aspect Lock & Fit Mode */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !lockAspect
                        setLockAspect(next)
                        const ref = originalImage || batchItems[0]
                        if (next && pxWidth > 0 && ref) {
                          const ratio = ref.origW / ref.origH
                          setHeight(fromPixels(Math.max(1, Math.round(pxWidth / ratio)), unit))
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
                    Social &amp; Exam Presets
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
                          {p.w}×{p.h} {p.unit} ({p.ratio})
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Max File Size KB Lock */}
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-1.5">
                    Optional Max File Size (KB Lock)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MAX_KB_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTargetMaxKb(opt.kb)}
                        className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                          targetMaxKb === opt.kb
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {opt.label}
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

                  {format !== 'png' && !targetMaxKb && (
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

                  {batchItems.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleDownloadAllBatch}
                      disabled={isProcessing}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download All ({batchItems.length} Files)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={!resizedDataUrl || isProcessing}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        Download {(targetMaxKb && format === 'png' ? 'JPG' : format).toUpperCase()} ({formatFileBytes(resizedBytes)})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {originalImage && (
              <PostActionBar
                currentPath="/image-resizer"
                getTransferImage={() => resizedDataUrl}
              />
            )}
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
                    <div className="text-xs font-mono font-bold text-blue-600 mt-0.5">{p.w} × {p.h} {p.unit}</div>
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
                  <h4 className="text-xs font-bold text-slate-900">How do I resize an image in cm or mm for a form?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Switch the unit toggle from <strong>PX</strong> to <strong>CM</strong> or <strong>MM</strong> — Uploadio automatically computes exact 300 DPI pixel dimensions and lets you lock the max file size under 50 KB or 20 KB.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">How do I avoid stretching when changing aspect ratios?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    When picking a preset or unlocking the aspect ratio, keep <strong>Crop Fit</strong> enabled so Uploadio center-crops cleanly instead of squishing the subject.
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
