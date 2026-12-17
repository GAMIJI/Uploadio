import React, { memo, useState, useEffect, useCallback, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Menu, X, ChevronDown, Sparkles, Home, Image as ImageIcon,
  Crop, RefreshCw, Layers, Zap, ArrowRight, Rocket, FileText, Download
} from 'lucide-react'
import { usePwaInstall } from '../utils/pwaInstall'

const PRIMARY_NAV = [
  { path: '/', label: 'Home', icon: Home, exact: true },
  { path: '/passport-photo-maker', label: 'Passport Photo', icon: ImageIcon },
  { path: '/background-remover', label: 'Remove BG', icon: Sparkles }
]

const TOOLS_DROPDOWN = [
  {
    path: '/image-resizer',
    label: 'Image Resizer',
    description: 'Scale & adjust dimensions',
    icon: Crop,
    gradient: 'from-blue-500 to-indigo-600',
    badge: 'Popular'
  },
  {
    path: '/image-compressor',
    label: 'Image Compressor',
    description: 'Reduce file size instantly',
    icon: Zap,
    gradient: 'from-emerald-500 to-teal-600',
    badge: 'Fast'
  },
  {
    path: '/image-converter',
    label: 'Image Converter',
    description: 'Convert PNG, JPG & WEBP',
    icon: RefreshCw,
    gradient: 'from-orange-500 to-rose-600',
    badge: 'New'
  },
  {
    path: '/id-pdf-maker',
    label: 'ID & PDF Maker',
    description: 'Merge ID front+back & PDF',
    icon: FileText,
    gradient: 'from-indigo-500 to-blue-700',
    badge: 'New'
  }
]

