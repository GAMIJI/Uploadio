import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Palette, Sparkles, Download, ChevronRight, ShieldCheck,
  Loader2, Upload, Wand2
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../SEO';
import ImageUploader from '../../components/ImageUploader';
import PostActionBar from '../../components/common/PostActionBar';
import { useToolIntegration } from '../../utils/useToolIntegration';
import { trackEvent } from '../../utils/analytics';
import { loadImageElement, downloadBlobUrl } from '../../utils/imageProcessing';

const SAMPLE_BG_IMG = '/samples/hero-before.webp';

const STUDIO_SCENES = [
  {
    id: 'executive-slate',
    name: 'Executive Studio Slate',
    vibe: 'Corporate LinkedIn',
    stops: ['#0f172a', '#1e293b', '#334155'],
    glow: 'rgba(99, 102, 241, 0.35)',
  },
  {
    id: 'champagne-warm',
    name: 'Warm Champagne',
    vibe: 'Editorial Softbox',
    stops: ['#fef3c7', '#fde68a', '#f59e0b'],
    glow: 'rgba(255, 255, 255, 0.75)',
  },
  {
    id: 'sunset-aurora',
    name: 'Sunset Bokeh',
    vibe: 'Golden Hour',
    stops: ['#7c2d12', '#db2777', '#f97316'],
    glow: 'rgba(253, 186, 116, 0.45)',
  },
  {
    id: 'nordic-mist',
    name: 'Nordic Studio Blue',
    vibe: 'Clean Portrait',
    stops: ['#e0f2fe', '#bae6fd', '#38bdf8'],
    glow: 'rgba(255, 255, 255, 0.85)',
  },
  {
    id: 'cyber-violet',
    name: 'Neon Studio Glow',
    vibe: 'Creator / YouTube',
    stops: ['#1e1b4b', '#6d28d9', '#db2777'],
    glow: 'rgba(34, 211, 238, 0.45)',
  },
  {
    id: 'pure-white',
    name: 'Studio Pure White',
    vibe: 'Official / E-Commerce',
    stops: ['#ffffff', '#f8fafc', '#e2e8f0'],
    glow: 'rgba(255, 255, 255, 0.9)',
  },
];

