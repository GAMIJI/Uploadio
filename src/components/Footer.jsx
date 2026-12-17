import React, { useEffect, useState, memo } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowUp, Send, Globe, CheckCircle2, Download } from 'lucide-react'
import { usePwaInstall } from '../utils/pwaInstall'

const FOOTER_COLUMNS = [
  {
    title: 'Tools',
    links: [
      { name: 'Passport Studio', path: '/passport-photo-maker' },
      { name: 'Signature Resizer', path: '/signature-resizer' },
      { name: 'Background Remover', path: '/background-remover' },
      { name: 'Image Resizer', path: '/image-resizer' },
      { name: 'Image Compressor', path: '/image-compressor' },
      { name: 'Image Converter', path: '/image-converter' },
      { name: 'ID Card & PDF Maker', path: '/id-pdf-maker' },
    ],
  },
  {
    title: 'AI Labs',
    links: [
      { name: 'AI Headshots', path: '/ai-headshots', badge: 'Beta' },
      { name: 'Magic Eraser', path: '/magic-eraser', badge: 'Live' },
      { name: '2X/4X Upscaler', path: '/ai-upscaler', badge: 'Live' },
      { name: 'Studio Backdrops', path: '/ai-background-generator', badge: 'Live' },
      { name: 'Labs Roadmap', path: '/labs', badge: 'New' },
    ],
  },
  {
    title: 'Company',
    links: [
      { name: 'About Us', path: '/about' },
      { name: 'Blog & Guides', path: '/blog' },
      { name: 'Contact Us', path: '/contact' },
      { name: 'Report Issue', path: '/report' },
    ],
  },
  {
    title: 'Support',
    links: [
      { name: 'Privacy Policy', path: '/privacy-policy' },
      { name: 'Terms of Service', path: '/terms' },
      { name: 'Help Center', path: '/help' },
      { name: 'FAQs', path: '/faqs' },
    ],
  },
]

const Footer = () => {
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const { canInstall, isInstalled, promptInstall } = usePwaInstall()
  const currentYear = new Date().getFullYear()

  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setShowScrollTop(window.scrollY > 400)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email || !email.includes('@')) {
      import('react-hot-toast').then(({ default: toast }) =>
        toast.error('Please enter a valid email address')
      )
      return
    }
    setSubscribed(true)
    setEmail('')
    import('react-hot-toast').then(({ default: toast }) =>
      toast.success('Subscribed to Uploadio updates!', { icon: '🎉' })
    )
  }

  return (
    <footer className="bg-white/90 backdrop-blur-xl border-t border-gray-200/80 text-gray-600 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-8">
        {/* Compact Top Update Bar */}
        <div className="bg-gradient-to-r from-slate-50 via-purple-50/50 to-blue-50/50 border border-gray-200/70 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-gray-900">
              Stay updated with new AI tools
            </h3>
            <p className="text-xs text-gray-500 font-medium">
              Get notified when Phase 2 Labs tools launch — zero spam.
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-label="Email for updates"
              className="px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 sm:w-60"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition-opacity cursor-pointer shrink-0"
            >
              {subscribed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Subscribed</span>
                </>
              ) : (
                <span>Subscribe</span>
              )}
            </button>
          </form>
        </div>

        {/* Clean Multi-Column Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-8">
          {/* Brand Summary */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 border border-purple-100 flex items-center justify-center shadow-xs">
                <img src="/logo-sm.webp" alt="Uploadio Logo" width={24} height={24} loading="lazy" decoding="async" className="w-6 h-6 object-contain" />
              </div>
              <span className="text-lg font-black tracking-tight text-gray-900 group-hover:text-purple-700 transition-colors">
                Uploadio
              </span>
            </Link>

            <p className="text-xs text-gray-500 leading-relaxed max-w-xs font-medium">
              Free browser-based AI photo studio for compliant passport photos, background removal, and quick image utilities.
            </p>

            <div className="flex items-center gap-2">
              <a
                href="mailto:hello@uploadio.in"
                aria-label="Email Uploadio"
                className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 flex items-center justify-center text-gray-500 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://uploadio.in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Uploadio Website"
                className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 flex items-center justify-center text-gray-500 transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
              </a>
              <Link
                to="/contact"
                aria-label="Contact Page"
                className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 flex items-center justify-center text-gray-500 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3 py-1 rounded-full">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>All Systems Operational</span>
              </div>

              {canInstall && !isInstalled && (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1 rounded-full transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Install Uploadio App</span>
                </button>
              )}

              {isInstalled && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Offline App Installed</span>
                </span>
              )}
            </div>
          </div>

          {/* 4 Clean Navigation Columns */}
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                {col.title}
              </h4>
              <ul className="space-y-2">
                {col.links.map((item) => (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-purple-700 transition-colors"
                    >
                      <span>{item.name}</span>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                            item.badge === 'Beta'
                              ? 'bg-blue-50 text-blue-700'
                              : item.badge === 'New'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-purple-50 text-purple-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 border-t border-gray-200/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 font-medium">
          <p>© {currentYear} Uploadio. Processed 100% locally in your browser.</p>
          <div className="flex items-center gap-5 font-bold">
            <Link to="/privacy-policy" className="hover:text-purple-700 transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-purple-700 transition-colors">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-purple-700 transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll to Top */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        className={`fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25 flex items-center justify-center transition-all duration-300 cursor-pointer ${
          showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </footer>
  )
}

export default memo(Footer)
