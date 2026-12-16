import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Eraser, Sparkles, Wand2, ArrowRight, ShieldCheck, 
  Layers, CheckCircle, Zap, Image as ImageIcon, ChevronRight
} from 'lucide-react';
import SEO from '../SEO';
import { WaitlistCard } from '../../components/common/WaitlistCard';

export default function MagicEraser() {
  const [sliderPos, setSliderPos] = useState(50);
  const [activePreset, setActivePreset] = useState('people');

  const presets = [
    { id: 'people', label: 'Erase Photobombers', desc: 'Remove random tourists and passersby seamlessly without leaving blurred smears.' },
    { id: 'watermark', label: 'Remove Text & Timestamps', desc: 'Erase distracting date-stamps, captions, stickers, and camera logos.' },
    { id: 'wires', label: 'Clean Wires & Trash', desc: 'Brush over power lines, trash cans, and street clutter to purify landscape shots.' },
    { id: 'blemish', label: 'Facial Blemish Retouch', desc: 'Erase temporary acne, redness, or stray hairs with sub-pixel texture matching.' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-rose-50/20 to-white font-sans text-gray-800 pt-24 pb-20 relative overflow-hidden">
      <SEO
        title="AI Magic Eraser & Object Remover - Clean Photos in Seconds | Uploadio"
        description="Erase unwanted objects, photobombers, text, watermarks, and power lines with intelligent generative AI inpainting."
        url="/magic-eraser"
        robots="noindex, follow"
      />

      {/* Ambient background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-rose-400/15 via-orange-400/15 to-purple-400/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-8">
          <Link to="/" className="hover:text-gray-700 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/labs" className="hover:text-gray-700 transition-colors">Labs</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-rose-600">AI Magic Eraser</span>
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-rose-50 via-orange-50 to-pink-50 border border-rose-200/80 rounded-full px-4 py-2 mb-6 shadow-xs">
            <Eraser className="w-4 h-4 text-rose-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-rose-900">Neural Inpainting 2.0</span>
            <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">Coming Soon</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-gray-900 leading-[1.1] mb-6">
            Erase anything. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600">
              Leave no trace behind.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto">
            Just brush over any unwanted person, object, cable, or watermark. Uploadio's context-aware neural inpainting fills the background seamlessly.
          </p>
        </div>

        {/* Interactive Inpainting Simulator */}
        <div className="mb-20 bg-white/80 backdrop-blur-2xl rounded-[2.5rem] border border-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left: Interactive Before/After Visual */}
            <div className="lg:col-span-7">
              <div className="relative rounded-3xl overflow-hidden aspect-[16/10] bg-slate-900 border-4 border-white shadow-2xl select-none group">
                {/* AFTER IMAGE (Cleaned) */}
                <div 
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1200')` }}
                />

                {/* BEFORE IMAGE (With simulated object overlay) */}
                <div 
                  className="absolute inset-0 bg-cover bg-center overflow-hidden"
                  style={{ 
                    backgroundImage: `url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1200')`,
                    clipPath: `inset(0 ${100 - sliderPos}% 0 0)`
                  }}
                >
                  {/* Simulated distracting object */}
                  <div className="absolute top-1/3 left-1/4 bg-rose-500/80 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-lg border border-white/40 shadow-lg flex items-center gap-1.5 animate-pulse">
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Selected Object</span>
                  </div>
                </div>

                {/* Divider Line */}
                <div 
                  className="absolute top-0 bottom-0 w-1 bg-white shadow-2xl cursor-ew-resize z-20 flex items-center justify-center"
                  style={{ left: `${sliderPos}%` }}
                >
                  <div className="w-8 h-8 rounded-full bg-white shadow-xl flex items-center justify-center text-rose-600 font-black text-xs border border-gray-200">
                    ↔
                  </div>
                </div>

                {/* Badges */}
                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-white">
                  Original Photo
                </div>
                <div className="absolute top-4 right-4 bg-emerald-600/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-white flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Inpainted
                </div>

                {/* Slider input */}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="absolute inset-0 opacity-0 cursor-ew-resize z-30 w-full h-full"
                />
              </div>
              <p className="text-center text-xs text-gray-400 font-semibold mt-3">
                Drag the slider left and right to inspect the inpainting quality
              </p>
            </div>

            {/* Right: Presets description */}
            <div className="lg:col-span-5 space-y-3">
              <h3 className="text-xl font-extrabold text-gray-900 mb-2">What Can Magic Eraser Do?</h3>
              {presets.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActivePreset(item.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    activePreset === item.id 
                      ? 'border-rose-500 bg-rose-50/60 shadow-xs' 
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <h4 className="text-sm font-bold text-gray-900 mb-1 flex items-center justify-between">
                    <span>{item.label}</span>
                    {activePreset === item.id && <Sparkles className="w-3.5 h-3.5 text-rose-600" />}
                  </h4>
                  <p className="text-xs text-gray-500 font-medium leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <Wand2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Smart Texture Inpainting</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Analyzes surrounding lighting, sky gradients, water reflections, and floor patterns to generate realistic texture without repetitive clone stamp artifacts.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">100% In-Browser Privacy</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Powered by WebAssembly and local WebGPU neural execution. Your personal vacation photos never leave your device.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Zero Resolution Degradation</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Unlike cloud services that downscale your photos to 1080p, Uploadio supports full camera RAW and 48MP resolution preservation.
            </p>
          </div>
        </div>

        {/* Waitlist Form */}
        <div className="mb-20">
          <WaitlistCard 
            featureName="AI Magic Eraser" 
            featureKey="magic_eraser" 
            spotsLeft={35} 
            bonusCredits={100} 
          />
        </div>

      </div>
    </div>
  );
}
