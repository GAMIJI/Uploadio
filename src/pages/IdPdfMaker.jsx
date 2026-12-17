import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FileText, IdCard, Upload, Download, RotateCw, Trash2,
  ArrowUp, ArrowDown, ShieldCheck, ArrowLeftRight, Sparkles, Check, Plus
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from './SEO';
import { trackEvent } from '../utils/analytics';
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas';
import { loadImageElement, downloadBlobUrl, formatFileBytes } from '../utils/imageProcessing';

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

const drawRotatedImage = (ctx, img, dx, dy, dw, dh, rotDeg = 0, bw = false) => {
  ctx.save();
  if (bw) {
    ctx.filter = 'grayscale(100%) contrast(120%)';
  }
  const cx = dx + dw / 2;
  const cy = dy + dh / 2;
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);

  const isRotated90 = Math.abs(rotDeg % 180) === 90;
  const boxW = isRotated90 ? dh : dw;
  const boxH = isRotated90 ? dw : dh;

  const imgRatio = (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
  const boxRatio = boxW / boxH;

  let drawW = boxW;
  let drawH = boxH;
  if (imgRatio > boxRatio) {
    drawH = boxW / imgRatio;
  } else {
    drawW = boxH * imgRatio;
  }

  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
};

export default function IdPdfMaker({
  initialTab = 'id',
  pageHeading = 'ID Card Front + Back Merger & Images to PDF',
  seoTitle = 'ID Card Front-Back Merger & Images to PDF Maker — Free | Uploadio',
  seoDescription = 'Combine Aadhaar, PAN, or Voter ID front and back onto one printable A4 sheet, or merge multiple photos and mark sheets into a compact PDF offline.',
  seoUrl = '/id-pdf-maker',
}) {
  const [mode, setMode] = useState(initialTab); // 'id' | 'pdf'

  // ID Card Front + Back states
  const [frontCard, setFrontCard] = useState(null); // { src, rot }
  const [backCard, setBackCard] = useState(null);
  const [idLayout, setIdLayout] = useState('stacked'); // 'stacked' | 'side'
  const [cardScale, setCardScale] = useState('standard'); // 'standard' | 'large'
  const [showCutBorder, setShowCutBorder] = useState(true);
  const [bwMode, setBwMode] = useState(false);
  const [mergedPreviewUrl, setMergedPreviewUrl] = useState(null);

  // Images to PDF states
  const [pdfPages, setPdfPages] = useState([]); // [{ id, name, src, rot, origBytes }]
  const [pdfPageFormat, setPdfPageFormat] = useState('a4'); // 'a4' | 'fit'
  const [pdfQuality, setPdfQuality] = useState(72); // 45 | 72 | 92
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const frontInputRef = useRef(null);
  const backInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const mergeCanvasRef = useRef(null);

  useEffect(() => {
    setMode(initialTab);
  }, [initialTab]);

  // Render A4 ID Card Merger Canvas (at crisp 150 DPI A4: 1240 x 1754 px)
  useEffect(() => {
    if (mode !== 'id' || (!frontCard && !backCard)) {
      setMergedPreviewUrl(null);
      return;
    }

    let cancelled = false;
    const renderMergedSheet = async () => {
      try {
        const A4_W = 1240;
        const A4_H = 1754;
        const canvas = document.createElement('canvas');
        canvas.width = A4_W;
        canvas.height = A4_H;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, A4_W, A4_H);

        const frontImg = frontCard ? await loadImageElement(frontCard.src) : null;
        const backImg = backCard ? await loadImageElement(backCard.src) : null;
        if (cancelled) return;

        // Subtle print guide header
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('A4 Print Sheet • Actual CR80 ID Scale', A4_W / 2, 56);

        const scaleMult = cardScale === 'large' ? 1.18 : 1.0;
        const cardW = idLayout === 'side' ? Math.round(520 * (cardScale === 'large' ? 1.06 : 1)) : Math.round(620 * scaleMult);
        const cardH = Math.round(cardW * 0.635); // Standard ID aspect (~85.6x54mm)

        const drawSlot = (img, rot, x, y, label) => {
          ctx.save();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(x, y, cardW, cardH);

          if (img) {
            drawRotatedImage(ctx, img, x + 8, y + 8, cardW - 16, cardH - 16, rot, bwMode);
          } else {
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 22px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`Upload ${label}`, x + cardW / 2, y + cardH / 2);
          }

          if (showCutBorder) {
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 6]);
            ctx.strokeRect(x, y, cardW, cardH);
          }
          ctx.restore();
        };

        if (idLayout === 'side') {
          const gap = 48;
          const totalW = cardW * 2 + gap;
          const startX = (A4_W - totalW) / 2;
          const y = 140;
          drawSlot(frontImg, frontCard?.rot || 0, startX, y, 'Front Side');
          drawSlot(backImg, backCard?.rot || 0, startX + cardW + gap, y, 'Back Side');
        } else {
          const x = (A4_W - cardW) / 2;
          const y1 = 120;
          const y2 = y1 + cardH + 65;
          drawSlot(frontImg, frontCard?.rot || 0, x, y1, 'Front Side');
          drawSlot(backImg, backCard?.rot || 0, x, y2, 'Back Side');
        }

        mergeCanvasRef.current = canvas;
        setMergedPreviewUrl(canvas.toDataURL('image/png'));
      } catch {
        toast.error('Failed to render ID sheet preview.');
      }
    };

    renderMergedSheet();
    return () => {
      cancelled = true;
    };
  }, [mode, frontCard, backCard, idLayout, cardScale, showCutBorder, bwMode]);

  const handleCardPick = async (side, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const src = await readFileAsDataUrl(file);
      if (side === 'front') setFrontCard({ src, rot: 0, name: file.name });
      else setBackCard({ src, rot: 0, name: file.name });
    } catch {
      toast.error('Could not read selected image.');
    }
    e.target.value = '';
  };

  const handleDownloadIdSheet = async (format = 'pdf') => {
    if (!mergeCanvasRef.current) return;
    const canvas = mergeCanvasRef.current;

    if (format === 'jpg' || format === 'png') {
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      downloadBlobUrl(canvas.toDataURL(mime, 0.95), `uploadio-id-sheet.${format}`);
      trackEvent('id_sheet_download', { format, layout: idLayout });
      toast.success(`A4 ID sheet (${format.toUpperCase()}) downloaded!`, { icon: '🪪' });
      return;
    }

    try {
      setIsExportingPdf(true);
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      doc.addImage(dataUrl, 'JPEG', 0, 0, 210, 297);
      doc.save(`uploadio-id-card-a4.pdf`);
      trackEvent('id_sheet_download', { format: 'pdf', layout: idLayout });
      toast.success('A4 Printable ID PDF downloaded!', { icon: '📄' });
    } catch {
      toast.error('Could not export PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // --- IMAGES TO PDF ---

  const handlePdfFilesSelect = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 30);
    if (!files.length) return;
    try {
      const loaded = await Promise.all(
        files.map(async (f) => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          origBytes: f.size,
          src: await readFileAsDataUrl(f),
          rot: 0,
        }))
      );
      setPdfPages((prev) => [...prev, ...loaded].slice(0, 30));
      toast.success(`Added ${loaded.length} page${loaded.length > 1 ? 's' : ''} to PDF`);
    } catch {
      toast.error('Could not read one of the selected files.');
    }
    e.target.value = '';
  };

  const movePdfPage = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= pdfPages.length) return;
    setPdfPages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleExportMultiPdf = async () => {
    if (!pdfPages.length) return;
    setIsExportingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      let doc = null;

      for (let i = 0; i < pdfPages.length; i++) {
        const page = pdfPages[i];
        const img = await loadImageElement(page.src);

        const maxSide = pdfQuality <= 50 ? 1100 : pdfQuality <= 75 ? 1600 : 2400;
        const isRot90 = Math.abs(page.rot % 180) === 90;
        const rawW = isRot90 ? img.height : img.width;
        const rawH = isRot90 ? img.width : img.height;
        const scale = Math.min(1, maxSide / Math.max(rawW, rawH));
        const cw = Math.max(100, Math.round(rawW * scale));
        const ch = Math.max(100, Math.round(rawH * scale));

        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cw, ch);
        drawRotatedImage(ctx, img, 0, 0, cw, ch, page.rot, false);

        const jpegUrl = c.toDataURL('image/jpeg', pdfQuality / 100);

        if (pdfPageFormat === 'fit') {
          const mmW = (cw * 25.4) / 150;
          const mmH = (ch * 25.4) / 150;
          const orientation = mmW > mmH ? 'landscape' : 'portrait';
          if (i === 0) {
            doc = new jsPDF({ orientation, unit: 'mm', format: [mmW, mmH] });
          } else {
            doc.addPage([mmW, mmH], orientation);
          }
          doc.addImage(jpegUrl, 'JPEG', 0, 0, mmW, mmH);
        } else {
          if (i === 0) {
            doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
          } else {
            doc.addPage('a4', 'portrait');
          }
          const margin = 10;
          const availW = 210 - margin * 2;
          const availH = 297 - margin * 2;
          const ratio = cw / ch;
          let drawW = availW;
          let drawH = drawW / ratio;
          if (drawH > availH) {
            drawH = availH;
            drawW = drawH * ratio;
          }
          const x = (210 - drawW) / 2;
          const y = (297 - drawH) / 2;
          doc.addImage(jpegUrl, 'JPEG', x, y, drawW, drawH);
        }
      }

      doc.save(`uploadio-documents-${Date.now()}.pdf`);
      trackEvent('images_to_pdf_export', { pages: pdfPages.length, quality: pdfQuality });
      toast.success(`Exported ${pdfPages.length}-page PDF!`, { icon: '📄' });
    } catch {
      toast.error('Failed to build PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-indigo-50/20 to-white font-sans text-gray-800 pt-6 sm:pt-8 pb-16">
      <SEO
        title={seoTitle}
        description={seoDescription}
        url={seoUrl}
        structuredData={[
          generateWebApplicationSchema(pageHeading, seoUrl, seoDescription),
          generateBreadcrumbSchema([
            { name: 'Home', url: '/' },
            { name: pageHeading, url: seoUrl },
          ]),
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        {/* Header + Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/95 rounded-2xl border border-gray-200/80 shadow-sm p-3 sm:px-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">{pageHeading}</h1>
            <p className="text-xs text-gray-500 font-medium">
              Merge ID card front &amp; back onto 1 A4 page or bundle mark sheets into a clean PDF — 100% offline.
            </p>
          </div>

          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setMode('id')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                mode === 'id' ? 'bg-white text-indigo-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>ID Front + Back</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('pdf')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                mode === 'pdf' ? 'bg-white text-indigo-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Images to PDF</span>
            </button>
          </div>
        </div>

        {/* Hidden file inputs */}
        <input ref={frontInputRef} type="file" accept="image/*" onChange={(e) => handleCardPick('front', e)} className="hidden" />
        <input ref={backInputRef} type="file" accept="image/*" onChange={(e) => handleCardPick('back', e)} className="hidden" />
        <input ref={pdfInputRef} type="file" accept="image/*" multiple onChange={handlePdfFilesSelect} className="hidden" />

        {mode === 'id' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Upload Slots & Settings */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {/* Front Slot */}
                  <div className="p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 flex flex-col items-center text-center gap-2">
                    <span className="text-[11px] font-black uppercase text-indigo-700">1. Front Side</span>
                    {frontCard ? (
                      <>
                        <img src={frontCard.src} alt="ID Front" className="h-20 w-full object-contain rounded-lg bg-white p-1 border" />
                        <div className="flex gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={() => setFrontCard((c) => ({ ...c, rot: (c.rot + 90) % 360 }))}
                            className="flex-1 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-bold text-gray-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" /> Rotate
                          </button>
                          <button
                            type="button"
                            onClick={() => frontInputRef.current?.click()}
                            className="flex-1 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-bold text-indigo-700 cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => frontInputRef.current?.click()}
                        className="w-full py-6 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload Front</span>
                      </button>
                    )}
                  </div>

                  {/* Back Slot */}
                  <div className="p-3 rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/30 flex flex-col items-center text-center gap-2">
                    <span className="text-[11px] font-black uppercase text-purple-700">2. Back Side</span>
                    {backCard ? (
                      <>
                        <img src={backCard.src} alt="ID Back" className="h-20 w-full object-contain rounded-lg bg-white p-1 border" />
                        <div className="flex gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={() => setBackCard((c) => ({ ...c, rot: (c.rot + 90) % 360 }))}
                            className="flex-1 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-bold text-gray-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" /> Rotate
                          </button>
                          <button
                            type="button"
                            onClick={() => backInputRef.current?.click()}
                            className="flex-1 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-bold text-purple-700 cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => backInputRef.current?.click()}
                        className="w-full py-6 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-xs font-bold text-purple-700 flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload Back</span>
                      </button>
                    )}
                  </div>
                </div>

                {(frontCard || backCard) && (
                  <button
                    type="button"
                    onClick={() => {
                      const tmp = frontCard;
                      setFrontCard(backCard);
                      setBackCard(tmp);
                    }}
                    className="w-full py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-600 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Swap Front &amp; Back</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] font-extrabold uppercase text-gray-400 block mb-1">A4 Arrangement</label>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setIdLayout('stacked')}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          idLayout === 'stacked' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                        }`}
                      >
                        Stacked
                      </button>
                      <button
                        type="button"
                        onClick={() => setIdLayout('side')}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          idLayout === 'side' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                        }`}
                      >
                        Side-by-Side
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold uppercase text-gray-400 block mb-1">Card Print Size</label>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setCardScale('standard')}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          cardScale === 'standard' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                        }`}
                      >
                        CR80 Std
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardScale('large')}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          cardScale === 'large' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                        }`}
                      >
                        Large 1.2×
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCutBorder(!showCutBorder)}
                    className={`flex-1 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      showCutBorder ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-white border-gray-200 text-gray-600'
                    }`}
                  >
                    {showCutBorder ? '✓ Cut Outline' : 'No Outline'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBwMode(!bwMode)}
                    className={`flex-1 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      bwMode ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-200 text-gray-600'
                    }`}
                  >
                    {bwMode ? '✓ Xerox B&W On' : 'Xerox B&W'}
                  </button>
                </div>

                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <button
                    type="button"
                    disabled={!mergedPreviewUrl || isExportingPdf}
                    onClick={() => handleDownloadIdSheet('pdf')}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isExportingPdf ? 'Generating A4 PDF...' : 'Download Print-Ready A4 PDF'}</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!mergedPreviewUrl}
                      onClick={() => handleDownloadIdSheet('jpg')}
                      className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer disabled:opacity-40"
                    >
                      JPG Sheet
                    </button>
                    <button
                      type="button"
                      disabled={!mergedPreviewUrl}
                      onClick={() => handleDownloadIdSheet('png')}
                      className="py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer disabled:opacity-40"
                    >
                      PNG Sheet
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live A4 Sheet Preview */}
            <div className="lg:col-span-7 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-6 flex flex-col items-center justify-center min-h-[420px]">
              {mergedPreviewUrl ? (
                <img
                  src={mergedPreviewUrl}
                  alt="Merged ID card A4 sheet preview"
                  className="max-h-[68vh] w-auto rounded-lg border border-gray-300 shadow-xl"
                />
              ) : (
                <div className="text-center max-w-sm space-y-2 text-gray-500">
                  <IdCard className="w-12 h-12 text-indigo-300 mx-auto" />
                  <h3 className="text-base font-extrabold text-gray-800">Upload ID Front &amp; Back</h3>
                  <p className="text-xs leading-relaxed">
                    Your Aadhaar, PAN, Driving Licence, or Voter ID automatically aligns to crisp CR80 dimensions on an A4 print page.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* IMAGES TO PDF MODE */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-gray-900">PDF Pages ({pdfPages.length})</h2>
                  <p className="text-xs text-gray-500">Reorder pages, rotate sideways scans, or add more photos.</p>
                </div>
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Images</span>
                </button>
              </div>

              {pdfPages.length === 0 ? (
                <div
                  onClick={() => pdfInputRef.current?.click()}
                  className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 rounded-2xl p-12 text-center cursor-pointer transition-colors bg-indigo-50/20"
                >
                  <Upload className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
                  <div className="text-sm font-extrabold text-gray-900 mb-1">Select Mark Sheets, Documents, or Photos</div>
                  <p className="text-xs text-gray-500">Supports up to 30 JPG, PNG, or WEBP files — processed 100% on your device.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {pdfPages.map((pg, idx) => (
                    <div key={pg.id} className="p-2 rounded-2xl border border-gray-200 bg-slate-50 flex flex-col gap-2">
                      <div className="relative h-32 bg-white rounded-xl border border-gray-100 flex items-center justify-center overflow-hidden p-1">
                        <img
                          src={pg.src}
                          alt={pg.name}
                          style={{ transform: `rotate(${pg.rot}deg)` }}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                        <span className="absolute top-1.5 left-1.5 bg-gray-900/80 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-gray-600 truncate">{pg.name}</div>
                      <div className="text-[9px] text-gray-400 -mt-1.5">{formatFileBytes(pg.origBytes)}</div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => movePdfPage(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePdfPage(idx, 1)}
                          disabled={idx === pdfPages.length - 1}
                          className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPdfPages((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, rot: (item.rot + 90) % 360 } : item))
                            )
                          }
                          className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 cursor-pointer"
                          title="Rotate 90°"
                        >
                          <RotateCw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPdfPages((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg bg-white border border-red-200 text-red-600 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 bg-white/95 rounded-3xl border border-gray-200/80 shadow-lg p-4 sm:p-5 space-y-4">
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                  Page Sizing
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPdfPageFormat('a4')}
                    className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      pdfPageFormat === 'a4' ? 'bg-indigo-50 border-indigo-600 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                    }`}
                  >
                    A4 Portrait Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfPageFormat('fit')}
                    className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      pdfPageFormat === 'fit' ? 'bg-indigo-50 border-indigo-600 text-indigo-800' : 'bg-white border-gray-200 text-gray-600'
                    }`}
                  >
                    Original Ratio
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                  PDF Compression Target
                </label>
                <div className="space-y-1.5">
                  {[
                    { q: 90, label: 'High Print Quality', hint: 'Sharpest text & scans' },
                    { q: 72, label: 'Balanced (<500 KB Friendly)', hint: 'Recommended for portals' },
                    { q: 48, label: 'Compact (<200 KB Friendly)', hint: 'Strict government forms' },
                  ].map((opt) => (
                    <button
                      key={opt.q}
                      type="button"
                      onClick={() => setPdfQuality(opt.q)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        pdfQuality === opt.q
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                          : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold">{opt.label}</div>
                        <div className="text-[10px] text-gray-500">{opt.hint}</div>
                      </div>
                      {pdfQuality === opt.q && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!pdfPages.length || isExportingPdf}
                onClick={handleExportMultiPdf}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isExportingPdf ? 'Building PDF...' : `Create ${pdfPages.length}-Page PDF`}</span>
              </button>

              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] font-semibold text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Files never leave your device — zero server upload.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
