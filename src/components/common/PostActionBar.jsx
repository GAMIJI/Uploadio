import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Share2, Check, Copy, ArrowRight,
  IdCard, Sparkles, FileText, Minimize2, Maximize2, RefreshCw, Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import { trackEvent } from '../../utils/analytics'

const HANDOFF_TOOLS = [
  { path: '/passport-photo-maker', label: 'Passport Photo', icon: IdCard },
  { path: '/background-remover', label: 'Remove BG', icon: Sparkles },
  { path: '/image-compressor', label: 'Compress <50 KB', icon: Minimize2 },
  { path: '/id-pdf-maker', label: 'ID & PDF Maker', icon: FileText },
  { path: '/image-resizer', label: 'Resize', icon: Maximize2 },
  { path: '/image-converter', label: 'Convert Format', icon: RefreshCw },
]

const SHARE_URL = 'https://uploadio.in'
const SHARE_TEXT =
  'Free & Ad-Free AI Passport Photo Maker, Background Remover & <50 KB Compressor (no watermark): https://uploadio.in'

const PostActionBar = ({
  currentPath,
  getTransferImage,
}) => {
  const navigate = useNavigate()
  const [transferringTo, setTransferringTo] = useState(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const targetTools = HANDOFF_TOOLS.filter((t) => t.path !== currentPath).slice(0, 4)

  const handleHandoff = async (toolPath) => {
    if (!getTransferImage || transferringTo) return
    setTransferringTo(toolPath)
    try {
      const dataUrlOrUrl = await getTransferImage()
      if (!dataUrlOrUrl) {
        toast.error('Please wait until the photo finishes processing.')
        return
      }
      trackEvent('tool_handoff', { from: currentPath, to: toolPath })
      navigate(toolPath, {
        state: {
          transferredImage: dataUrlOrUrl,
          fileName: `uploadio-${Date.now()}.png`,
        },
      })
    } catch {
      toast.error('Could not pass photo to next tool.')
    } finally {
      setTransferringTo(null)
    }
  }

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL)
      setCopiedLink(true)
      trackEvent('share_clicked', { method: 'copy_link', page: currentPath })
      toast.success('Link copied — share with friends!', { icon: '🔗' })
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      toast.error('Could not copy link.')
    }
  }

  const handleWhatsAppShare = () => {
    trackEvent('share_clicked', { method: 'whatsapp', page: currentPath })
    window.open(
      `https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (
      /* Cross-Tool Handoff + 1-Click Share Strip */
      <div className="max-w-7xl mx-auto mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Next Step in Another Tool */}
        <div className="lg:col-span-8 bg-white/90 backdrop-blur-xl rounded-2xl border border-white shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              Continue editing in:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {targetTools.map((tool) => {
              const Icon = tool.icon
              const busy = transferringTo === tool.path
              return (
                <button
                  key={tool.path}
                  type="button"
                  onClick={() => handleHandoff(tool.path)}
                  disabled={Boolean(transferringTo)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-purple-50 border border-gray-200/80 hover:border-purple-300 text-xs font-bold text-gray-700 hover:text-purple-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-purple-600" />
                  )}
                  <span>{tool.label}</span>
                  <ArrowRight className="w-3 h-3 opacity-50" />
                </button>
              )
            })}
          </div>
        </div>

        {/* Share with Friends */}
        <div className="lg:col-span-4 bg-white/90 backdrop-blur-xl rounded-2xl border border-white shadow-sm px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Saved money? Share free</span>
            </div>
            <p className="text-[10px] font-medium text-gray-500 truncate">
              100% ad-free & watermark-free
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              aria-label="Copy Uploadio website link"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
  )
}

export default PostActionBar
