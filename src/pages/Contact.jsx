import React, { useState } from 'react'
import { Mail, MessageSquare, Send, Bug, Copy, Check, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from './SEO'
import { generateBreadcrumbSchema } from '../seo/schemas'

const SUPPORT_EMAIL = 'hello@uploadio.in'

const Contact = ({ isReportIssue = false }) => {
  const [copiedEmail, setCopiedEmail] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.target)
    const name = data.get('name') || ''
    const email = data.get('email') || ''
    const issueType = data.get('issueType') || 'General Inquiry'
    const message = data.get('message') || ''

    const subject = encodeURIComponent(
      `[Uploadio ${isReportIssue ? `Bug: ${issueType}` : 'Contact'}] from ${name}`
    )
    const body = encodeURIComponent(
      `Name: ${name}\nReply-To: ${email}\nCategory: ${issueType}\n\n${message}`
    )
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
    toast.success('Opening your email client to send message!', { icon: '✉️' })
  }

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopiedEmail(true)
      toast.success(`Copied ${SUPPORT_EMAIL}`)
      setTimeout(() => setCopiedEmail(false), 2000)
    } catch {
      toast.error('Could not copy email address.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 relative overflow-hidden font-sans pt-6 sm:pt-10 pb-12">
      <SEO
        title={isReportIssue ? 'Report an Issue - Uploadio' : 'Contact Us - Uploadio'}
        description={
          isReportIssue
            ? 'Report a bug or technical issue with Uploadio photo tools so our engineering team can resolve it fast.'
            : 'Get in touch with the Uploadio team for support, feedback, partnerships, or feature requests.'
        }
        url={isReportIssue ? '/report' : '/contact'}
        structuredData={generateBreadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: isReportIssue ? 'Report Issue' : 'Contact', url: isReportIssue ? '/report' : '/contact' },
        ])}
      />
      
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-400/20 rounded-full blur-[100px] pointer-events-none -translate-y-1/2" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-pink-400/20 rounded-full blur-[100px] pointer-events-none translate-y-1/2" />

      <div className="container mx-auto px-4 max-w-5xl relative z-10">
        <div className="text-center mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="inline-flex items-center justify-center p-2 bg-purple-50 rounded-2xl mb-3 border border-purple-100 shadow-sm">
            {isReportIssue ? <Bug className="w-6 h-6 text-purple-600" /> : <MessageSquare className="w-6 h-6 text-purple-600" />}
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-3 text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 tracking-tight">
            {isReportIssue ? 'Report an Issue' : 'Get in Touch'}
          </h1>
          <p className="text-gray-500 font-medium max-w-xl mx-auto">
            {isReportIssue ? "Found a bug? Let us know and our engineers will squash it." : "Have questions about our AI tools? We'd love to hear from you."}
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-8 animate-in fade-in zoom-in-95 duration-500 delay-100">
          {/* Contact Form */}
          <div className="flex-1 bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-purple-500/5 border border-white p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">First Name</label>
                  <input name="name" type="text" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Email Address</label>
                  <input name="email" type="email" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all" />
                </div>
              </div>

              {isReportIssue && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Issue Type</label>
                  <select name="issueType" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all">
                    <option>Passport Photo Maker</option>
                    <option>AI Background Remover</option>
                    <option>Compression / Resizing / Format</option>
                    <option>Feature Request</option>
                    <option>Other</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Message</label>
                <textarea name="message" rows="4" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all resize-none"></textarea>
              </div>

              <button type="submit" className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-purple-500/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer">
                <Send className="w-5 h-5" />
                <span>Send via Email</span>
              </button>
            </form>
          </div>

          {/* Info Sidebar */}
          <div className="w-full md:w-80 flex flex-col gap-4">
            <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-purple-500/5 border border-white p-8 hover:-translate-y-1 transition-transform duration-300">
              <Mail className="w-8 h-8 text-purple-500 mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">Email Us</h3>
              <p className="text-sm text-gray-500 mb-3">Our friendly team is here to help.</p>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-purple-600 font-bold hover:text-purple-700">{SUPPORT_EMAIL}</a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold cursor-pointer"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
            
            <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-purple-500/5 border border-white p-8 hover:-translate-y-1 transition-transform duration-300">
              <MapPin className="w-8 h-8 text-pink-500 mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">Studio Access</h3>
              <p className="text-sm text-gray-500 mb-3">100% Free &amp; Browser-Powered worldwide.</p>
              <p className="text-gray-900 font-semibold text-sm">uploadio.in<br/>Remote AI Studio</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Contact