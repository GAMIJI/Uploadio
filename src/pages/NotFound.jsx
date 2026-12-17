import React from 'react'
import { Link } from 'react-router-dom'
import { Home, IdCard, Sparkles, Minimize2, ArrowLeft } from 'lucide-react'
import SEO from './SEO'

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 via-white to-purple-50/30 font-sans">
      <SEO
        title="Page Not Found (404) — Uploadio"
        description="The page you requested could not be found. Jump back to Uploadio's free browser photo tools."
        url="/404"
        robots="noindex, follow"
      />

      <div className="max-w-lg w-full bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/80 shadow-xl p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-purple-50 border border-purple-200/70 text-xs font-black text-purple-700">
          404 • Page Not Found
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
          Oops — this page doesn&apos;t exist
        </h1>
        <p className="text-sm text-gray-500 font-medium leading-relaxed">
          The link may have moved or been typed incorrectly. Jump directly into any free Uploadio tool below:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <Link
            to="/passport-photo-maker"
            className="p-3 rounded-2xl bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/70 text-xs font-bold text-blue-900 flex items-center justify-center gap-1.5 transition-colors"
          >
            <IdCard className="w-4 h-4 text-blue-600" />
            <span>Passport Studio</span>
          </Link>
          <Link
            to="/background-remover"
            className="p-3 rounded-2xl bg-purple-50/80 hover:bg-purple-100/80 border border-purple-200/70 text-xs font-bold text-purple-900 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>Remove BG</span>
          </Link>
          <Link
            to="/image-compressor"
            className="p-3 rounded-2xl bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200/70 text-xs font-bold text-emerald-900 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Minimize2 className="w-4 h-4 text-emerald-600" />
            <span>Compressor</span>
          </Link>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-extrabold shadow-md transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
            <Home className="w-3.5 h-3.5 opacity-75" />
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound
