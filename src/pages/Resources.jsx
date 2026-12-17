import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Search, BookOpen, Code, ShieldCheck, ChevronDown, ArrowRight } from 'lucide-react'
import SEO from './SEO'
import { generateBreadcrumbSchema, generateFAQSchema } from '../seo/schemas'

const HELP_TOPICS = [
  {
    title: 'Passport & Exam Guide',
    desc: 'Learn country presets, white backgrounds, and 4×6 print sheets.',
    to: '/passport-photo-maker',
    icon: BookOpen,
    color: 'text-emerald-600',
  },
  {
    title: '100% Free & Zero Ads',
    desc: 'No paid plans, no watermarks, no account signup required.',
    to: '/background-remover',
    icon: ShieldCheck,
    color: 'text-blue-600',
  },
  {
    title: 'Compress Under 50 KB',
    desc: 'Shrink photos or signatures cleanly for PAN, SSC, and UPSC.',
    to: '/image-compressor',
    icon: Code,
    color: 'text-purple-600',
  },
]

const API_ITEMS = [
  {
    title: 'Browser-Only Architecture',
    count: 'WebAssembly + Canvas',
    desc: 'All segmentation, resizing, and compression run locally inside your visitor browser.',
  },
  {
    title: 'Direct Tool Presets',
    count: 'URL Parameters & Routes',
    desc: 'Link directly to /compress-image-to-50kb, /indian-passport-photo, or /png-to-jpg.',
  },
  {
    title: 'Custom Integration',
    count: 'hello@uploadio.in',
    desc: 'Need white-label or high-volume batch workflows? Reach out directly by email.',
  },
]

const RESOURCE_FAQS = [
  {
    question: 'Is Uploadio completely free without watermarks or ads?',
    answer:
      'Yes. All core tools — Passport Photo Studio, AI Background Remover, ID & PDF Maker, Resizer, Compressor, and Format Converter — are 100% free, ad-free, and export without watermarks.',
  },
  {
    question: 'Do you upload or store my photos on your servers?',
    answer:
      'No. Every tool runs locally inside your browser using HTML5 Canvas and client-side WebAssembly AI. Your photos and signatures never leave your device.',
  },
  {
    question: 'How do I compress a photo or signature under 20 KB or 50 KB?',
    answer:
      'Open Smart Image Compressor or select Target KB (<20 KB / <50 KB) inside Passport Photo Studio. Our optimizer adjusts quality automatically to hit your exact limit without heavy blur.',
  },
  {
    question: 'Can I paste images directly or take a selfie?',
    answer:
      'Yes. Press Ctrl+V anywhere on an upload screen to paste a copied image from WhatsApp Web or screenshots, or click Take Selfie to capture right from your webcam or phone camera.',
  },
]

const Resources = ({ isApi = false }) => {
  const [query, setQuery] = useState('')
  const [openFaq, setOpenFaq] = useState(0)

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return RESOURCE_FAQS
    return RESOURCE_FAQS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    )
  }, [query])

  const filteredApi = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return API_ITEMS
    return API_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
    )
  }, [query])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 relative overflow-hidden font-sans pt-12 pb-16">
      <SEO
        title={isApi ? 'API & Architecture - Uploadio' : 'Help Center & FAQs - Uploadio'}
        description={
          isApi
            ? 'Explore Uploadio browser-side WebAssembly architecture, URL preset routes, and direct integrations.'
            : 'Find answers to common questions about passport photos, <50 KB compression, background removal, and browser privacy on Uploadio.'
        }
        url={isApi ? '/api-docs' : '/help'}
        structuredData={[
          generateBreadcrumbSchema([
            { name: 'Home', url: '/' },
            { name: isApi ? 'API Docs' : 'Help Center', url: isApi ? '/api-docs' : '/help' },
          ]),
          ...(!isApi ? [generateFAQSchema(RESOURCE_FAQS)] : []),
        ]}
      />

      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '16px 16px' }}
      />
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-400/20 rounded-full blur-[100px] pointer-events-none -translate-y-1/2" />

      <div className="container mx-auto px-4 max-w-5xl relative z-10">
        <div className="text-center mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-3 text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-cyan-600 tracking-tight">
            {isApi ? 'Architecture & Developer Info' : 'How can we help you?'}
          </h1>
          <p className="text-sm text-gray-500 font-medium max-w-xl mx-auto">
            {isApi
              ? 'Privacy-first in-browser processing powered by Canvas and WebAssembly.'
              : 'Quick answers about passport photos, signature sizing, compression, and local privacy.'}
          </p>

          <div className="relative max-w-xl mx-auto mt-6 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isApi ? 'Filter technical topics...' : 'Search guides or FAQs (e.g. 50 KB, selfie, privacy)...'}
              aria-label="Search help topics"
              className="w-full pl-12 pr-4 py-3.5 bg-white/90 backdrop-blur-xl border border-gray-200 rounded-2xl shadow-lg shadow-emerald-500/5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 outline-none text-sm text-gray-800 font-medium transition-all"
            />
          </div>
        </div>

        {isApi ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredApi.map((item, idx) => (
              <div
                key={idx}
                className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-lg border border-white p-6 space-y-2"
              >
                <h3 className="text-base font-bold text-gray-900">{item.title}</h3>
                <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-md">
                  {item.count}
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {HELP_TOPICS.map((topic, idx) => {
                const Icon = topic.icon
                return (
                  <Link
                    key={idx}
                    to={topic.to}
                    className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-lg border border-white p-6 hover:-translate-y-1 hover:border-emerald-200 transition-all duration-200 group flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 bg-slate-50 rounded-xl flex items-center justify-center border border-gray-100 shrink-0 group-hover:scale-105 transition-transform">
                        <Icon className={`w-5 h-5 ${topic.color}`} />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-gray-900 group-hover:text-emerald-700 transition-colors">
                          {topic.title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{topic.desc}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1 self-end">
                      <span>Open Tool</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                )
              })}
            </div>

            <div className="mt-10 bg-white/90 backdrop-blur-xl rounded-3xl shadow-xl border border-white p-6 md:p-10">
              <h2 className="text-xl font-extrabold text-gray-900 mb-4">Frequently Asked Questions</h2>
              {filteredFaqs.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No matching answers found for &ldquo;{query}&rdquo;. Try{' '}
                  <Link to="/contact" className="text-emerald-600 font-bold underline">
                    contacting support
                  </Link>
                  .
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredFaqs.map((faq, i) => {
                    const isOpen = openFaq === i
                    return (
                      <div
                        key={faq.question}
                        className={`rounded-2xl border transition-colors ${
                          isOpen ? 'bg-emerald-50/40 border-emerald-200' : 'bg-slate-50/70 border-gray-200/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? -1 : i)}
                          aria-expanded={isOpen}
                          className="w-full p-4 flex justify-between items-center text-left gap-3 cursor-pointer"
                        >
                          <span className="text-sm font-bold text-gray-900">{faq.question}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-gray-500 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180 text-emerald-600' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 text-xs sm:text-sm text-gray-600 leading-relaxed">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Resources
