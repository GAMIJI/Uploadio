import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Maximize2, Sparkles, Download, ChevronRight, ShieldCheck,
  Sliders, Loader2, ArrowLeftRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../SEO';
import ImageUploader from '../../components/ImageUploader';
import PostActionBar from '../../components/common/PostActionBar';
import { useToolIntegration } from '../../utils/useToolIntegration';
import { trackEvent } from '../../utils/analytics';
import { loadImageElement, downloadBlobUrl } from '../../utils/imageProcessing';

const SAMPLE_UPSCALE_IMG = '/samples/hero-before.webp';

const MAX_OUTPUT_SIDE = 4800;

/**
 * Progressive stepped upscale + unsharp-mask clarity pass on HTMLCanvasElement.
 */
const upscaleWithClarity = (img, scaleFactor, clarityPct) => {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const rawTargetW = Math.round(srcW * scaleFactor);
  const rawTargetH = Math.round(srcH * scaleFactor);
  const clampRatio = Math.min(1, MAX_OUTPUT_SIDE / Math.max(rawTargetW, rawTargetH));
  const targetW = Math.max(10, Math.round(rawTargetW * clampRatio));
  const targetH = Math.max(10, Math.round(rawTargetH * clampRatio));

  // Progressive 1.5x upsampling steps prevent soft blockiness
  let currCanvas = document.createElement('canvas');
  currCanvas.width = srcW;
  currCanvas.height = srcH;
  let currCtx = currCanvas.getContext('2d');
  currCtx.drawImage(img, 0, 0, srcW, srcH);

  let curW = srcW;
  let curH = srcH;
  while (curW * 1.5 < targetW || curH * 1.5 < targetH) {
    const nextW = Math.min(targetW, Math.round(curW * 1.5));
    const nextH = Math.min(targetH, Math.round(curH * 1.5));
    const nextCanvas = document.createElement('canvas');
    nextCanvas.width = nextW;
    nextCanvas.height = nextH;
    const nextCtx = nextCanvas.getContext('2d');
    nextCtx.imageSmoothingEnabled = true;
    nextCtx.imageSmoothingQuality = 'high';
    nextCtx.drawImage(currCanvas, 0, 0, nextW, nextH);
    currCanvas = nextCanvas;
    curW = nextW;
    curH = nextH;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(currCanvas, 0, 0, targetW, targetH);

  // Subtle unsharp-mask sharpen pass based on clarityPct
  const amount = Math.max(0, Math.min(1, clarityPct / 100)) * 0.65;
  if (amount > 0.02) {
    const imgData = outCtx.getImageData(0, 0, targetW, targetH);
    const src = new Uint8ClampedArray(imgData.data);
    const dst = imgData.data;

    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const idx = (y * targetW + x) * 4;
        const up = ((y - 1) * targetW + x) * 4;
        const dn = ((y + 1) * targetW + x) * 4;
        const lf = (y * targetW + (x - 1)) * 4;
        const rt = (y * targetW + (x + 1)) * 4;

        for (let c = 0; c < 3; c++) {
          const avgNeighbor = (src[up + c] + src[dn + c] + src[lf + c] + src[rt + c]) * 0.25;
          const detail = src[idx + c] - avgNeighbor;
          dst[idx + c] = Math.max(0, Math.min(255, Math.round(src[idx + c] + detail * amount)));
        }
      }
    }
    outCtx.putImageData(imgData, 0, 0);
  }

  return {
    canvas: outCanvas,
    origW: srcW,
    origH: srcH,
    outW: targetW,
    outH: targetH,
  };
};