const Header = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { canInstall, isInstalled, promptInstall } = usePwaInstall()
  const location = useLocation()

  const headerRef = useRef(null)
  const dropdownTimerRef = useRef(null)

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const next = window.scrollY > 12
          setScrolled((prev) => (prev === next ? prev : next))
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setIsOpen(false)
    setToolsOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        setToolsOpen(false)
      }
    }
    const onClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setToolsOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClickOutside)
      if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const openToolsHover = useCallback(() => {
    if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current)
    setToolsOpen(true)
  }, [])

  const closeToolsHover = useCallback(() => {
    dropdownTimerRef.current = setTimeout(() => setToolsOpen(false), 120)
  }, [])

  const closeAll = useCallback(() => {
    setIsOpen(false)
    setToolsOpen(false)
  }, [])

  const isActivePath = useCallback(
    (path, exact = false) =>
      exact ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`),
    [location.pathname]
  )

  const isAnyToolActive = TOOLS_DROPDOWN.some((t) => isActivePath(t.path))

  return (
    <>
      {/* Backdrop overlay when mobile menu is open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <header
        ref={headerRef}
        role="banner"
        className={`sticky top-0 z-50 w-full px-3 sm:px-6 pt-3 sm:pt-4 pb-1.5 transition-all duration-300 ${
          scrolled
            ? 'bg-slate-50/90 backdrop-blur-xl'
            : 'bg-slate-50/70 backdrop-blur-md'
        }`}
      >
        <div className="max-w-6xl mx-auto">
          {/* Floating Rounded Header Bar */}
          <div
            className={`flex items-center justify-between px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/95 backdrop-blur-2xl border transition-all duration-300 ${
              scrolled
                ? 'border-gray-200/90 shadow-[0_10px_30px_rgba(15,23,42,0.09)]'
                : 'border-gray-200/75 shadow-[0_6px_20px_rgba(15,23,42,0.05)]'
            }`}
          >
            {/* Brand Logo */}
            <Link
              to="/"
              onClick={closeAll}
              className="flex items-center gap-2.5 pl-1 pr-2 py-0.5 rounded-full group outline-none focus-visible:ring-2 focus-visible:ring-purple-500 shrink-0"
              aria-label="Uploadio Home"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-purple-100/80 shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                <img
                  src="/logo-sm.webp"
                  alt="Uploadio Logo"
                  width={24}
                  height={24}
                  className="w-5 h-5 sm:w-6 sm:h-6 object-contain"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-base sm:text-lg font-black tracking-tight bg-gradient-to-r from-gray-900 via-gray-800 to-purple-800 bg-clip-text text-transparent">
                  Uploadio
                </span>
                <span className="text-[8px] font-extrabold uppercase tracking-[0.22em] text-gray-400 hidden sm:block mt-0.5">
                  AI Studio
                </span>
              </div>
            </Link>

            {/* Desktop & Tablet Pill Navigation (Exact Original Tabs) */}
            <nav
              className="hidden md:flex items-center gap-1 p-1 rounded-full bg-slate-900/[0.045] border border-black/[0.03]"
              aria-label="Main navigation"
            >
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon
                const active = isActivePath(item.path, item.exact)
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    onClick={closeAll}
                    className={`px-3.5 lg:px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                      active
                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/[0.05]'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 transition-colors ${active ? 'text-purple-600' : 'text-gray-500'}`} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}

              {/* Tools Dropdown */}
              <div
                className="relative"
                onMouseEnter={openToolsHover}
                onMouseLeave={closeToolsHover}
              >
                <button
                  type="button"
                  onClick={() => setToolsOpen((prev) => !prev)}
                  aria-expanded={toolsOpen}
                  aria-haspopup="true"
                  className={`px-3.5 lg:px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all duration-200 outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    toolsOpen || isAnyToolActive
                      ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/[0.05]'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                  }`}
                >
                  <Layers className={`w-3.5 h-3.5 ${toolsOpen || isAnyToolActive ? 'text-purple-600' : 'text-gray-500'}`} />
                  <span>Tools</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${toolsOpen ? 'rotate-180 text-purple-600' : ''}`} />
                </button>

                {toolsOpen && (
                  <div
                    role="menu"
                    className="absolute top-[calc(100%+0.65rem)] right-0 w-[340px] bg-white/95 backdrop-blur-2xl rounded-3xl shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-white/80 ring-1 ring-black/[0.04] p-2.5 animate-in fade-in zoom-in-95 duration-150 origin-top-right"
                  >
                    <div className="space-y-1">
                      {TOOLS_DROPDOWN.map((tool) => {
                        const Icon = tool.icon
                        return (
                          <Link
                            key={tool.path}
                            to={tool.path}
                            onClick={closeAll}
                            role="menuitem"
                            className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-slate-50/90 transition-all group"
                          >
                            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${tool.gradient} flex items-center justify-center text-white shrink-0 shadow-xs group-hover:scale-105 transition-transform`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-gray-900 group-hover:text-purple-700">
                                  {tool.label}
                                </span>
                                {tool.badge && (
                                  <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-purple-100 text-purple-700">
                                    {tool.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-gray-500 truncate">{tool.description}</p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </Link>
                        )
                      })}
                    </div>

                    <div className="mt-2 pt-2 border-t border-gray-100 px-2 pb-0.5">
                      <Link
                        to="/labs"
                        onClick={closeAll}
                        className="flex items-center justify-between p-2 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100/80 hover:to-pink-100/80 transition-colors"
                      >
                        <span className="text-[11px] font-bold text-purple-900 flex items-center gap-1.5">
                          <Rocket className="w-3.5 h-3.5 text-purple-600" />
                          <span>Uploadio AI Labs</span>
                        </span>
                        <span className="text-[10px] font-extrabold text-purple-600 inline-flex items-center gap-0.5">
                          Preview <ArrowRight className="w-3 h-3" />
                        </span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </nav>

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="md:hidden w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-gray-200/70 shadow-xs flex items-center justify-center text-gray-700 active:scale-95 transition-all outline-none focus-visible:ring-2 focus-visible:ring-purple-500 cursor-pointer"
              aria-expanded={isOpen}
              aria-controls="mobile-nav-panel"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
            >
              {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          {/* Floating Mobile Menu Card (Detached cleanly below the pill) */}
          {isOpen && (
            <div
              id="mobile-nav-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="md:hidden mt-2 bg-white/95 backdrop-blur-2xl rounded-3xl border border-white/80 ring-1 ring-black/[0.04] shadow-[0_20px_50px_rgba(15,23,42,0.16)] p-4 max-h-[calc(100vh-5.5rem)] overflow-y-auto space-y-4 animate-in fade-in slide-in-from-top-2 duration-200"
            >
              {/* Primary Navigation */}
              <div className="space-y-1.5">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon
                  const active = isActivePath(item.path, item.exact)
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.exact}
                      onClick={closeAll}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-colors ${
                        active
                          ? 'bg-purple-50 text-purple-700 border border-purple-100'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>

              <div className="h-px bg-gray-100" />

              {/* Tools Grid */}
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 px-1">
                  Photo Tools
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TOOLS_DROPDOWN.map((tool) => {
                    const Icon = tool.icon
                    return (
                      <Link
                        key={tool.path}
                        to={tool.path}
                        onClick={closeAll}
                        className="flex items-center gap-3 p-2.5 rounded-2xl border border-gray-100 bg-slate-50/60 hover:bg-white hover:border-purple-100 transition-all"
                      >
                        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${tool.gradient} flex items-center justify-center text-white shrink-0 shadow-xs`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-gray-900">{tool.label}</div>
                          <div className="text-[10px] text-gray-500 truncate">{tool.description}</div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* AI Labs Quick Link */}
              <Link
                to="/labs"
                onClick={closeAll}
                className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100"
              >
                <span className="text-xs font-bold text-purple-900 flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-purple-600" />
                  <span>Explore Uploadio AI Labs</span>
                </span>
                <ArrowRight className="w-4 h-4 text-purple-600" />
              </Link>

              {canInstall && !isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    await promptInstall()
                    closeAll()
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md cursor-pointer"
                >
                  <span className="text-xs font-extrabold flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    <span>Install Uploadio App (Works Offline)</span>
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  )
}

export default memo(Header)
