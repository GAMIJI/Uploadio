import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, Wand2, Briefcase, Eraser, Maximize2, Palette, 
  ArrowRight, ThumbsUp, Check, Layers, ShieldCheck, Zap, Star, Rocket
} from 'lucide-react';
import SEO from '../SEO';
import toast from 'react-hot-toast';

const UPCOMING_TOOLS = [
  {
    id: 'ai-headshots',
    name: 'AI Headshot Studio',
    category: 'Generative AI',
    status: 'Private Beta',
    quarter: 'Q1 2027',
    tagline: 'Turn casual phone selfies into 8K corporate executive portraits.',
    desc: 'Bespoke tailoring, photorealistic studio softbox lighting, and natural biometric preservation for LinkedIn and executive teams.',
    path: '/ai-headshots',
    icon: Briefcase,
    gradient: 'from-indigo-600 via-blue-600 to-purple-600',
    accentText: 'text-indigo-600',
    borderHover: 'hover:border-indigo-400',
    initialVotes: 1420
  },
  {
    id: 'magic-eraser',
    name: 'AI Magic Eraser & Retouch',
    category: 'Editing & Cleanup',
    status: 'Live Beta',
    quarter: 'Available Now',
    isLive: true,
    tagline: 'Brush over unwanted date stamps, wires, or spots and heal cleanly.',
    desc: 'Browser-powered spot healing and object cleanup directly on your image with undo history and instant JPG/PNG download.',
    path: '/magic-eraser',
    icon: Eraser,
    gradient: 'from-rose-600 via-orange-600 to-amber-600',
    accentText: 'text-rose-600',
    borderHover: 'hover:border-rose-400',
    initialVotes: 984
  },
  {
    id: 'ai-upscaler',
    name: '8K Super-Resolution Upscaler',
    category: 'Super-Resolution',
    status: 'Live Beta',
    quarter: 'Available Now',
    isLive: true,
    tagline: 'Enhance and sharpen low-res images 2X to 4X right in your browser.',
    desc: 'Progressive resolution scaling paired with edge detail sharpening and live before/after split comparison.',
    path: '/ai-upscaler',
    icon: Maximize2,
    gradient: 'from-cyan-600 via-blue-600 to-indigo-600',
    accentText: 'text-cyan-600',
    borderHover: 'hover:border-cyan-400',
    initialVotes: 1150
  },
  {
    id: 'ai-background-generator',
    name: 'AI Generative Studio Backgrounds',
    category: 'Generative AI',
    status: 'Live Beta',
    quarter: 'Available Now',
    isLive: true,
    tagline: 'Swap portrait backgrounds into crisp studio gradients or custom scenes.',
    desc: 'Combines instant AI subject cutout with executive studio gradients, natural shadows, or your own backdrop image.',
    path: '/ai-background-generator',
    icon: Palette,
    gradient: 'from-purple-600 via-pink-600 to-rose-600',
    accentText: 'text-purple-600',
    borderHover: 'hover:border-purple-400',
    initialVotes: 876
  }
];