export default function AIUpscaler() {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [scaleFactor, setScaleFactor] = useState(2);
  const [clarity, setClarity] = useState(55);
  const [isProcessing, setIsProcessing] = useState(false);
  const [upscaledUrl, setUpscaledUrl] = useState(null);
  const [dimensions, setDimensions] = useState(null);
  const [splitPos, setSplitPos] = useState(52);

  const canvasRef = useRef(null);
  const compareRef = useRef(null);
  const draggingRef = useRef(false);

  const handleImageUpload = useCallback((image) => {
    if (!image?.preview) return;
    setUploadedImage(image);
    setUpscaledUrl(null);
    setDimensions(null);
  }, []);

  useToolIntegration(Boolean(uploadedImage), handleImageUpload);

  const processUpscale = useCallback(async (imgSrc, factor, clarityVal) => {
    if (!imgSrc) return;
    setIsProcessing(true);
    try {
      const img = await loadImageElement(imgSrc);
      await new Promise((r) => setTimeout(r, 40));
      const { canvas, origW, origH, outW, outH } = upscaleWithClarity(img, factor, clarityVal);
      canvasRef.current = canvas;
      const url = canvas.toDataURL('image/png');
      setUpscaledUrl(url);
      setDimensions({ origW, origH, outW, outH });
    } catch {
      toast.error('Could not upscale this image.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  useEffect(() => {
    if (!uploadedImage?.preview) return;
    processUpscale(uploadedImage.preview, scaleFactor, clarity);
  }, [uploadedImage, scaleFactor, clarity, processUpscale]);

  const updateSplit = useCallback((clientX) => {
    const el = compareRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(5, Math.min(95, pct)));
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      updateSplit(e.touches ? e.touches[0].clientX : e.clientX);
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
  }, [updateSplit]);

  const handleDownload = (ext = 'png') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = ext === 'jpg' ? 'image/jpeg' : 'image/png';
    const url = canvas.toDataURL(mime, 0.95);
    downloadBlobUrl(url, `uploadio-${scaleFactor}x-upscaled-${Date.now()}.${ext}`);
    trackEvent('upscaler_download', { factor: scaleFactor, format: ext });
    toast.success(`${scaleFactor}X HD ${ext.toUpperCase()} downloaded!`, { icon: '🚀' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-cyan-50/20 to-white font-sans text-gray-800 pt-6 sm:pt-8 pb-16">
      <SEO
        title="2X & 4X Image Upscaler & Clarity Enhancer — Free | Uploadio"
        description="Upscale blurry or small images 2X to 4X resolution with crisp detail sharpening directly in your browser. Free and private."
        url="/ai-upscaler"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-1">
              <Link to="/" className="hover:text-gray-700">Home</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to="/labs" className="hover:text-gray-700">Labs</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-cyan-600">HD Upscaler</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
              <span>2X / 4X Clarity Upscaler</span>
              <span className="text-[11px] font-black uppercase bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                Live Beta
              </span>
            </h1>
          </div>

          {uploadedImage && (
            <button
              type="button"
              onClick={() => setUploadedImage(null)}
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
                Boost photo dimensions up to 4X with progressive edge sharpening right in your browser.
              </span>
              <button
                type="button"
                onClick={() =>
                  handleImageUpload({
                    preview: SAMPLE_UPSCALE_IMG,
                    name: 'sample-portrait.webp',
                    type: 'image/webp',
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-bold cursor-pointer"
              >
                Try Sample Photo →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Split Before/After Preview */}
              <div className="lg:col-span-8 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-gray-500 mb-3 px-1">
                  <span className="flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4 text-cyan-600" />
                    <span>Drag slider to compare Original vs {scaleFactor}X Enhanced</span>
                  </span>
                  {dimensions && (
                    <span className="font-mono text-[11px] bg-cyan-50 text-cyan-800 px-2.5 py-0.5 rounded-full">
                      {dimensions.origW}×{dimensions.origH} → {dimensions.outW}×{dimensions.outH} px
                    </span>
                  )}
                </div>

                <div
                  ref={compareRef}
                  onMouseDown={(e) => {
                    draggingRef.current = true;
                    updateSplit(e.clientX);
                  }}
                  onTouchStart={(e) => {
                    draggingRef.current = true;
                    updateSplit(e.touches[0].clientX);
                  }}
                  className="relative w-full min-h-[300px] h-[54vh] bg-slate-900/5 rounded-2xl border border-gray-200 overflow-hidden select-none cursor-ew-resize flex items-center justify-center"
                >
                  {upscaledUrl && (
                    <img
                      src={upscaledUrl}
                      alt="Upscaled preview"
                      className="max-h-full max-w-full w-auto h-auto object-contain pointer-events-none"
                    />
                  )}

                  <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  >
                    <img
                      src={uploadedImage.preview}
                      alt="Original before upscale"
                      className="max-h-full max-w-full w-auto h-auto object-contain"
                    />
                  </div>

                  <span className="absolute top-3 left-3 text-[10px] font-bold uppercase bg-black/65 text-white px-2.5 py-0.5 rounded-full pointer-events-none">
                    Original
                  </span>
                  <span className="absolute top-3 right-3 text-[10px] font-bold uppercase bg-cyan-600 text-white px-2.5 py-0.5 rounded-full pointer-events-none">
                    {scaleFactor}X Sharp
                  </span>

                  <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none" style={{ left: `${splitPos}%` }}>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-cyan-600 shadow-xl flex items-center justify-center text-xs font-black border border-gray-200">
                      ↔
                    </div>
                  </div>

                  {isProcessing && (
                    <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center">
                      <div className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg">
                        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                        <span>Enhancing {scaleFactor}X...</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Controls */}
              <div className="lg:col-span-4 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-5">
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                    Upscale Multiplier
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[2, 4].map((factor) => (
                      <button
                        key={factor}
                        type="button"
                        onClick={() => setScaleFactor(factor)}
                        className={`py-2.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                          scaleFactor === factor
                            ? 'border-cyan-600 bg-cyan-50 text-cyan-800 shadow-sm'
                            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {factor}X Resolution
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-extrabold text-gray-700 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Detail Clarity</span>
                    </span>
                    <span className="text-cyan-600">{clarity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={clarity}
                    onChange={(e) => setClarity(Number(e.target.value))}
                    className="w-full accent-cyan-600"
                  />
                </div>

                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <button
                    type="button"
                    disabled={isProcessing || !upscaledUrl}
                    onClick={() => handleDownload('png')}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {scaleFactor}X PNG</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing || !upscaledUrl}
                    onClick={() => handleDownload('jpg')}
                    className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Download Compact JPG</span>
                  </button>
                </div>

                <div className="p-3 rounded-2xl bg-cyan-50/70 border border-cyan-200/70 text-[11px] font-semibold text-cyan-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                  <span>Max side safely capped at 4800px so high-res exports work smoothly on phones and laptops.</span>
                </div>
              </div>
            </div>

            <PostActionBar
              currentPath="/ai-upscaler"
              getTransferImage={() => upscaledUrl}
            />
          </div>
        )}
      </div>
    </div>
  );
}
