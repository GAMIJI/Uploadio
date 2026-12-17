import React from 'react'

const LoadingSpinner = ({ label = 'Loading page...', subtitle = 'Preparing your workspace' }) => {
  return (
    <>
      {/* Top Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 z-[70] h-[3px] bg-transparent pointer-events-none"
        role="progressbar"
        aria-label={label}
      >
        <div className="h-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 shadow-[0_0_10px_rgba(124,58,237,0.6)] animate-route-progress" />
      </div>

      {/* Centered Branded Inline Loader (keeps Header & Footer stable) */}
      <div className="min-h-[64vh] w-full flex flex-col items-center justify-center px-4 py-16 bg-gradient-to-br from-slate-50 via-white to-purple-50/30 animate-in fade-in duration-150">
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl px-8 py-7 border border-gray-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.08)] flex flex-col items-center text-center max-w-xs w-full">
          <div className="relative w-14 h-14 flex items-center justify-center mb-4">
            <div className="absolute inset-0 rounded-full border-[3px] border-purple-100" />
            <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-purple-600 border-r-blue-600 animate-spin" />
            <img
              src="/logo-sm.webp"
              alt="Uploadio"
              width={24}
              height={24}
              className="w-6 h-6 object-contain"
              decoding="async"
            />
          </div>

          <p className="text-sm font-extrabold text-gray-900 tracking-tight">{label}</p>
          <p className="text-xs font-medium text-gray-500 mt-1">{subtitle}</p>
        </div>
      </div>
    </>
  )
}

export default LoadingSpinner
