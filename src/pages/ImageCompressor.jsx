import React, { useState, useRef, useEffect, useCallback, memo } from 'react'
import {
  Download, RotateCcw, Sliders, Image as ImageIcon, Zap,
  HelpCircle, Layers, Lock, Shield, SplitSquareHorizontal,
  ArrowRight, Loader2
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
  formatFileBytes as formatBytes,
  loadImageElement as loadImage,
} from '../utils/imageProcessing'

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

const ImageCompressor = ({
  defaultTargetKb = null,
  pageHeading = 'Smart Image Compressor',
  seoTitle = 'Smart Image Compressor — Shrink JPG, WEBP & PNG Online',
  seoDescription = 'Compress images instantly in your browser. Adjust quality live or target exact KB limits (<20 KB, <50 KB, <100 KB) with zero server uploads.',
  seoUrl = '/image-compressor',
} = {}) => {
  const [originalImage, setOriginalImage] = useState(null) // single mode
  const [compressedUrl, setCompressedUrl] = useState(null)
  const [compressedBytes, setCompressedBytes] = useState(0)
  const [outputDims, setOutputDims] = useState({ w: 0, h: 0 })

  // Multi-image batch state: [{ id, name, preview, img, origBytes, compressedUrl, compressedBytes, ext }]
  const [batchItems, setBatchItems] = useState([])

  const [mode, setMode] = useState(defaultTargetKb ? 'targetKb' : 'quality') // 'quality' | 'targetKb'
  const [quality, setQuality] = useState(75)
  const [targetKb, setTargetKb] = useState(defaultTargetKb || 100)
  const [outputFormat, setOutputFormat] = useState('image/jpeg')

  const [activeView, setActiveView] = useState('compressed') // 'compressed' | 'split' | 'original'
  const [splitPos, setSplitPos] = useState(50)
  const [isCompressing, setIsCompressing] = useState(false)

  const compressedUrlRef = useRef(null)
  const batchRef = useRef([])
  const splitContainerRef = useRef(null)
  const isDraggingSplitRef = useRef(false)

  useEffect(() => {
    if (defaultTargetKb) {
      setMode('targetKb')
      setTargetKb(defaultTargetKb)
    }
  }, [defaultTargetKb])

  const revokeCompressed = useCallback(() => {
    if (compressedUrlRef.current) {
      URL.revokeObjectURL(compressedUrlRef.current)
      compressedUrlRef.current = null
    }
  }, [])

  const revokeBatch = useCallback((items) => {
    items.forEach((it) => {
      if (it.preview?.startsWith('blob:')) URL.revokeObjectURL(it.preview)
      if (it.compressedUrl?.startsWith('blob:')) URL.revokeObjectURL(it.compressedUrl)
    })
  }, [])

  useEffect(() => {
    batchRef.current = batchItems
  }, [batchItems])

  useEffect(() => {
    return () => {
      revokeCompressed()
      revokeBatch(batchRef.current)
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [revokeCompressed, revokeBatch, originalImage])

  const runCompression = useCallback(
    async (sourceImg, { compressMode, qual, maxKb, mime }) => {
      if (!sourceImg) return
      setIsCompressing(true)
      try {
        const res = await compressImageElement(sourceImg, { compressMode, qual, maxKb, mime })
        revokeCompressed()
        compressedUrlRef.current = res.url
        setCompressedUrl(res.url)
        setCompressedBytes(res.bytes)
        setOutputDims({ w: res.width, h: res.height })
      } catch {
        toast.error('Failed to compress image.')
      } finally {
        setIsCompressing(false)
      }
    },
    [revokeCompressed]
  )

  const compressBatchList = useCallback(async (items, settings) => {
    if (!items.length) return
    setIsCompressing(true)
    try {
      const updated = await Promise.all(
        items.map(async (item) => {
          const res = await compressImageElement(item.img, settings)
          if (item.compressedUrl?.startsWith('blob:')) URL.revokeObjectURL(item.compressedUrl)
          const ext = FORMAT_OPTIONS.find((f) => f.id === res.effectiveMime)?.ext || 'jpg'
          return { ...item, compressedUrl: res.url, compressedBytes: res.bytes, ext }
        })
      )
      setBatchItems(updated)
    } catch {
      toast.error('Failed while compressing batch.')
    } finally {
      setIsCompressing(false)
    }
  }, [])

  const handleImageUpload = useCallback(
    async (payload) => {
      const list = Array.isArray(payload) ? payload : [payload]
      const valid = list.filter((it) => it?.preview).slice(0, 20)
      if (!valid.length) return

      // Multi-file batch mode
      if (valid.length > 1) {
        try {
          revokeBatch(batchRef.current)
          setOriginalImage(null)
          revokeCompressed()

          const loaded = await Promise.all(
            valid.map(async (it, idx) => {
              const img = await loadImage(it.preview)
              return {
                id: `${Date.now()}-${idx}`,
                name: it.file?.name || `photo-${idx + 1}.jpg`,
                preview: it.preview,
                img,
                origBytes: it.file?.size || 0,
                compressedUrl: null,
                compressedBytes: 0,
                ext: 'jpg',
              }
            })
          )
          await compressBatchList(loaded, {
            compressMode: mode,
            qual: quality,
            maxKb: targetKb,
            mime: outputFormat,
          })
          toast.success(`Compressed ${loaded.length} photos!`, { icon: '⚡' })
        } catch {
          toast.error('Could not load one or more files.')
        }
        return
      }

      // Single-file interactive studio mode
      const image = valid[0]
      try {
        revokeBatch(batchRef.current)
        setBatchItems([])

        const img = await loadImage(image.preview)
        if (originalImage?.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(originalImage.preview)
        }

        let origBytes = image.file?.size || 0
        if (!origBytes) {
          const resp = await fetch(image.preview)
          origBytes = (await resp.blob()).size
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
    [originalImage, mode, quality, targetKb, outputFormat, runCompression, compressBatchList, revokeBatch, revokeCompressed]
  )

  useToolIntegration(Boolean(originalImage) || batchItems.length > 0, handleImageUpload)

  const handleUseSample = useCallback(
    (sampleUrl) => handleImageUpload({ preview: sampleUrl }),
    [handleImageUpload]
  )

  // Live auto re-compress for single image OR batch queue when settings change
  useEffect(() => {
    if (originalImage?.img) {
      const timer = setTimeout(() => {
        runCompression(originalImage.img, {
          compressMode: mode,
          qual: quality,
          maxKb: targetKb,
          mime: outputFormat,
        })
      }, 80)
      return () => clearTimeout(timer)
    }
  }, [originalImage, mode, quality, targetKb, outputFormat, runCompression])

  const applyBatchSettings = () => {
    if (!batchItems.length) return
    compressBatchList(batchItems, {
      compressMode: mode,
      qual: quality,
      maxKb: targetKb,
      mime: outputFormat,
    })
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

  const handleStartOver = () => {
    revokeCompressed()
    revokeBatch(batchRef.current)
    setBatchItems([])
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
    downloadBlobUrl(compressedUrl, `uploadio-compressed-${Date.now()}.${activeExt}`)
    trackEvent('photo_downloaded', { tool: 'image_compressor', format: activeExt })
    toast.success(`Downloaded ${activeExt.toUpperCase()} (${formatBytes(compressedBytes)})`, { icon: '🎉' })
  }

  const handleDownloadAllBatch = () => {
    batchItems.forEach((item, idx) => {
      if (!item.compressedUrl) return
      setTimeout(() => {
        const base = item.name.replace(/\.[^/.]+$/, '')
        downloadBlobUrl(item.compressedUrl, `${base}-compressed.${item.ext}`)
      }, idx * 180)
    })
    trackEvent('photo_downloaded', { tool: 'image_compressor_batch', format: activeExt })
    toast.success(`Downloading ${batchItems.length} compressed files!`, { icon: '📦' })
  }

  const savingsPct =
    originalImage?.origBytes && compressedBytes
      ? Math.round((1 - compressedBytes / originalImage.origBytes) * 100)
      : 0

  const batchTotalOrig = batchItems.reduce((s, it) => s + (it.origBytes || 0), 0)
  const batchTotalNew = batchItems.reduce((s, it) => s + (it.compressedBytes || 0), 0)
  const batchSavingsPct =
    batchTotalOrig && batchTotalNew ? Math.round((1 - batchTotalNew / batchTotalOrig) * 100) : 0

  const structuredData = [
    generateWebApplicationSchema(pageHeading, seoUrl, seoDescription),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: pageHeading, url: seoUrl },
    ]),
  ]

  return (
    <>
      <SEO title={seoTitle} description={seoDescription} url={seoUrl} structuredData={structuredData} />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/25 to-teal-50/25 font-sans text-gray-800">
        {!originalImage && batchItems.length === 0 ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  {pageHeading}
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Single &amp; Batch</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Quality slider &amp; exact Target KB compression (up to 20 photos)
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-emerald-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} multiple={true} theme="emerald" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Upload 1 photo for split compare or drop multiple photos to batch-compress all at once:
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
                      <h3 className="text-xs font-extrabold text-gray-900">Batch Mode Built-In</h3>
                      <p className="text-[11px] text-gray-500">Select up to 20 images simultaneously — zero server uploads.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : batchItems.length > 0 ? (
          /* ================= PHASE 2B: BATCH COMPRESSION STUDIO ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 py-4 space-y-4">
            <div className="bg-white/95 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-black text-gray-900">
                  Batch Queue ({batchItems.length} photos)
                </span>
                <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  {formatBytes(batchTotalOrig)} → {formatBytes(batchTotalNew)} ({batchSavingsPct > 0 ? `-${batchSavingsPct}%` : 'Done'})
                </span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleStartOver}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Batch</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAllBatch}
                  disabled={isCompressing}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download All</span>
                </button>
              </div>
            </div>

            {/* Batch Global Controls */}
            <div className="bg-white/95 rounded-2xl border border-gray-200/80 shadow-sm p-4 flex flex-wrap items-center gap-4">
              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMode('quality')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    mode === 'quality' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Quality %
                </button>
                <button
                  type="button"
                  onClick={() => setMode('targetKb')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    mode === 'targetKb' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Target KB
                </button>
              </div>

              {mode === 'quality' ? (
                <div className="flex items-center gap-2 min-w-[180px]">
                  <span className="text-xs font-bold text-gray-600">{quality}%</span>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-36 accent-emerald-600"
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {TARGET_KB_PRESETS.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTargetKb(p.kb)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                        targetKb === p.kb
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-gray-200 text-gray-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={applyBatchSettings}
                disabled={isCompressing}
                className="ml-auto px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isCompressing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Re-Compress Batch</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {batchItems.map((item) => {
                const pct =
                  item.origBytes && item.compressedBytes
                    ? Math.round((1 - item.compressedBytes / item.origBytes) * 100)
                    : 0
                return (
                  <div
                    key={item.id}
                    className="bg-white/95 rounded-2xl border border-gray-200/80 p-3 shadow-xs flex items-center gap-3"
                  >
                    <img
                      src={item.compressedUrl || item.preview}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-gray-900 truncate">{item.name}</div>
                      <div className="text-[11px] font-mono text-gray-500 mt-0.5">
                        {formatBytes(item.origBytes)} →{' '}
                        <strong className="text-emerald-700">{formatBytes(item.compressedBytes)}</strong>
                      </div>
                      {pct > 0 && (
                        <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          -{pct}% saved
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const base = item.name.replace(/\.[^/.]+$/, '')
                        downloadBlobUrl(item.compressedUrl, `${base}-compressed.${item.ext}`)
                        trackEvent('photo_downloaded', { tool: 'image_compressor_batch', format: item.ext })
                      }}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer shrink-0"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        ) : (
          /* ================= PHASE 2A: SINGLE LIVE COMPRESSOR STUDIO ================= */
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
                      Automatically optimizes quality &amp; dimensions to fit under <strong>{targetKb} KB</strong>.
                    </p>
                  </div>
                )}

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

            <PostActionBar currentPath="/image-compressor" getTransferImage={() => compressedUrl} />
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
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Single &amp; Batch Mode</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Compress 1 photo with split-compare or drop up to 20 photos at once.</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-black text-emerald-600 font-mono">03 • VERIFY &amp; SAVE</span>
                  <h3 className="text-xs font-bold text-slate-900 mt-1">Instant Download</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Verify exact file size before downloading JPG or WEBP.</p>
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
