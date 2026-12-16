import React, { useState } from 'react';
import { 
  X, CheckCircle, XCircle, Lightbulb, Globe, Printer, Shield, 
  HelpCircle, ChevronRight, Sparkles, AlertTriangle, Eye, User
} from 'lucide-react';

export const TipsModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('dos-donts');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-white/80 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Lightbulb className="w-5 h-5 text-amber-300 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight leading-tight">Passport Photo Guidelines & Tips</h3>
              <p className="text-xs text-blue-100 font-medium">Official biometric standards to ensure 100% acceptance</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors outline-none cursor-pointer"
            aria-label="Close tips"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-100 bg-gray-50/70 px-6 shrink-0">
          <button
            onClick={() => setActiveTab('dos-donts')}
            className={`py-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'dos-donts' 
                ? 'border-blue-600 text-blue-600 bg-white shadow-xs rounded-t-xl' 
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span>Do's & Don'ts</span>
          </button>
          <button
            onClick={() => setActiveTab('countries')}
            className={`py-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'countries' 
                ? 'border-blue-600 text-blue-600 bg-white shadow-xs rounded-t-xl' 
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-blue-500" />
            <span>Country Specs</span>
          </button>
          <button
            onClick={() => setActiveTab('printing')}
            className={`py-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'printing' 
                ? 'border-blue-600 text-blue-600 bg-white shadow-xs rounded-t-xl' 
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Printer className="w-3.5 h-3.5 text-purple-500" />
            <span>Printing Secrets</span>
          </button>
        </div>

        {/* Tab Content - Scrollable */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm custom-scrollbar">
          
          {/* TAB 1: DO'S & DON'TS */}
          {activeTab === 'dos-donts' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* DO's */}
                <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs uppercase tracking-wider">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Official Do's</span>
                  </div>
                  <ul className="space-y-2 text-xs text-emerald-950 font-medium">
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><strong>Forward-Facing:</strong> Look straight at camera with shoulders level and head square.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><strong>Neutral Expression:</strong> Mouth closed, eyes open and clearly visible.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><strong>Even Lighting:</strong> Natural, shadowless illumination on your entire face.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><strong>Contrast Attire:</strong> Wear dark or colored clothes that contrast against white backgrounds.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><strong>Both Ears Visible:</strong> Tuck hair behind ears if necessary for biometric checks.</span>
                    </li>
                  </ul>
                </div>

                {/* DON'TS */}
                <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs uppercase tracking-wider">
                    <XCircle className="w-4 h-4 text-rose-600" />
                    <span>Strict Don'ts</span>
                  </div>
                  <ul className="space-y-2 text-xs text-rose-950 font-medium">
                    <li className="flex items-start gap-2">
                      <span className="text-rose-600 font-bold">✕</span>
                      <span><strong>No Eyeglasses (US & Canada):</strong> Strictly banned to avoid glare and biometric distortion.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-600 font-bold">✕</span>
                      <span><strong>No Headwear or Hats:</strong> Unless worn daily for religious purposes (must not obscure face).</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-600 font-bold">✕</span>
                      <span><strong>No White Shirts:</strong> Blends into the white background and causes passport rejection.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-600 font-bold">✕</span>
                      <span><strong>No Smiling with Teeth:</strong> Passports require strict neutral biometric expression.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-600 font-bold">✕</span>
                      <span><strong>No Side Angles or Selfies:</strong> Have someone take the photo from 4-6 feet away.</span>
                    </li>
                  </ul>
                </div>

              </div>

              {/* Pro Tip Card */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3.5">
                <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-950 leading-relaxed font-medium">
                  <strong className="font-bold text-blue-900 block mb-0.5">How our AI helps you:</strong>
                  Our built-in AI automatically cuts out complex hair strands, replaces the background with compliant pure white, and enforces the exact head height ratio (70-80% frame size).
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: COUNTRY SPECIFICATIONS */}
          {activeTab === 'countries' && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <p className="text-xs text-gray-500 font-medium mb-3">
                Select your destination country's exact size requirements:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">🇮🇳</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">India Passport / Visa</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">35 × 45 mm (3.5 × 4.5 cm)</p>
                    <p className="text-[11px] text-gray-500 mt-1">Plain white background. 70-80% face coverage. PAN Card uses 30×35 mm.</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">🇺🇸</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">US Visa & Passport</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">2 × 2 inches (51 × 51 mm)</p>
                    <p className="text-[11px] text-gray-500 mt-1">Pure white background. Strictly zero eyeglasses allowed since 2016.</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">🇪🇺</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">UK & Schengen Visa</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">35 × 45 mm</p>
                    <p className="text-[11px] text-gray-500 mt-1">Light grey or plain cream/white background. Chin to crown: 29-34 mm.</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">🇨🇦</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">Canada Passport</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">50 × 70 mm</p>
                    <p className="text-[11px] text-gray-500 mt-1">Pure white or light-coloured backdrop. Face height: 31-36 mm.</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">🇦🇺</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">Australia Passport</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">35 × 45 mm</p>
                    <p className="text-[11px] text-gray-500 mt-1">Clean plain white or light grey background without reflections.</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-3">
                  <span className="text-2xl">💳</span>
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-xs">India Aadhaar / Exam</h4>
                    <p className="text-blue-600 font-bold text-xs mt-0.5">25 × 30 mm / 35 × 45 mm</p>
                    <p className="text-[11px] text-gray-500 mt-1">Govt exams (SSC/UPSC) often require a printed Name & Date banner.</p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: PRINTING SECRETS */}
          {activeTab === 'printing' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-purple-50/80 border border-purple-200/80 rounded-2xl p-4.5 space-y-3">
                <div className="flex items-center gap-2 text-purple-900 font-extrabold text-xs uppercase tracking-wider">
                  <Printer className="w-4 h-4 text-purple-600" />
                  <span>How to Save 95% on Passport Photos</span>
                </div>
                <p className="text-xs text-purple-950 font-medium leading-relaxed">
                  Pharmacies (CVS, Walgreens) and studio shops charge <strong>$15 - $22</strong> for a pair of passport photos. Here is how you can get 6-8 photos for under <strong>$0.35</strong>:
                </p>

                <ol className="space-y-2 text-xs text-purple-950 font-medium list-decimal list-inside pl-1">
                  <li>
                    <strong>Finalize your photo in Uploadio</strong> and click <strong>"Generate Print Sheet"</strong> on Step 5.
                  </li>
                  <li>
                    Select <strong>4×6 inch (10×15 cm)</strong> photo sheet size. Uploadio will automatically tile 6 to 8 perfectly proportioned passport photos with cutting guide lines.
                  </li>
                  <li>
                    Download the high-resolution JPG or PDF file to your phone or USB drive.
                  </li>
                  <li>
                    Go to any CVS, Walgreens, Walmart, Boots, or photo kiosk and order a <strong>standard 4×6 photo print</strong> (costs roughly $0.20 to $0.40).
                  </li>
                  <li>
                    Cut along the light grey dotted guidelines using a pair of scissors or a paper cutter!
                  </li>
                </ol>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-gray-500 font-semibold justify-center">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Zero hidden fees • Completely free to download and print</span>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
          <span className="text-xs font-semibold text-gray-500">Official ICAO 9303 Compliant</span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 hover:scale-105 active:scale-95"
          >
            Got it, Let's Create!
          </button>
        </div>

      </div>
    </div>
  );
};
