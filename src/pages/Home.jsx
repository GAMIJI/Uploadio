import React, { useState, useCallback, useEffect, useRef, memo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle, ChevronDown, Sparkles, Crop, FileText, RefreshCw,
  IdCard, Printer, ArrowRight, ShieldCheck, Zap, Lock, Rocket
} from 'lucide-react';
import SEO from '../pages/SEO';
import {
  generateOrganizationSchema,
  generateWebsiteSchema,
  generateWebApplicationSchema,
  generateFAQSchema,
} from '../seo/schemas';
import { faqs } from '../data/homeData';

const TOOLS = [
  {
    path: '/passport-photo-maker',
    title: 'Passport Studio',
    desc: 'Country presets, biometric crop, <50 KB limit & 4×6" print sheets.',
    icon: IdCard,
    gradient: 'from-blue-600 to-indigo-600',
    tag: 'Popular',
  },
  {
    path: '/background-remover',
    title: 'Background Remover',
    desc: 'Cut out portraits cleanly in seconds with 1-click white or PNG backdrop.',
    icon: Sparkles,
    gradient: 'from-purple-600 to-pink-600',
    tag: 'AI',
  },
  {
    path: '/id-pdf-maker',
    title: 'ID & PDF Maker',
    desc: 'Combine Aadhaar/PAN front + back on A4 or bundle images into a compact PDF.',
    icon: FileText,
    gradient: 'from-indigo-500 to-blue-700',
    tag: 'New',
  },
  {
    path: '/image-compressor',
    title: 'Image Compressor',
    desc: 'Shrink image file size under target KB limits while keeping clarity.',
    icon: Zap,
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    path: '/image-resizer',
    title: 'Image Resizer',
    desc: 'Scale photos to exact pixels, millimeters, or locked aspect ratios.',
    icon: Crop,
    gradient: 'from-sky-500 to-blue-600',
  },
  {
    path: '/image-converter',
    title: 'Image Converter',
    desc: 'Switch quickly between JPG, PNG, and WEBP with zero quality loss.',
    icon: RefreshCw,
    gradient: 'from-orange-500 to-amber-600',
  },
];

