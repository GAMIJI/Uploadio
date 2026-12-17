import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Eraser, Undo2, RotateCcw, Download, Sparkles, Eye,
  ChevronRight, ShieldCheck, CheckCircle, Sliders
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../SEO';
import ImageUploader from '../../components/ImageUploader';
import PostActionBar from '../../components/common/PostActionBar';
import { useToolIntegration } from '../../utils/useToolIntegration';
import { trackEvent } from '../../utils/analytics';
import { loadImageElement, downloadBlobUrl } from '../../utils/imageProcessing';

const SAMPLE_ERASER_IMG = '/samples/hero-before.webp';

/**
 * Radial neighbor-ring pixel heal inside circular stroke (cx, cy, radius)
 * with feathered edge blending for clean blemish, stamp, and object cleanup.
 */
const healBrushCircle = (ctx, width, height, cx, cy, radius, softness = 0.75) => {
  const r = Math.max(4, Math.round(radius));
  const outer = Math.round(r + Math.max(6, r * 0.55));
  const x0 = Math.max(0, Math.floor(cx - outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const x1 = Math.min(width - 1, Math.ceil(cx + outer));
  const y1 = Math.min(height - 1, Math.ceil(cy + outer));
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  if (w <= 2 || h <= 2) return;

  const imgData = ctx.getImageData(x0, y0, w, h);
  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;

  // Sample 12 evenly spaced points from the ring just outside the brush radius
  const sampleRing = [];
  const sampleR = r + Math.max(3, r * 0.28);
  for (let a = 0; a < 12; a++) {
    const theta = (a / 12) * Math.PI * 2;
    const sx = Math.min(w - 1, Math.max(0, Math.round(cx - x0 + Math.cos(theta) * sampleR)));
    const sy = Math.min(h - 1, Math.max(0, Math.round(cy - y0 + Math.sin(theta) * sampleR)));
    const idx = (sy * w + sx) * 4;
    sampleRing.push({
      dx: Math.cos(theta),
      dy: Math.sin(theta),
      r: src[idx],
      g: src[idx + 1],
      b: src[idx + 2],
      a: src[idx + 3],
    });
  }

  const rSq = r * r;
  for (let py = 0; py < h; py++) {
    const dy = py + y0 - cy;
    for (let px = 0; px < w; px++) {
      const dx = px + x0 - cx;
      const distSq = dx * dx + dy * dy;
      if (distSq > rSq) continue;

      const dist = Math.sqrt(distSq);
      const normDist = dist / r;
      const feather = normDist > softness ? 1 - (normDist - softness) / (1 - softness) : 1;

      // Directional inverse-distance weighted interpolation from perimeter ring
      let sumW = 0;
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let s = 0; s < sampleRing.length; s++) {
        const p = sampleRing[s];
        const edgeX = p.dx * sampleR;
        const edgeY = p.dy * sampleR;
        const d2 = (dx - edgeX) * (dx - edgeX) + (dy - edgeY) * (dy - edgeY) + 4;
        const weight = 1 / d2;
        sumW += weight;
        accR += p.r * weight;
        accG += p.g * weight;
        accB += p.b * weight;
        accA += p.a * weight;
      }

      const idx = (py * w + px) * 4;
      const blend = Math.max(0, Math.min(1, feather * 0.94));
      dst[idx] = Math.round(src[idx] * (1 - blend) + (accR / sumW) * blend);
      dst[idx + 1] = Math.round(src[idx + 1] * (1 - blend) + (accG / sumW) * blend);
      dst[idx + 2] = Math.round(src[idx + 2] * (1 - blend) + (accB / sumW) * blend);
      dst[idx + 3] = Math.round(src[idx + 3] * (1 - blend) + (accA / sumW) * blend);
    }
  }

  ctx.putImageData(imgData, x0, y0);
};

export default function MagicEraser() {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [brushSize, setBrushSize] = useState(26);
  const [softness, setSoftness] = useState(65);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [history, setHistory] = useState([]);
  const [strokeCount, setStrokeCount] = useState(0);

  const canvasRef = useRef(null);
  const lastPosRef = useRef(null);
  const originalUrlRef = useRef(null);

  const handleImageUpload = useCallback((image) => {
    if (!image?.preview) return;
    if (originalUrlRef.current?.startsWith('blob:') && originalUrlRef.current !== image.preview) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    originalUrlRef.current = image.preview;
    setUploadedImage(image);
    setStrokeCount(0);
    setHistory([]);
    setShowOriginal(false);
  }, []);

  useToolIntegration(Boolean(uploadedImage), handleImageUpload);

  useEffect(() => {
    if (!uploadedImage?.preview || !canvasRef.current) return;
    let cancelled = false;

    loadImageElement(uploadedImage.preview)
      .then((img) => {
        if (cancelled || !canvasRef.current) return;
        const canvas = canvasRef.current;
        const maxDim = 2000;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        setHistory([canvas.toDataURL('image/png')]);
      })
      .catch(() => {
        toast.error('Could not load image into Magic Eraser.');
      });

    return () => {
      cancelled = true;
    };
  }, [uploadedImage]);

  const getCanvasPoint = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) * canvas.width) / rect.width,
      y: ((clientY - rect.top) * canvas.height) / rect.height,
    };
  }, []);

  const scaledBrushRadius = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return brushSize;
    const rect = canvas.getBoundingClientRect();
    const factor = rect.width > 0 ? canvas.width / rect.width : 1;
    return Math.max(4, (brushSize * factor) / 2);
  }, [brushSize]);

  const applyBrushAt = useCallback((pt) => {
    const canvas = canvasRef.current;
    if (!canvas || !pt) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    healBrushCircle(ctx, canvas.width, canvas.height, pt.x, pt.y, scaledBrushRadius(), softness / 100);
  }, [scaledBrushRadius, softness]);

  const handlePointerDown = (e) => {
    if (!uploadedImage || showOriginal) return;
    if (e.cancelable) e.preventDefault();
    const pt = getCanvasPoint(e);
    if (!pt) return;
    setIsDrawing(true);
    lastPosRef.current = pt;
    applyBrushAt(pt);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing) return;
    if (e.cancelable) e.preventDefault();
    const pt = getCanvasPoint(e);
    const prev = lastPosRef.current;
    if (!pt || !prev) return;

    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(4, scaledBrushRadius() * 0.45);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= steps; i++) {
      applyBrushAt({ x: prev.x + (dx * i) / steps, y: prev.y + (dy * i) / steps });
    }
    lastPosRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!isDrawing || !canvasRef.current) return;
    setIsDrawing(false);
    lastPosRef.current = null;
    const snapshot = canvasRef.current.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-14), snapshot]);
    setStrokeCount((c) => c + 1);
  };

  const handleUndo = () => {
    if (history.length <= 1 || !canvasRef.current) return;
    const nextHistory = history.slice(0, -1);
    const prevSnapshot = nextHistory[nextHistory.length - 1];
    loadImageElement(prevSnapshot).then((img) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistory(nextHistory);
      setStrokeCount((c) => Math.max(0, c - 1));
    });
  };

  const handleResetAll = () => {
    if (!history.length || !canvasRef.current) return;
    loadImageElement(history[0]).then((img) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistory([history[0]]);
      setStrokeCount(0);
      toast.success('Photo restored to original!');
    });
  };

  const handleDownload = (ext = 'jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    const url = canvas.toDataURL(mime, 0.95);
    downloadBlobUrl(url, `uploadio-erased-${Date.now()}.${ext}`);
    trackEvent('magic_eraser_download', { format: ext, strokes: strokeCount });
    toast.success(`Cleaned ${ext.toUpperCase()} downloaded!`, { icon: '✨' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-rose-50/20 to-white font-sans text-gray-800 pt-6 sm:pt-8 pb-16">
      <SEO
        title="Magic Eraser & Object Remover — Clean Photos Free | Uploadio"
        description="Brush over unwanted objects, date stamps, text, wires, or facial blemishes to erase them cleanly right in your browser. 100% free and private."
        url="/magic-eraser"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-1">
              <Link to="/" className="hover:text-gray-700">Home</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to="/labs" className="hover:text-gray-700">Labs</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-rose-600">Magic Eraser</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
              <span>Magic Eraser & Spot Heal</span>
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
                Erase date stamps, power lines, facial blemishes, or small clutter 100% locally.
              </span>
              <button
                type="button"
                onClick={() =>
                  handleImageUpload({
                    preview: SAMPLE_ERASER_IMG,
                    name: 'sample-portrait.webp',
                    type: 'image/webp',
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
              >
                Try Sample Photo →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Canvas */}
              <div className="lg:col-span-8 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-3 sm:p-5 flex flex-col items-center">
                <div className="w-full flex items-center justify-between text-xs font-bold text-gray-500 mb-3 px-1">
                  <span className="flex items-center gap-1.5">
                    <Eraser className="w-4 h-4 text-rose-600" />
                    <span>Brush directly over anything you want to heal</span>
                  </span>
                  <button
                    type="button"
                    onMouseDown={() => setShowOriginal(true)}
                    onMouseUp={() => setShowOriginal(false)}
                    onMouseLeave={() => setShowOriginal(false)}
                    onTouchStart={() => setShowOriginal(true)}
                    onTouchEnd={() => setShowOriginal(false)}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer select-none"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Hold to Compare Original</span>
                  </button>
                </div>

                <div className="relative w-full min-h-[280px] max-h-[64vh] bg-slate-900/5 rounded-2xl border border-gray-200 flex items-center justify-center overflow-hidden p-2">
                  {showOriginal ? (
                    <img
                      src={uploadedImage.preview}
                      alt="Original photo"
                      className="max-h-[58vh] max-w-full w-auto h-auto object-contain rounded-lg"
                    />
                  ) : (
                    <canvas
                      ref={canvasRef}
                      onMouseDown={handlePointerDown}
                      onMouseMove={handlePointerMove}
                      onMouseUp={handlePointerUp}
                      onMouseLeave={handlePointerUp}
                      onTouchStart={handlePointerDown}
                      onTouchMove={handlePointerMove}
                      onTouchEnd={handlePointerUp}
                      className="max-h-[58vh] max-w-full w-auto h-auto rounded-lg shadow cursor-crosshair touch-none block"
                    />
                  )}
                </div>
              </div>

              {/* Right Controls */}
              <div className="lg:col-span-4 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-5">
                <div>
                  <div className="flex justify-between text-xs font-extrabold text-gray-700 mb-1.5">
                    <span>Brush Size</span>
                    <span className="text-rose-600">{brushSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={80}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-extrabold text-gray-700 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5 text-gray-500" />
                      <span>Edge Feather</span>
                    </span>
                    <span className="text-rose-600">{softness}%</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={95}
                    value={softness}
                    onChange={(e) => setSoftness(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={history.length <= 1}
                    className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo ({strokeCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    disabled={history.length <= 1}
                    className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleDownload('jpg')}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-700 hover:to-orange-700 text-white font-bold text-sm shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Cleaned JPG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload('png')}
                    className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-rose-600" />
                    <span>Download Lossless PNG</span>
                  </button>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] font-semibold text-emerald-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Tip: Dab small overlapping strokes around text or spots for natural skin & wall blending.</span>
                </div>
              </div>
            </div>

            <PostActionBar
              currentPath="/magic-eraser"
              getTransferImage={() => canvasRef.current?.toDataURL('image/png')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
