import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Maximize2, Sparkles, ZoomIn, ArrowRight, ShieldCheck, 
  Layers, CheckCircle, Zap, Eye, Image as ImageIcon, ChevronRight
} from 'lucide-react';
import SEO from '../SEO';
import { WaitlistCard } from '../../components/common/WaitlistCard';

export default function AIUpscaler() {
  const [scaleFactor, setScaleFactor] = useState(4);
  const [activeTab, setActiveTab] = useState('portrait');

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-cyan-50/20 to-white font-sans text-gray-800 pt-24 pb-20 relative overflow-hidden">
      <SEO
        title="AI 8K Image Upscaler & Super-Resolution Enhancer | Uploadio"
        description="Upscale photos up to 8X resolution with generative AI detail recovery. Fix blur, enhance face details, and prepare prints in ultra-high definition."
        url="/ai-upscaler"
        robots="noindex, follow"
      />

      {/* Ambient background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-cyan-400/15 via-blue-400/15 to-emerald-400/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-8">
          <Link to="/" className="hover:text-gray-700 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/labs" className="hover:text-gray-700 transition-colors">Labs</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-cyan-600">AI Super-Resolution Upscaler</span>
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-50 via-blue-50 to-emerald-50 border border-cyan-200/80 rounded-full px-4 py-2 mb-6 shadow-xs">
            <Maximize2 className="w-4 h-4 text-cyan-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-cyan-900">Generative Super-Resolution</span>
            <span className="bg-cyan-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">Coming Soon</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-gray-900 leading-[1.1] mb-6">
            Turn pixelated photos <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600">
              into razor-sharp 8K master prints.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto">
            Say goodbye to blurry pixelation. Reconstruct lost facial details, eyelashes, fabric weave, and architectural lines up to 800% original size.
          </p>
        </div>

        {/* Interactive Scale Selector Card */}
        <div className="mb-20 bg-white/80 backdrop-blur-2xl rounded-[2.5rem] border border-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] p-6 sm:p-10">
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-8">
            <div className="flex items-center gap-2 p-1.5 bg-gray-100 rounded-2xl mb-6">
              {[2, 4, 8].map((factor) => (
                <button
                  key={factor}
                  onClick={() => setScaleFactor(factor)}
                  className={`px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all ${
                    scaleFactor === factor 
                      ? 'bg-white text-cyan-600 shadow-md scale-105' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {factor}X Ultra Resolution
                </button>
              ))}
            </div>

            <h3 className="text-2xl font-black text-gray-900 mb-2">
              Scaling Output: {scaleFactor === 2 ? 'Full HD (1920×1080)' : scaleFactor === 4 ? '4K Ultra HD (3840×2160)' : '8K Master Print (7680×4320)'}
            </h3>
            <p className="text-xs text-gray-500 font-medium">
              Reconstructs realistic micro-textures through latent diffusion neural weights.
            </p>
          </div>

          {/* Interactive Zoom Display Preview */}
          <div className="relative rounded-3xl overflow-hidden aspect-[16/9] max-w-4xl mx-auto bg-slate-900 border-4 border-white shadow-2xl group">
            <img
              src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=1200"
              alt="Ultra Resolution Upscale"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
            
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-4 text-white">
              <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Target Output Dimension</div>
                <div className="text-sm font-black font-mono">
                  {scaleFactor * 1024} × {scaleFactor * 1024} px @ 300 DPI
                </div>
              </div>

              <div className="flex items-center gap-2 bg-cyan-500 text-white px-4 py-2 rounded-2xl font-bold text-xs shadow-lg">
                <Sparkles className="w-4 h-4" />
                <span>Facial Recovery Enabled</span>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-4">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Biometric Eye & Hair Rebuilding</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Restores iris clarity, eyelashes, and individual hair strands from low-resolution profile photos and historical vintage scans.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Denoise & Artifact Eraser</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Eliminates ugly JPEG block compression, sensor grain, and motion blur before upscaling to keep surfaces silky smooth.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Maximize2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Print-Ready 300 DPI Engine</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Produces billboard-grade TIFF, PNG, and PDF outputs suitable for massive wall canvas prints and gallery exhibitions.
            </p>
          </div>
        </div>

        {/* Waitlist Form */}
        <div className="mb-20">
          <WaitlistCard 
            featureName="AI Super-Resolution Upscaler" 
            featureKey="upscaler" 
            spotsLeft={29} 
            bonusCredits={50} 
          />
        </div>

      </div>
    </div>
  );
}