export default function LabsHub() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [upvotes, setUpvotes] = useState({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('uploadio_tool_upvotes');
      if (saved) setUpvotes(JSON.parse(saved));
    } catch (e) {}
  }, []);

  const handleVote = (toolId, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (upvotes[toolId]) {
      toast('You have already upvoted this feature!', { icon: 'ℹ️' });
      return;
    }

    const updated = { ...upvotes, [toolId]: true };
    setUpvotes(updated);
    try {
      localStorage.setItem('uploadio_tool_upvotes', JSON.stringify(updated));
    } catch (err) {}

    toast.success('Vote recorded! We are prioritizing this tool.', { icon: '🚀' });
  };

  const categories = ['All', 'Generative AI', 'Editing & Cleanup', 'Super-Resolution'];

  const filteredTools = activeCategory === 'All'
    ? UPCOMING_TOOLS
    : UPCOMING_TOOLS.filter(t => t.category === activeCategory);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-gray-100/40 to-white font-sans text-gray-800 pt-6 sm:pt-10 pb-20 relative overflow-hidden">
      <SEO
        title="Uploadio AI Labs - Upcoming Tools, Roadmap & Beta Program"
        description="Explore the future of browser-powered AI photo editing. Preview upcoming tools, upvote features, and request early beta access."
        url="/labs"
      />

      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[550px] bg-gradient-to-tr from-purple-400/15 via-blue-400/15 to-pink-400/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        
        {/* Header Hero */}
        <div className="text-center max-w-3xl mx-auto mb-14 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-50 via-indigo-50 to-pink-50 border border-purple-200/80 rounded-full px-4 py-2 mb-6 shadow-xs">
            <Rocket className="w-4 h-4 text-purple-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-purple-900">Uploadio Experimental Labs</span>
            <span className="bg-purple-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">Roadmap 2027</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-gray-900 leading-[1.1] mb-6">
            The next generation of <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600">
              browser-native AI tools.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto mb-8">
            We are engineering client-side neural networks that give you Hollywood studio power without subscriptions, cloud storage leaks, or slow queue times.
          </p>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-white/80 backdrop-blur-md rounded-2xl border border-gray-200/80 max-w-lg mx-auto shadow-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeCategory === cat 
                    ? 'bg-gray-900 text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Bento Grid of Upcoming Tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20">
          {filteredTools.map((tool) => {
            const ToolIcon = tool.icon;
            const hasVoted = !!upvotes[tool.id];
            const voteCount = tool.initialVotes + (hasVoted ? 1 : 0);

            return (
              <Link
                key={tool.id}
                to={tool.path}
                className={`group relative overflow-hidden bg-white/90 backdrop-blur-xl rounded-[2.5rem] border border-white/80 p-8 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.05)] hover:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 block ${tool.borderHover}`}
              >
                {/* Ambient glow in corner of card */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-purple-500/10 to-transparent rounded-bl-full pointer-events-none group-hover:scale-125 transition-transform duration-500" />

                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div>
                    {/* Top Status & Vote Row */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
                          {tool.quarter}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-50 text-purple-700">
                          {tool.status}
                        </span>
                      </div>

                      {/* Upvote Button */}
                      <button
                        onClick={(e) => handleVote(tool.id, e)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                          hasVoted 
                            ? 'bg-purple-600 border-purple-600 text-white shadow-xs' 
                            : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-current' : ''}`} />
                        <span>{voteCount.toLocaleString()}</span>
                      </button>
                    </div>

                    {/* Icon & Title */}
                    <div className="flex items-center gap-4 mb-4">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${tool.gradient} text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                        <ToolIcon className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{tool.category}</span>
                        <h3 className="text-xl sm:text-2xl font-black text-gray-900 group-hover:text-purple-600 transition-colors">
                          {tool.name}
                        </h3>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-gray-800 mb-2 leading-snug">
                      {tool.tagline}
                    </p>

                    <p className="text-xs sm:text-sm text-gray-500 font-medium leading-relaxed mb-6">
                      {tool.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-purple-600">
                    <span className="group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                      {tool.isLive ? 'Launch Tool Now' : 'Explore Preview & Join Waitlist'} <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                    <span className={`text-[10px] font-bold uppercase ${tool.isLive ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {tool.isLive ? 'Free • Live' : 'Early Access'}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Suggest a Feature Section */}
        <div className="bg-gradient-to-r from-gray-900 via-slate-900 to-purple-950 text-white rounded-[2.5rem] p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-black uppercase tracking-wider text-purple-400 bg-purple-900/50 px-3 py-1 rounded-full inline-block mb-4">
              Community Driven
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight mb-4 leading-tight">
              Have an idea for an AI tool you wish existed?
            </h2>
            <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed mb-8">
              Tell our engineering team what tedious image manipulation problem you want solved. Top requested ideas enter development within 3 weeks.
            </p>

            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-white text-gray-900 hover:bg-gray-100 rounded-2xl font-extrabold text-sm shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              <span>Submit Tool Request</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
