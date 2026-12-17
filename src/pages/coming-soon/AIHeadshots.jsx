import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Briefcase, Sparkles, CheckCircle2, ArrowRight, ShieldCheck, 
  Camera, Zap, Wand2, Star, UserCheck, Eye, Layers, ChevronRight, HelpCircle
} from 'lucide-react';
import SEO from '../SEO';
import { WaitlistCard } from '../../components/common/WaitlistCard';

const STYLES = [
  {
    id: 'executive',
    name: 'Executive Charcoal Suit',
    role: 'Corporate & Boardroom',
    tag: 'Popular',
    desc: 'Bespoke tailoring, crisp formal collar, studio softbox illumination.',
    gradient: 'from-slate-900 to-indigo-950',
    accent: 'bg-indigo-500'
  },
  {
    id: 'modern',
    name: 'Tech Founder Casual',
    role: 'LinkedIn & Startups',
    tag: 'Trending',
    desc: 'Premium crewneck or blazer, ambient natural window daylight, relaxed confidence.',
    gradient: 'from-blue-900 to-cyan-950',
    accent: 'bg-cyan-500'
  },
  {
    id: 'studio-bw',
    name: 'Fine-Art Monochrome',
    role: 'Speaker & Author',
    tag: 'Artistic',
    desc: 'High-contrast studio black and white, rim lighting, dramatic profile depth.',
    gradient: 'from-neutral-900 to-zinc-900',
    accent: 'bg-zinc-400'
  },
  {
    id: 'outdoor',
    name: 'Architectural Warmth',
    role: 'Creative & Agency',
    tag: 'Natural',
    desc: 'Sun-dappled bokeh blur, modern terrace glass backdrop, approachable smile.',
    gradient: 'from-amber-950 to-stone-900',
    accent: 'bg-amber-500'
  }
];

const FAQS = [
  {
    q: "How does Uploadio AI generate realistic headshots?",
    a: "Our proprietary latent diffusion model analyzes your facial geometry, eye color, and natural lighting from a basic selfie, then renders photorealistic business attire and studio lighting without plastic skin smoothing."
  },
  {
    q: "Will my generated headshots look like me?",
    a: "Yes. Unlike generic avatar generators, Uploadio preserves exact facial biometrics, tooth structure, smile lines, and distinctive characteristics while upgrading lighting and apparel."
  },
  {
    q: "Can I use these for LinkedIn and commercial purposes?",
    a: "100% yes. All generated headshots come with full commercial rights for LinkedIn, resumes, corporate directories, press kits, and author bios."
  },
  {
    q: "When will AI Headshot Studio launch?",
    a: "Private beta invites roll out in early waves to waitlist members. Priority spots get first access with 50 complimentary high-resolution renders."
  }
];