const CompactBeforeAfter = () => {
  const [pos, setPos] = useState(50);
  const containerRef = useRef(null);
  const draggingRef = useRef(false);

  const updatePos = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(94, Math.max(6, pct)));
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      updatePos(e.touches ? e.touches[0].clientX : e.clientX);
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
    };
  }, [updatePos]);

  return (
    <div className="bg-white/85 backdrop-blur-xl rounded-3xl border border-white p-3 shadow-xl shadow-purple-500/10 max-w-sm mx-auto">
      <div
        ref={containerRef}
        className="relative w-full aspect-square rounded-2xl overflow-hidden select-none cursor-ew-resize bg-gray-100"
        onMouseDown={(e) => {
          draggingRef.current = true;
          updatePos(e.clientX);
        }}
        onTouchStart={(e) => {
          draggingRef.current = true;
          updatePos(e.touches[0].clientX);
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
          }}
        >
          <img
            src="/samples/hero-after.webp"
            alt="AI processed preview"
            width={400}
            height={400}
            decoding="async"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>

        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img
            src="/samples/hero-before.webp"
            alt="Original photo preview"
            width={400}
            height={400}
            fetchPriority="high"
            decoding="sync"
            className="w-full h-full object-cover pointer-events-none"
          />
          <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase bg-black/60 text-white px-2 py-0.5 rounded-full">
            Before
          </span>
        </div>

        <span className="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase bg-white/90 text-purple-700 px-2 py-0.5 rounded-full shadow-xs">
          After
        </span>

        <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow z-10" style={{ left: `${pos}%` }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-lg flex items-center justify-center text-purple-600">
            <ArrowRight className="w-3 h-3 -ml-0.5 rotate-180" />
            <ArrowRight className="w-3 h-3 -ml-0.5" />
          </div>
        </div>
      </div>

      <div className="mt-2.5 px-1 flex items-center justify-between text-[11px] font-bold text-gray-500">
        <span>Drag to compare AI cutout</span>
        <Link to="/passport-photo-maker" className="text-purple-700 hover:underline inline-flex items-center gap-1">
          <span>Try free</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

const Home = () => {
  const [activeFaq, setActiveFaq] = useState(null);

  const homeSchemas = [
    generateOrganizationSchema(),
    generateWebsiteSchema(),
    generateWebApplicationSchema(
      'Uploadio - AI Photo Studio',
      '/',
      'Free browser-based AI photo studio for passport photos, background removal, editing, resizing, compression, and format conversion.'
    ),
    generateFAQSchema(faqs),
  ];

  return (
    <>
      <SEO
        title="Uploadio | Free AI Passport Photo Maker & Image Tools"
        description="Create official passport photos, remove backgrounds, edit, resize, and compress images under 50 KB in seconds — 100% free in your browser."
        url="/"
        structuredData={homeSchemas}
      />

      <main className="bg-gradient-to-br from-slate-50 via-white to-purple-50/40 font-sans text-gray-800">
        {/* ================= 1. COMPACT HERO ================= */}
        <section className="max-w-6xl mx-auto px-4 pt-6 sm:pt-10 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 text-center lg:text-left space-y-5">
              <div className="inline-flex items-center gap-2 bg-white border border-purple-200/70 rounded-full px-3.5 py-1 text-xs font-bold text-gray-700 shadow-xs">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>100% In-Browser • Free & Private</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-gray-900">
                Simple AI Photo Studio{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600">
                  in your browser.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-gray-500 max-w-lg mx-auto lg:mx-0 font-medium leading-relaxed">
                Make passport photos, cut out backgrounds, compress under 50 KB, and generate 4×6" print sheets in seconds — no signup required.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link
                  to="/passport-photo-maker"
                  className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:opacity-95 text-white rounded-xl font-bold text-sm shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 transition-all"
                >
                  <IdCard className="w-4 h-4" />
                  <span>Open Passport Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/background-remover"
                  className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 rounded-xl font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Remove Background</span>
                </Link>
              </div>

              <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-1 text-xs font-bold text-gray-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> 2M+ Processed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-500" /> No Watermarks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5 text-blue-500" /> 150+ Country Specs
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <CompactBeforeAfter />
            </div>
          </div>
        </section>

        {/* ================= 2. ALL TOOLS GRID ================= */}
        <section className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
              Choose a Tool
            </h2>
            <span className="text-xs font-bold text-gray-400">6 Free Utilities</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.path}
                  to={tool.path}
                  className="group bg-white rounded-2xl p-5 border border-gray-200/80 hover:border-purple-300 shadow-xs hover:shadow-lg hover:shadow-purple-500/10 hover:-translate-y-0.5 transition-all flex items-start gap-4"
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tool.gradient} text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-extrabold text-gray-900 group-hover:text-purple-700 transition-colors">
                        {tool.title}
                      </h3>
                      {tool.tag && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                          {tool.tag}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">{tool.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Popular Quick Shortcuts (Internal links to key presets) */}
          <div className="mt-4 bg-white/85 border border-gray-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 mr-1">
              Popular:
            </span>
            {[
              { label: 'Signature <20 KB', to: '/signature-resizer' },
              { label: 'SSC Name+Date Photo', to: '/ssc-photo-resizer' },
              { label: 'Aadhaar Front + Back', to: '/aadhaar-card-print' },
              { label: 'JPG → PDF', to: '/jpg-to-pdf' },
              { label: 'Resize in CM/MM', to: '/resize-image-in-cm' },
              { label: 'White BG Passport', to: '/passport-photo-white-background' },
              { label: 'PAN Card Photo', to: '/pan-card-photo' },
              { label: 'US 2×2" Visa', to: '/us-passport-photo' },
              { label: 'Compress <50 KB', to: '/compress-image-to-50kb' },
              { label: 'Compress <20 KB', to: '/compress-image-to-20kb' },
              { label: 'Magic Eraser', to: '/magic-eraser' },
              { label: '2X/4X Upscaler', to: '/ai-upscaler' },
              { label: 'Studio Backdrops', to: '/ai-background-generator' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-purple-50 border border-gray-200/80 hover:border-purple-300 text-xs font-bold text-gray-700 hover:text-purple-800 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Live AI Labs Strip */}
          <Link
            to="/labs"
            className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-r from-gray-900 via-purple-950 to-gray-900 text-white rounded-2xl px-5 py-4 shadow-md hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Rocket className="w-4 h-4 text-purple-300" />
              </div>
              <div>
                <div className="text-sm font-extrabold">Uploadio AI Labs — 3 Tools Live Now</div>
                <div className="text-xs text-gray-300">Magic Eraser, 2X/4X Clarity Upscaler &amp; Studio Backdrops</div>
              </div>
            </div>
            <span className="text-xs font-bold bg-white text-gray-950 px-4 py-2 rounded-xl inline-flex items-center gap-1.5 shrink-0">
              <span>Explore Labs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </section>

        {/* ================= 3. COMPACT FAQ ================= */}
        <section className="max-w-3xl mx-auto px-4 py-10">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 text-center mb-5">
            Quick Questions
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className={`bg-white border rounded-2xl overflow-hidden transition-colors ${
                  activeFaq === i ? 'border-purple-300' : 'border-gray-200/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  aria-expanded={activeFaq === i}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer outline-none"
                >
                  <span className="font-bold text-xs sm:text-sm text-gray-900">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${activeFaq === i ? 'rotate-180 text-purple-600' : ''}`} />
                </button>
                {activeFaq === i && (
                  <div className="px-4 pb-3.5 pt-2 border-t border-gray-100 text-xs text-gray-600 leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ================= 4. SIMPLE CTA ================= */}
        <section className="max-w-5xl mx-auto px-4 pb-10">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-purple-500/20">
            <div className="text-center sm:text-left">
              <h2 className="text-xl sm:text-2xl font-black">Ready in under a minute</h2>
              <p className="text-xs sm:text-sm text-white/85 mt-1">
                Free, private, and watermark-free — right in your browser.
              </p>
            </div>
            <Link
              to="/passport-photo-maker"
              className="shrink-0 px-6 py-3 bg-white text-gray-950 hover:bg-gray-50 rounded-xl font-extrabold text-sm shadow-md inline-flex items-center gap-2 transition-transform hover:scale-105"
            >
              <span>Start Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
};

export default memo(Home);