export default function BackgroundGenerator() {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [cutoutUrl, setCutoutUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeScene, setActiveScene] = useState(STUDIO_SCENES[0]);
  const [customBgUrl, setCustomBgUrl] = useState(null);
  const [addShadow, setAddShadow] = useState(true);
  const [subjectScale, setSubjectScale] = useState(100);
  const [composedUrl, setComposedUrl] = useState(null);

  const canvasRef = useRef(null);
  const customBgInputRef = useRef(null);

  const runCutoutForImage = useCallback(async (imgSrc) => {
    setIsProcessing(true);
    try {
      const img = await loadImageElement(imgSrc);
      const { removeBackground } = await import('../../services/backgroundRemoval');
      const resultUrl = await removeBackground(img, 'auto');
      setCutoutUrl(resultUrl);
      toast.success('Subject separated! Pick any studio backdrop.', { icon: '✨' });
    } catch {
      toast.error('Could not isolate subject on this image.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleImageUpload = useCallback((image) => {
    if (!image?.preview) return;
    setUploadedImage(image);
    setCutoutUrl(null);
    setComposedUrl(null);
    runCutoutForImage(image.preview);
  }, [runCutoutForImage]);

  useToolIntegration(Boolean(uploadedImage), handleImageUpload);

  // Render composite preview whenever cutout or backdrop changes
  useEffect(() => {
    if (!cutoutUrl) return;
    let cancelled = false;

    const renderScene = async () => {
      try {
        const subjectImg = await loadImageElement(cutoutUrl);
        const bgImg = customBgUrl ? await loadImageElement(customBgUrl).catch(() => null) : null;
        if (cancelled) return;

        const w = subjectImg.naturalWidth || subjectImg.width;
        const h = subjectImg.naturalHeight || subjectImg.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        if (bgImg) {
          // Cover custom background image cleanly
          const bgRatio = bgImg.width / bgImg.height;
          const targetRatio = w / h;
          let sx = 0;
          let sy = 0;
          let sw = bgImg.width;
          let sh = bgImg.height;
          if (bgRatio > targetRatio) {
            sw = bgImg.height * targetRatio;
            sx = (bgImg.width - sw) / 2;
          } else {
            sh = bgImg.width / targetRatio;
            sy = (bgImg.height - sh) / 2;
          }
          ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, w, h);
        } else {
          // Rich studio backdrop gradient + radial softbox glow
          const grad = ctx.createLinearGradient(0, 0, w * 0.65, h);
          grad.addColorStop(0, activeScene.stops[0]);
          grad.addColorStop(0.55, activeScene.stops[1]);
          grad.addColorStop(1, activeScene.stops[2]);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          const spot = ctx.createRadialGradient(w * 0.5, h * 0.36, w * 0.05, w * 0.5, h * 0.38, Math.max(w, h) * 0.65);
          spot.addColorStop(0, activeScene.glow);
          spot.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, w, h);
        }

        // Draw subject centered bottom-aligned with optional soft studio shadow
        const scale = subjectScale / 100;
        const dw = w * scale;
        const dh = h * scale;
        const dx = (w - dw) / 2;
        const dy = h - dh;

        ctx.save();
        if (addShadow) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
          ctx.shadowBlur = Math.max(12, Math.round(w * 0.025));
          ctx.shadowOffsetY = Math.round(h * 0.01);
        }
        ctx.drawImage(subjectImg, dx, dy, dw, dh);
        ctx.restore();

        canvasRef.current = canvas;
        setComposedUrl(canvas.toDataURL('image/png'));
      } catch {
        // Ignore transient render failure
      }
    };

    renderScene();
    return () => {
      cancelled = true;
    };
  }, [cutoutUrl, activeScene, customBgUrl, addShadow, subjectScale]);

  const handleCustomBgSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCustomBgUrl(ev.target.result);
      toast.success('Custom backdrop applied!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownload = (ext = 'jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    const url = canvas.toDataURL(mime, 0.94);
    downloadBlobUrl(url, `uploadio-studio-bg-${Date.now()}.${ext}`);
    trackEvent('bg_generator_download', { scene: customBgUrl ? 'custom' : activeScene.id, format: ext });
    toast.success(`Studio ${ext.toUpperCase()} downloaded!`, { icon: '🎨' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-purple-50/20 to-white font-sans text-gray-800 pt-6 sm:pt-8 pb-16">
      <SEO
        title="AI Studio Backdrop Swap — Change Photo Background Free | Uploadio"
        description="Replace boring walls with sleek studio gradients, warm softbox scenes, or your own custom backdrop image right in your browser."
        url="/ai-background-generator"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-1">
              <Link to="/" className="hover:text-gray-700">Home</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to="/labs" className="hover:text-gray-700">Labs</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-purple-600">Studio Backdrops</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
              <span>Studio Backdrop Swap</span>
              <span className="text-[11px] font-black uppercase bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                Live Beta
              </span>
            </h1>
          </div>

          {uploadedImage && (
            <button
              type="button"
              onClick={() => {
                setUploadedImage(null);
                setCutoutUrl(null);
                setComposedUrl(null);
              }}
              className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
            >
              Upload New Photo
            </button>
          )}
        </div>

        {!uploadedImage ? (
          <div className="max-w-3xl mx-auto space-y-4">
            <ImageUploader onImageUpload={handleImageUpload} />
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white/85 rounded-2xl border border-gray-200/80 px-4 py-3 text-xs">
              <span className="font-semibold text-gray-600">
                Automatically isolates your portrait and places it in sleek studio gradients or custom scenes.
              </span>
              <button
                type="button"
                onClick={() =>
                  handleImageUpload({
                    preview: SAMPLE_BG_IMG,
                    name: 'sample-portrait.webp',
                    type: 'image/webp',
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold cursor-pointer"
              >
                Try Sample Photo →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Viewport */}
              <div className="lg:col-span-7 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-5 flex items-center justify-center min-h-[340px]">
                <div className="relative rounded-2xl overflow-hidden shadow-xl max-h-[62vh] bg-slate-900/5">
                  <img
                    src={composedUrl || uploadedImage.preview}
                    alt="Studio backdrop composite"
                    className="max-h-[58vh] max-w-full w-auto h-auto object-contain block"
                  />
                  {isProcessing && (
                    <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2">
                      <Loader2 className="w-7 h-7 animate-spin text-purple-400" />
                      <span className="text-xs font-extrabold">Cutting out subject...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Scene Controls */}
              <div className="lg:col-span-5 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                    Curated Studio Scenes
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {STUDIO_SCENES.map((scene) => {
                      const active = !customBgUrl && activeScene.id === scene.id;
                      return (
                        <button
                          key={scene.id}
                          type="button"
                          onClick={() => {
                            setCustomBgUrl(null);
                            setActiveScene(scene);
                          }}
                          className={`p-2 rounded-2xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/40'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <div
                            className="w-full h-7 rounded-lg mb-1.5 border border-black/5"
                            style={{
                              background: `linear-gradient(135deg, ${scene.stops[0]}, ${scene.stops[1]}, ${scene.stops[2]})`,
                            }}
                          />
                          <div className="text-xs font-extrabold text-gray-900 truncate">{scene.name}</div>
                          <div className="text-[10px] text-gray-500 truncate">{scene.vibe}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Background Upload */}
                <div>
                  <input
                    ref={customBgInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCustomBgSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => customBgInputRef.current?.click()}
                    className="w-full py-2 rounded-xl border border-dashed border-purple-300 bg-purple-50/60 hover:bg-purple-100/70 text-purple-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{customBgUrl ? 'Change Custom Background Image' : 'Upload Custom Background Photo'}</span>
                  </button>
                </div>

                {/* Fine Tune */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-gray-600 mb-1">
                      <span>Subject Scale</span>
                      <span>{subjectScale}%</span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={115}
                      value={subjectScale}
                      onChange={(e) => setSubjectScale(Number(e.target.value))}
                      className="w-full accent-purple-600"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setAddShadow(!addShadow)}
                      className={`w-full py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        addShadow
                          ? 'bg-purple-50 border-purple-300 text-purple-800'
                          : 'bg-white border-gray-200 text-gray-600'
                      }`}
                    >
                      {addShadow ? '✓ Studio Shadow On' : 'No Drop Shadow'}
                    </button>
                  </div>
                </div>

                {/* Download */}
                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <button
                    type="button"
                    disabled={isProcessing || !composedUrl}
                    onClick={() => handleDownload('jpg')}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold text-sm shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Studio JPG</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing || !composedUrl}
                    onClick={() => handleDownload('png')}
                    className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-purple-600" />
                    <span>Download High-Res PNG</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] font-semibold text-emerald-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>100% browser-rendered — works offline once loaded.</span>
                </div>
              </div>
            </div>

            <PostActionBar
              currentPath="/ai-background-generator"
              getTransferImage={() => composedUrl}
            />
          </div>
        )}
      </div>
    </div>
  );
}