export default function AIHeadshots() {
  const [activeStyle, setActiveStyle] = useState(STYLES[0]);
  const [expandedFaq, setExpandedFaq] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-indigo-50/20 to-white font-sans text-gray-800 pt-6 sm:pt-10 pb-20 relative overflow-hidden">
      <SEO
        title="AI Headshot Studio - Studio-Quality Portraits Online | Uploadio"
        description="Turn everyday selfies into photorealistic executive, corporate, and LinkedIn business headshots with AI. Join the early-access waitlist."
        url="/ai-headshots"
        robots="noindex, follow"
      />

      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-indigo-400/15 via-purple-400/15 to-pink-400/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        
        {/* Breadcrumb / Back */}
        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-8">
          <Link to="/" className="hover:text-gray-700 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/labs" className="hover:text-gray-700 transition-colors">Labs</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-indigo-600">AI Headshot Studio</span>
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-50 via-purple-50 to-blue-50 border border-indigo-200/80 rounded-full px-4 py-2 mb-6 shadow-xs">
            <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-indigo-900">Next-Gen Studio Portraiture</span>
            <span className="bg-indigo-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">Coming Soon</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-gray-900 leading-[1.1] mb-6">
            Executive business headshots. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600">
              No studio booking required.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto">
            Transform phone selfies into ultra-crisp, studio-lit portraits tailored for LinkedIn, executive bios, and team pages in under two minutes.
          </p>
        </div>

        {/* Interactive Style Preview Studio Teaser */}
        <div className="mb-20 bg-white/80 backdrop-blur-2xl rounded-[2.5rem] border border-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row gap-8 items-center">
            
            {/* Visual Portrait Preview */}
            <div className="w-full lg:w-1/2 relative">
              <div className="relative mx-auto aspect-[4/5] max-w-md rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-gradient-to-br from-gray-900 to-slate-900 group">
                
                {/* Simulating Portrait with gradient & lighting */}
                <div className={`absolute inset-0 bg-gradient-to-tr ${activeStyle.gradient} transition-all duration-700`} />
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                
                {/* Studio Lighting Highlights */}
                <div className="absolute -top-20 -left-20 w-60 h-60 bg-white/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -right-20 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

                {/* Foreground Card Badge */}
                <div className="absolute bottom-6 inset-x-6 bg-white/90 backdrop-blur-xl rounded-2xl p-4 border border-white/80 shadow-lg flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-gray-900">{activeStyle.name}</span>
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{activeStyle.tag}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 font-medium mt-0.5">{activeStyle.role}</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>

                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-[11px] font-bold text-white flex items-center gap-1.5 border border-white/20">
                  <Camera className="w-3.5 h-3.5 text-indigo-400" />
                  <span>8K Studio Rendering Simulator</span>
                </div>
              </div>
            </div>

            {/* Interactive Switcher Options */}
            <div className="w-full lg:w-1/2 space-y-4">
              <div>
                <h3 className="text-xl font-extrabold text-gray-900 mb-1">Choose a Wardrobe & Lighting Preset</h3>
                <p className="text-xs text-gray-500 font-medium">Click a style to preview lighting, attire, and background tone.</p>
              </div>

              <div className="space-y-3">
                {STYLES.map((style) => {
                  const isSelected = activeStyle.id === style.id;
                  return (
                    <button
                      key={style.id}
                      onClick={() => setActiveStyle(style)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 flex items-start gap-4 ${
                        isSelected 
                          ? 'border-indigo-500 bg-indigo-50/60 shadow-md ring-1 ring-indigo-500/30 -translate-x-1' 
                          : 'border-gray-200/80 bg-white/70 hover:bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h4 className="text-sm font-extrabold text-gray-900 truncate">{style.name}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                            {style.role}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">{style.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Feature Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <UserCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Natural Facial Biometrics</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              We never replace your identity. Eye contact, teeth alignment, and distinctive smile lines are accurately maintained without over-smoothing.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Wand2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Tailored Executive Attire</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Choose from 20+ clothing styles from Italian wool suits to modern Oxford shirts, perfectly mapped to your shoulder line and neck angle.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Commercial License Included</h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
              Every portrait is 100% yours to monetize or use in marketing collateral, corporate pitch decks, press releases, and social media.
            </p>
          </div>
        </div>

        {/* Early Access Waitlist Form */}
        <div className="mb-20">
          <WaitlistCard 
            featureName="AI Headshot Studio" 
            featureKey="headshots" 
            spotsLeft={42} 
            bonusCredits={50} 
          />
        </div>

        {/* FAQs */}
        <div className="max-w-3xl mx-auto mb-16">
          <h3 className="text-2xl font-black text-center text-gray-900 tracking-tight mb-8">Frequently Asked Questions</h3>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => (
              <div 
                key={idx}
                className="bg-white/80 backdrop-blur-lg rounded-2xl border border-gray-200/80 overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-gray-900"
                >
                  <span>{faq.q}</span>
                  <span className={`text-indigo-600 font-extrabold text-lg transition-transform ${expandedFaq === idx ? 'rotate-45' : ''}`}>+</span>
                </button>
                {expandedFaq === idx && (
                  <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-gray-500 leading-relaxed font-medium">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Back to existing tools CTA */}
        <div className="text-center p-8 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl border border-indigo-100">
          <h4 className="text-lg font-extrabold text-gray-900 mb-2">Need an official passport photo right now?</h4>
          <p className="text-xs sm:text-sm text-gray-500 mb-4 max-w-md mx-auto">Our Passport Photo Maker is free, compliant, and ready to use in your browser.</p>
          <Link
            to="/passport-photo-maker"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 hover:bg-black text-white rounded-xl font-bold text-xs shadow-md transition-all hover:scale-105"
          >
            <span>Launch Passport Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </div>
  );
}
