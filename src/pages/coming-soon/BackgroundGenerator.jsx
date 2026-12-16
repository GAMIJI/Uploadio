import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Palette, Sparkles, Wand2, ArrowRight, ShieldCheck, 
  Layers, CheckCircle, Zap, Image as ImageIcon, ChevronRight
} from 'lucide-react';
import SEO from '../SEO';
import { WaitlistCard } from '../../components/common/WaitlistCard';

const SCENES = [
  {
    id: 'penthouse',
    name: 'Minimalist Penthouse',
    vibe: 'Modern Architecture',
    desc: 'Floor-to-ceiling city glass with soft morning sun shadows.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=1200'
  },
  {
    id: 'studio-cyclorama',
    name: 'Champagne Studio Cyclorama',
    vibe: 'Commercial Editorial',
    desc: 'Warm beige seamless paper curve with subtle spotlight gradient.',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&q=80&w=1200'
  },
  {
    id: 'cyberpunk',
    name: 'Neon Tokyo Alleyway',
    vibe: 'Futuristic & Vibrant',
    desc: 'Cinematic cyan and magenta ambient reflections and rain-slicked pavement.',
    image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&q=80&w=1200'
  },
  {
    id: 'nature',
    name: 'Nordic Pine Forest',
    vibe: 'Natural & Atmospheric',
    desc: 'Soft misty evergreen tree line with golden-hour backlight.',
    image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80&w=1200'
  }
];

export default function BackgroundGenerator() {
  const [activeScene, setActiveScene] = useState(SCENES[0]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-purple-50/20 to-white font-sans text-gray-800 pt-24 pb-20 relative overflow-hidden">
      <SEO
        title="AI Generative Studio Backgrounds - Instant Cinematic Environments | Uploadio"
        description="Place your portrait or product photos in photorealistic 3D virtual studios, luxury architecture, and natural landscapes with AI."
        url="/ai-background-generator"
        robots="noindex, follow"
      />

      {/* Ambient background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-purple-400/15 via-pink-400/15 to-indigo-400/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-8">
          <Link to="/" className="hover:text-gray-700 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/labs" className="hover:text-gray-700 transition-colors">Labs</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-purple-600">AI Background Generator</span>
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-50 via-pink-50 to-indigo-50 border border-purple-200/80 rounded-full px-4 py-2 mb-6 shadow-xs">
            <Palette className="w-4 h-4 text-purple-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-purple-900">Generative World Environments</span>
            <span className="bg-purple-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">Coming Soon</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-gray-900 leading-[1.1] mb-6">
            Transport your subject <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-amber-600">
              to any place in the world.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto">
            Generate bespoke, commercial-grade 3D virtual environments that match your subject's lighting angle, shadows, and color palette automatically.
          </p>
        </div>

        {/* Interactive Studio Preview */}
        <div className="mb-20 bg-white/80 backdrop-blur-2xl rounded-[2.5rem] border border-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Visual Viewport */}
            <div className="lg:col-span-7">
              <div className="relative rounded-3xl overflow-hidden aspect-[16/10] bg-slate-900 border-4 border-white shadow-2xl group">
                <img
                  src={activeScene.image}
                  alt={activeScene.name}
                  className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105"
                />
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between text-white">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">{activeScene.vibe}</span>
                    <h4 className="text-lg font-black text-white">{activeScene.name}</h4>
                  </div>
                  <div className="bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold border border-white/30 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                    <span>Raytraced Lighting</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Scene Selector */}
            <div className="lg:col-span-5 space-y-3">
              <h3 className="text-xl font-extrabold text-gray-900 mb-2">Select a Virtual Environment</h3>
              {SCENES.map((scene) => {
                const isSelected = activeScene.id === scene.id;
                return (
                  <div
                    key={scene.id}
                    onClick={() => setActiveScene(scene)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected 
                        ? 'border-purple-500 bg-purple-50/70 shadow-md ring-1 ring-purple-500/20' 
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-bold text-gray-900">{scene.name}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                        {scene.vibe}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-medium leading-relaxed">{scene.desc}</p>
                  </div>
                );
              })}
            </div>

          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Relighting Engine</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Calculates specular bounce light from your newly chosen environment directly onto your subject's face, clothes, and hair for 100% realistic blending.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center mb-4">
              <Wand2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Natural Depth of Field</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Simulates f/1.4 to f/2.8 DSLR lens aperture blur to create creamy, professional background bokeh while keeping your subject tack-sharp.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Palette className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Text-to-Scene Prompts</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Can't find the exact scene? Type any description like "cozy rainy cabin window with steaming coffee" and watch the AI craft it instantly.
            </p>
          </div>
        </div>

        {/* Waitlist Form */}
        <div className="mb-20">
          <WaitlistCard 
            featureName="AI Background Generator" 
            featureKey="bg_generator" 
            spotsLeft={38} 
            bonusCredits={50} 
          />
        </div>

      </div>
    </div>
  );
}
