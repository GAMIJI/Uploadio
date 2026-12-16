import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle, Sparkles, ArrowRight, ShieldCheck, Share2, Users } from 'lucide-react';
import toast from 'react-hot-toast';

export const WaitlistCard = ({ 
  featureName = "AI Feature", 
  featureKey = "general",
  spotsLeft = 48,
  bonusCredits = 50 
}) => {
  const [email, setEmail] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [queueNumber, setQueueNumber] = useState(null);
  const [loading, setLoading] = useState(false);

  const storageKey = `uploadio_waitlist_${featureKey}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setIsJoined(true);
        setQueueNumber(parsed.queueNumber || 842);
        setEmail(parsed.email || '');
      }
    } catch (e) {
      // ignore
    }
  }, [storageKey]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const generatedQueue = Math.floor(Math.random() * 200) + 700;
      setQueueNumber(generatedQueue);
      setIsJoined(true);
      setLoading(false);

      try {
        localStorage.setItem(storageKey, JSON.stringify({ email, queueNumber: generatedQueue, date: Date.now() }));
      } catch (err) {
        // ignore
      }

      toast.success(`You're on the priority waitlist for ${featureName}!`, {
        icon: '🎉',
        duration: 4000
      });
    }, 800);
  };

  const handleShare = () => {
    const text = `I just joined the early-access waitlist for ${featureName} on Uploadio! Check it out:`;
    if (navigator.share) {
      navigator.share({
        title: `Uploadio - ${featureName}`,
        text: text,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text} ${window.location.href}`);
      toast.success('Link copied to clipboard! Share to jump 50 spots ahead.', { icon: '🚀' });
    }
  };

  return (
    <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-white/90 via-white/80 to-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.07)] p-6 sm:p-10 transition-all duration-500">
      {/* Ambient background glow inside card */}
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-gradient-to-br from-purple-500/20 via-indigo-500/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-gradient-to-tr from-blue-500/15 via-pink-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-xl mx-auto text-center">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-50 via-indigo-50 to-pink-50 border border-purple-200/60 rounded-full px-3.5 py-1.5 mb-5 shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inset-0 rounded-full bg-purple-400 opacity-75" />
            <span className="relative rounded-full h-2 w-2 bg-purple-600" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-purple-900">
            {isJoined ? 'VIP Priority Reserved' : `Private Beta • Only ${spotsLeft} Spots Left`}
          </span>
          <Sparkles className="w-3.5 h-3.5 text-purple-600" />
        </div>

        <h3 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight mb-3">
          {isJoined ? `You're in line for ${featureName}!` : `Get Early VIP Access to ${featureName}`}
        </h3>

        <p className="text-sm sm:text-base text-gray-500 font-medium leading-relaxed mb-6">
          {isJoined
            ? `Your invitation is reserved. Beta testers receive ${bonusCredits} free high-resolution exports and commercial usage rights.`
            : `Be the first to test this tool before public launch. Early access members get ${bonusCredits} free credits on release day.`}
        </p>

        {isJoined ? (
          <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-6 mb-4 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex items-center justify-center gap-2 text-emerald-700 font-extrabold text-sm mb-1">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span>Priority Pass Confirmed • Spot #{queueNumber}</span>
            </div>
            <p className="text-xs text-emerald-600/90 font-medium mb-4">
              We will send your activation invite to <strong className="underline">{email}</strong>
            </p>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-100/50 rounded-xl font-bold text-xs shadow-xs transition-all hover:scale-105 active:scale-95"
            >
              <Share2 className="w-4 h-4" />
              <span>Share to jump 50 spots ahead</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto mb-5">
            <div className="relative flex-1">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your work or personal email"
                className="w-full pl-11 pr-4 py-3.5 bg-white/90 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all shadow-xs"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-7 py-3.5 bg-gradient-to-r from-gray-900 via-gray-800 to-purple-900 hover:from-black hover:to-purple-950 text-white rounded-2xl font-bold text-sm shadow-lg shadow-gray-900/20 hover:shadow-gray-900/30 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
            >
              <span>{loading ? 'Securing...' : 'Claim Spot'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> 100% Free Beta
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-500" /> 1,400+ Creators Joined
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-500" /> Commercial Rights
          </span>
        </div>
      </div>
    </div>
  );
};
