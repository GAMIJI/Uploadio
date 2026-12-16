import React, { useState, useRef, useEffect, useCallback, memo } from 'react'
import {
  Download, RotateCcw, RefreshCw, Image as ImageIcon, Sparkles,
  CheckCircle, Zap, HelpCircle, Layers, Lock, Shield, Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { trackEvent } from '../utils/analytics'
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas'
import ImageUploader from '../components/ImageUploader'

const FORMAT_OPTIONS = [
  { id: 'jpg', label: 'JPG', mime: 'image/jpeg', badge: 'Smallest photo' },
  { id: 'png', label: 'PNG', mime: 'image/png', badge: 'Lossless + Alpha' },
  { id: 'webp', label: 'WEBP', mime: 'image/webp', badge: 'Modern Web' },
]

const formatBytes = (bytes) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image decode failed'))
    img.src = src
  })

const ImageConverter = () => {
  const [originalImage, setOriginalImage] = useState(null) // { preview, img, origW, origH, origBytes, origFmt }
  const [convertedUrl, setConvertedUrl] = useState(null)
  const [convertedBytes, setConvertedBytes] = useState(0)

  const [targetFormat, setTargetFormat] = useState('png')
  const [quality, setQuality] = useState(92)
  const [jpgFillColor, setJpgFillColor] = useState('#FFFFFF')
  const [activeView, setActiveView] = useState('converted') // 'converted' | 'original'
  const [isProcessing, setIsProcessing] = useState(false)

  const convertedUrlRef = useRef(null)

  const revokeConverted = useCallback(() => {
    if (convertedUrlRef.current) {
      URL.revokeObjectURL(convertedUrlRef.current)
      convertedUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      revokeConverted()
      if (originalImage?.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage.preview)
      }
    }
  }, [revokeConverted, originalImage])

  const runConversion = useCallback(
    async (sourceImg, fmtId, qual, fillHex) => {
      if (!sourceImg) return
      const fmtObj = FORMAT_OPTIONS.find((f) => f.id === fmtId) || FORMAT_OPTIONS[0]
      setIsProcessing(true)
      try {
        const w = sourceImg.naturalWidth || sourceImg.width
        const h = sourceImg.naturalHeight || sourceImg.height
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')

        if (fmtObj.id === 'jpg') {
          ctx.fillStyle = fillHex || '#FFFFFF'
          ctx.fillRect(0, 0, w, h)
        } else {
          ctx.clearRect(0, 0, w, h)
        }

        ctx.drawImage(sourceImg, 0, 0)

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, fmtObj.mime, fmtObj.id === 'png' ? undefined : qual / 100)
        )
        if (!blob) throw new Error('Conversion failed')

        revokeConverted()
        const url = URL.createObjectURL(blob)
        convertedUrlRef.current = url
        setConvertedUrl(url)
        setConvertedBytes(blob.size)
      } catch {
        toast.error('Failed to convert format.')
      } finally {
        setIsProcessing(false)
      }
    },
    [revokeConverted]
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
          const r = await fetch(image.preview)
          origBytes = (await r.blob()).size
        }

        let rawFmt = image.file?.type?.split('/')[1]?.toLowerCase() || 'webp'
        if (rawFmt === 'jpeg') rawFmt = 'jpg'

        // Choose a smart default target format different from the source format
        const nextTarget = rawFmt === 'png' ? 'jpg' : rawFmt === 'jpg' ? 'png' : 'jpg'
        setTargetFormat(nextTarget)
        setOriginalImage({
          preview: image.preview,
          img,
          origW: img.naturalWidth || img.width,
          origH: img.naturalHeight || img.height,
          origBytes,
          origFmt: rawFmt.toUpperCase(),
        })
        setActiveView('converted')
        runConversion(img, nextTarget, quality, jpgFillColor)
      } catch {
        toast.error('Could not load image.')
      }
    },
    [originalImage, quality, jpgFillColor, runConversion]
  )

  const handleUseSample = useCallback(
    (url) => {
      handleImageUpload({ preview: url })
    },
    [handleImageUpload]
  )

  // Live auto-reconvert when targetFormat, quality, or fill color changes
  useEffect(() => {
    if (!originalImage?.img) return
    const timer = setTimeout(() => {
      runConversion(originalImage.img, targetFormat, quality, jpgFillColor)
    }, 60)
    return () => clearTimeout(timer)
  }, [originalImage, targetFormat, quality, jpgFillColor, runConversion])

  const handleStartOver = () => {
    revokeConverted()
    if (originalImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(originalImage.preview)
    }
    setOriginalImage(null)
    setConvertedUrl(null)
    setConvertedBytes(0)
  }

  const handleDownload = () => {
    if (!convertedUrl) return
    const link = document.createElement('a')
    link.download = `uploadio-converted-${Date.now()}.${targetFormat}`
    link.href = convertedUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    trackEvent('photo_downloaded', { tool: 'image_converter', format: targetFormat })
    toast.success(`Downloaded ${targetFormat.toUpperCase()} (${formatBytes(convertedBytes)})`, { icon: '🎉' })
  }

  const structuredData = [
    generateWebApplicationSchema(
      'Uploadio Universal Image Converter',
      '/image-converter',
      'Convert images seamlessly between PNG, JPG, and WEBP directly in your browser. Zero uploads, live size preview, and instant downloads.'
    ),
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Image Converter', url: '/image-converter' },
    ]),
  ]

  return (
    <>
      <SEO
        title="Universal Image Converter — Convert JPG, PNG & WEBP Online"
        description="Convert images seamlessly between PNG, JPG, and WEBP directly in your browser. Zero uploads, live size preview, and instant downloads."
        url="/image-converter"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/25 to-rose-50/25 font-sans text-gray-800">
        {!originalImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-10 space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  Universal Image Converter
                </h1>
                <span className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-orange-800">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Free</span>
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                Instant PNG, JPG & WEBP switching
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-4 sm:p-5 border border-white shadow-xl shadow-orange-500/5 flex flex-col justify-center">
                <ImageUploader onImageUpload={handleImageUpload} theme="orange" compact={true} />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
                {/* Instant Sample */}
                <div className="bg-white/90 rounded-3xl p-5 border border-white shadow-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-500 to-rose-600 text-white flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-gray-900">Try Instant Demo</h2>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Load a sample image to test instant PNG, JPG, and WEBP conversion with live size comparison:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-1.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-orange-50 border border-gray-200 hover:border-orange-300 transition-all text-left cursor-pointer"
                    >
                      <img src="/samples/sample-1.webp" alt="Outdoor sample" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Portrait 1</div>
                        <div className="text-[10px] text-gray-400">WEBP</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUseSample('/samples/sample-2.webp')}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-orange-50 border border-gray-200 hover:border-orange-300 transition-all text-left cursor-pointer"
                    >
                      <img src="/samples/sample-2.webp" alt="Studio sample" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">Portrait 2</div>
                        <div className="text-[10px] text-gray-400">WEBP</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Highlights */}
                <div className="bg-white/90 rounded-3xl p-4 sm:p-5 border border-white shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <RefreshCw className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">1-Click Live Conversion</h3>
                      <p className="text-[11px] text-gray-500">Auto-converts immediately as you switch formats.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-gray-900">Original Resolution Preserved</h3>
                      <p className="text-[11px] text-gray-500">Zero server uploads and custom fill for transparent PNGs.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: LIVE CONVERTER WORKSPACE ================= */
          <section className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-3">
            {/* Top Bar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveView('converted')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'converted' ? 'bg-white text-rose-600 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{targetFormat.toUpperCase()} ({formatBytes(convertedBytes)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('original')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeView === 'original' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Original {originalImage.origFmt} ({formatBytes(originalImage.origBytes)})</span>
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
                  disabled={!convertedUrl || isProcessing}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-rose-500/20 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {targetFormat.toUpperCase()}</span>
                </button>
              </div>
            </div>

            {/* Studio Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Preview Canvas */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-4 flex flex-col justify-between min-h-[340px] sm:min-h-[450px]">
                <div className="flex-1 w-full rounded-2xl bg-slate-100/85 border border-gray-200/70 flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
                  <div className="relative inline-block rounded-xl overflow-hidden shadow-xl ring-1 ring-black/10 bg-white">
                    <img
                      src={activeView === 'original' || !convertedUrl ? originalImage.preview : convertedUrl}
                      alt={activeView === 'original' ? 'Original upload' : 'Converted format preview'}
                      className="max-w-full max-h-[48vh] w-auto h-auto object-contain block select-none"
                      draggable={false}
                    />
                    {isProcessing && (
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-20">
                        <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                  <span className="font-mono font-bold text-gray-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {originalImage.origW} × {originalImage.origH} px
                  </span>
                  <span className="font-mono font-bold text-gray-500">
                    {originalImage.origFmt} ({formatBytes(originalImage.origBytes)}) →{' '}
                    <strong className="text-rose-600">
                      {targetFormat.toUpperCase()} ({formatBytes(convertedBytes)})
                    </strong>
                  </span>
                </div>
              </div>

              {/* Right Controls Sidebar */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                    Target Format
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {FORMAT_OPTIONS.map((f) => {
                      const selected = targetFormat === f.id
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => { setTargetFormat(f.id); setActiveView('converted'); }}
                          className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                            selected
                              ? 'border-rose-500 bg-rose-50/70 text-rose-700 shadow-xs'
                              : 'border-gray-200 bg-white hover:border-gray-300 text-gray-700'
                          }`}
                        >
                          <div className="text-sm font-black">{f.label}</div>
                          <div className="text-[10px] font-medium text-gray-400 mt-0.5">{f.badge}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {targetFormat !== 'png' && (
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-gray-200/70 space-y-2.5">
                    <div className="flex justify-between text-xs font-bold text-gray-700">
                      <span>Output Quality</span>
                      <span className="font-mono text-rose-600">{quality}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full accent-rose-500"
                    />
                  </div>
                )}

                {targetFormat === 'jpg' && (
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-gray-200/70 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-gray-800">Transparency Fill</div>
                      <div className="text-[10px] text-gray-500">Background for PNG → JPG</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {['#FFFFFF', '#000000', '#F3F4F6'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setJpgFillColor(hex)}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            jpgFillColor === hex ? 'border-rose-500 scale-110' : 'border-gray-300'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Fill color ${hex}`}
                        />
                      ))}
                      <input
                        type="color"
                        value={jpgFillColor}
                        onChange={(e) => setJpgFillColor(e.target.value)}
                        className="w-7 h-7 rounded-lg border border-gray-300 cursor-pointer"
                        aria-label="Custom JPG background fill"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-100">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      Ready as {targetFormat.toUpperCase()} • {formatBytes(convertedBytes)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!convertedUrl || isProcessing}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-500 via-rose-500 to-pink-600 hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {targetFormat.toUpperCase()}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Concise Format Guide & FAQs */}
        <section className="bg-white/85 border-t border-slate-200/80 py-12 px-4 mt-6">
          <div className="max-w-5xl mx-auto space-y-10">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-rose-500" />
                Supported Image Formats
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs font-black text-orange-600">JPG / JPEG</span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Best for photos, passport portals, and email attachments with small file sizes.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs font-black text-rose-600">PNG</span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Lossless quality with full transparent background support for logos and cutouts.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs font-black text-pink-600">WEBP</span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Modern format offering smaller file sizes than JPG while keeping crisp clarity.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-rose-500" />
                Frequently Asked Questions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">What happens when converting transparent PNG to JPG?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    JPG does not support transparency, so transparent regions are filled with white (or your chosen fill color).
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Does converting change my image dimensions?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    No. Your original pixel width and height are preserved cleanly during every format conversion.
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

export default memo(ImageConverter)
