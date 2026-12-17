import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Printer as PrinterIcon, ArrowLeft, ZoomIn, ZoomOut,
  AlertCircle, FileText, Settings2, Image as ImageIcon,
  ChevronDown, Maximize, Loader2, Link2, Unlink, X, Scissors
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import { trackEvent } from '../utils/analytics';

// Helper to draw images centered and with object-fit: cover, preventing distortion
const drawImageCover = (ctx, img, dx, dy, dw, dh) => {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  if (!imgW || !imgH || dw <= 0 || dh <= 0) return;

  const imgAspect = imgW / imgH;
  const targetAspect = dw / dh;
  let sx = 0, sy = 0, sw = imgW, sh = imgH;

  if (imgAspect > targetAspect) {
    sw = imgH * targetAspect;
    sx = (imgW - sw) / 2;
  } else {
    sh = imgW / targetAspect;
    sy = (imgH - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
};

const resolveDefaultSheetSize = (passportSize) => {
  if (
    !passportSize ||
    (passportSize.width === 35 && passportSize.height === 45 && passportSize.unit === 'mm')
  ) {
    return { width: 29.2, height: 44.14, unit: 'mm' };
  }
  return {
    width: passportSize.width || 29.2,
    height: passportSize.height || 44.14,
    unit: passportSize.unit || 'mm',
  };
};

const PrintSheetGenerator = ({
  passportPhoto,
  passportSize,
  onBack,
}) => {
  const initialSheetSize = resolveDefaultSheetSize(passportSize);
  const [paperSize, setPaperSize] = useState('4x6');
  const [customWidth, setCustomWidth] = useState(4);
  const [customHeight, setCustomHeight] = useState(6);
  const [orientation, setOrientation] = useState('portrait');
  const [copies, setCopies] = useState('auto');
  const [dpi, setDpi] = useState(300);

  const [photoWidth, setPhotoWidth] = useState(initialSheetSize.width);
  const [photoHeight, setPhotoHeight] = useState(initialSheetSize.height);
  const [photoUnit, setPhotoUnit] = useState(initialSheetSize.unit);
  const [lockRatio, setLockRatio] = useState(true);

  const aspectRatio = useRef(initialSheetSize.width / initialSheetSize.height);

  const [pageMargin, setPageMargin] = useState(0.15);
  const [spacing, setSpacing] = useState(0.125);
  const [layoutAlign, setLayoutAlign] = useState('center');
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [photoBorder, setPhotoBorder] = useState(1);
  const [rotatePhotos, setRotatePhotos] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [layout, setLayout] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const previewCanvasRef = useRef(null);
  const previewContainerRef = useRef(null);
  const imageRef = useRef(null);

  const basePaperSizes = {
    '4x6': { name: '4×6"', w: 4, h: 6 },
    '5x7': { name: '5×7"', w: 5, h: 7 },
    'a4': { name: 'A4', w: 8.27, h: 11.69 },
    'letter': { name: 'Letter', w: 8.5, h: 11 },
    'custom': { name: 'Custom', w: customWidth, h: customHeight },
  };

  const copyOptions = ['auto', 2, 4, 6, 8, 12, 16, 20, 30];

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onBack?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  useEffect(() => {
    const resolved = resolveDefaultSheetSize(passportSize);
    setPhotoWidth(resolved.width);
    setPhotoHeight(resolved.height);
    setPhotoUnit(resolved.unit);
    aspectRatio.current = resolved.width / resolved.height;
  }, [passportSize?.width, passportSize?.height, passportSize?.unit]);

  const handleWidthChange = (val) => {
    setPhotoWidth(val);
    if (lockRatio && aspectRatio.current) {
      setPhotoHeight(Number((val / aspectRatio.current).toFixed(2)));
    }
  };

  const handleHeightChange = (val) => {
    setPhotoHeight(val);
    if (lockRatio && aspectRatio.current) {
      setPhotoWidth(Number((val * aspectRatio.current).toFixed(2)));
    }
  };

  const handleUnitChange = (newUnit) => {
    if (newUnit === photoUnit) return;
    let newW = photoWidth;
    let newH = photoHeight;
    if (photoUnit === 'mm' && newUnit === 'in') {
      newW /= 25.4;
      newH /= 25.4;
    } else if (photoUnit === 'in' && newUnit === 'mm') {
      newW *= 25.4;
      newH *= 25.4;
    }
    setPhotoWidth(Number(newW.toFixed(2)));
    setPhotoHeight(Number(newH.toFixed(2)));
    setPhotoUnit(newUnit);
  };

  const getPaperDimensions = useCallback(() => {
    let w, h, name;
    if (paperSize === 'custom') {
      w = customWidth || 4;
      h = customHeight || 6;
      name = 'Custom';
    } else {
      const base = basePaperSizes[paperSize];
      w = base.w;
      h = base.h;
      name = base.name;
    }
    return orientation === 'landscape'
      ? { width: h, height: w, name }
      : { width: w, height: h, name };
  }, [paperSize, customWidth, customHeight, orientation]);

  const getPhotoDimensionsInInches = useCallback(() => {
    let w = photoWidth || 1.38;
    let h = photoHeight || 1.77;
    if (photoUnit === 'mm') {
      w /= 25.4;
      h /= 25.4;
    } else if (photoUnit === 'px') {
      w /= 300;
      h /= 300;
    }
    return rotatePhotos ? { width: h, height: w } : { width: w, height: h };
  }, [photoWidth, photoHeight, photoUnit, rotatePhotos]);

  const calculateFit = useCallback(() => {
    const paper = getPaperDimensions();
    const photo = getPhotoDimensionsInInches();
    const availableWidth = paper.width - pageMargin * 2;
    const availableHeight = paper.height - pageMargin * 2;
    if (availableWidth <= 0 || availableHeight <= 0) return { cols: 0, rows: 0, total: 0 };

    const cols = Math.floor((availableWidth + spacing) / (photo.width + spacing));
    const rows = Math.floor((availableHeight + spacing) / (photo.height + spacing));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), total: Math.max(0, cols) * Math.max(0, rows) };
  }, [getPaperDimensions, getPhotoDimensionsInInches, pageMargin, spacing]);

  const generateLayout = useCallback(() => {
    if (!passportPhoto) return null;
    const paper = getPaperDimensions();
    const photo = getPhotoDimensionsInInches();
    const { cols, rows, total } = calculateFit();
    if (cols === 0 || rows === 0) return null;

    const actualCopies = copies === 'auto' ? total : Math.min(parseInt(copies, 10), total);
    const actualCols = Math.min(cols, actualCopies);
    const actualRows = Math.ceil(actualCopies / cols);

    const totalContentWidth = actualCols * photo.width + Math.max(0, actualCols - 1) * spacing;
    const totalContentHeight = actualRows * photo.height + Math.max(0, actualRows - 1) * spacing;

    const startX = layoutAlign === 'center' ? (paper.width - totalContentWidth) / 2 : pageMargin;
    const startY = layoutAlign === 'center' ? (paper.height - totalContentHeight) / 2 : pageMargin;

    const items = [];
    for (let i = 0; i < actualCopies; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      items.push({
        x: startX + col * (photo.width + spacing),
        y: startY + row * (photo.height + spacing),
        width: photo.width,
        height: photo.height,
        rotated: rotatePhotos,
      });
    }

    return {
      paperWidth: paper.width,
      paperHeight: paper.height,
      paperName: paper.name,
      items,
      cols,
      rows,
    };
  }, [passportPhoto, getPaperDimensions, getPhotoDimensionsInInches, calculateFit, copies, spacing, layoutAlign, pageMargin, rotatePhotos]);

  const drawCanvas = useCallback(
    (canvas, ctx, scale, isExport = false) => {
      if (!layout || !imageRef.current || !imageLoaded) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (!isExport) {
        ctx.save();
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        const mPx = pageMargin * scale;
        ctx.strokeRect(mPx, mPx, canvas.width - mPx * 2, canvas.height - mPx * 2);
        ctx.restore();
      }

      layout.items.forEach((item) => {
        const x = item.x * scale;
        const y = item.y * scale;
        const w = item.width * scale;
        const h = item.height * scale;

        if (item.rotated) {
          ctx.save();
          ctx.translate(x + w / 2, y + h / 2);
          ctx.rotate(Math.PI / 2);
          drawImageCover(ctx, imageRef.current, -h / 2, -w / 2, h, w);
          ctx.restore();
        } else {
          drawImageCover(ctx, imageRef.current, x, y, w, h);
        }

        if (photoBorder > 0) {
          ctx.save();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = isExport ? (photoBorder * scale) / 150 : photoBorder;
          ctx.strokeRect(x, y, w, h);
          ctx.restore();
        }

        if (showCutGuides) {
          ctx.save();
          ctx.strokeStyle = isExport ? '#1e293b' : '#ef4444';
          ctx.lineWidth = isExport ? 1 : 1.25;
          if (!isExport) ctx.setLineDash([3, 3]);
          const mark = isExport ? 14 * (scale / 300) : 7;

          const corners = [
            [x, y, -mark, 0, 0, -mark],
            [x + w, y, mark, 0, 0, -mark],
            [x, y + h, -mark, 0, 0, mark],
            [x + w, y + h, mark, 0, 0, mark],
          ];
          corners.forEach(([cx, cy, dx, dy1, dx2, dy2]) => {
            ctx.beginPath();
            ctx.moveTo(cx + dx, cy);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx, cy + dy2);
            ctx.stroke();
          });
          ctx.restore();
        }
      });
    },
    [layout, imageLoaded, pageMargin, photoBorder, showCutGuides]
  );

  const drawPreview = useCallback(() => {
    if (!previewCanvasRef.current || !layout || !imageLoaded) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const scale = 100;
    canvas.width = layout.paperWidth * scale;
    canvas.height = layout.paperHeight * scale;
    drawCanvas(canvas, ctx, scale, false);
  }, [layout, imageLoaded, drawCanvas]);

  const generatePrintData = async () => {
    if (!layout || !imageRef.current) return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = Math.round(layout.paperWidth * dpi);
    canvas.height = Math.round(layout.paperHeight * dpi);
    drawCanvas(canvas, ctx, dpi, true);
    return canvas;
  };

  const fitToScreen = useCallback(() => {
    if (!previewContainerRef.current || !layout) return;
    const container = previewContainerRef.current;
    const padding = container.clientWidth < 500 ? 28 : 48;
    const availableWidth = Math.max(120, container.clientWidth - padding);
    const availableHeight = Math.max(120, container.clientHeight - padding);
    const widthRatio = availableWidth / (layout.paperWidth * 100);
    const heightRatio = availableHeight / (layout.paperHeight * 100);
    setZoomLevel(Math.min(widthRatio, heightRatio, 1.35));
  }, [layout]);

  useEffect(() => {
    if (!passportPhoto) {
      setImageError(true);
      return;
    }
    setImageLoaded(false);
    setImageError(false);
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
    };
    img.onerror = () => {
      setImageError(true);
      setImageLoaded(false);
    };
    img.src = passportPhoto;
  }, [passportPhoto]);

  useEffect(() => {
    setLayout(generateLayout());
  }, [generateLayout]);

  useEffect(() => {
    if (layout && imageLoaded && imageRef.current) {
      const timer = requestAnimationFrame(() => {
        drawPreview();
        fitToScreen();
      });
      return () => cancelAnimationFrame(timer);
    }
  }, [layout, showCutGuides, photoBorder, imageLoaded, drawPreview, fitToScreen]);

  useEffect(() => {
    window.addEventListener('resize', fitToScreen);
    return () => window.removeEventListener('resize', fitToScreen);
  }, [fitToScreen]);

  const handlePrint = async () => {
    setIsGenerating(true);
    toast.loading('Preparing print sheet...', { id: 'print' });
    try {
      const canvas = await generatePrintData();
      if (!canvas) throw new Error('Generation failed');

      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow.document;
      iframeDoc.write(`
        <!DOCTYPE html><html><head><title>Uploadio Print Sheet</title>
        <style>
          @page { size: ${orientation}; margin: 0; }
          body { margin: 0; display: flex; justify-content: center; align-items: center; background: white; }
          img { width: 100vw; height: 100vh; object-fit: contain; }
        </style>
        </head><body>
          <img src="${canvas.toDataURL('image/png', 1.0)}" />
          <script>
            window.onload = () => { window.print(); setTimeout(() => window.parent.document.body.removeChild(window.frameElement), 1000); };
          </script>
        </body></html>
      `);
      iframeDoc.close();
      trackEvent('photo_downloaded', { tool: 'print_sheet', format: 'print' });
      toast.success('Print dialog opened!', { id: 'print' });
    } catch {
      toast.error('Print failed.', { id: 'print' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = async (format) => {
    setIsGenerating(true);
    toast.loading(`Saving ${format.toUpperCase()}...`, { id: 'export' });
    try {
      const canvas = await generatePrintData();
      if (!canvas) throw new Error('Generation failed');
      const dataUrl = canvas.toDataURL('image/png', 1.0);

      if (format === 'pdf') {
        const pdf = new jsPDF({
          orientation,
          unit: 'in',
          format: [layout.paperWidth, layout.paperHeight],
        });
        pdf.addImage(dataUrl, 'PNG', 0, 0, layout.paperWidth, layout.paperHeight);
        pdf.save(`uploadio-sheet-${paperSize}-${Date.now()}.pdf`);
      } else {
        const link = document.createElement('a');
        link.download = `uploadio-sheet-${paperSize}-${Date.now()}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      trackEvent('photo_downloaded', { tool: 'print_sheet', format });
      toast.success(`${format.toUpperCase()} sheet saved!`, { id: 'export', icon: '🎉' });
    } catch {
      toast.error('Export failed.', { id: 'export' });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!passportPhoto) {
    return (
      <div className="flex flex-col items-center justify-center p-10 text-center">
        <ImageIcon className="w-10 h-10 text-gray-300 mb-3" />
        <p className="text-sm font-bold text-gray-700 mb-4">Process a photo first before creating a print sheet.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          Back to Studio
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[90vh] sm:h-[85vh] max-h-[780px] bg-white overflow-hidden">
      {/* CLEAN COMPACT HEADER */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-600 hover:text-gray-900 bg-slate-100 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-gray-900 truncate">
              Print Sheet Generator
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {layout && (
            <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full">
              {layout.items.length} Photos • {layout.paperName}
            </span>
          )}
          <button
            type="button"
            onClick={onBack}
            aria-label="Close print sheet modal"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BODY: PREVIEW FIRST ON MOBILE, SPLIT CLEANLY ON DESKTOP */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* PREVIEW CANVAS (TOP ON MOBILE, RIGHT ON DESKTOP) */}
        <div
          ref={previewContainerRef}
          className="order-1 lg:order-2 h-[34vh] min-h-[210px] lg:h-auto lg:flex-1 relative bg-slate-100/90 border-b lg:border-b-0 lg:border-l border-gray-200/70 flex items-center justify-center overflow-auto p-3 sm:p-6"
        >
          {/* Compact Top-Right Zoom Bar */}
          {imageLoaded && layout && (
            <div className="absolute top-2.5 right-2.5 z-20 bg-white/95 backdrop-blur border border-gray-200/80 shadow-sm rounded-full px-1.5 py-1 flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.25, z - 0.12))}
                className="p-1 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold text-gray-700 w-9 text-center select-none">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(2, z + 0.12))}
                className="p-1 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitToScreen}
                className="p-1 text-blue-600 hover:bg-blue-50 rounded-full cursor-pointer"
                title="Fit to screen"
              >
                <Maximize className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {imageError ? (
            <div className="flex flex-col items-center text-red-500 bg-white px-5 py-4 rounded-2xl border border-red-100 shadow-sm">
              <AlertCircle className="w-7 h-7 mb-1.5" />
              <p className="font-bold text-xs">Failed to load image</p>
            </div>
          ) : !imageLoaded ? (
            <div className="flex flex-col items-center bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin mb-1.5" />
              <p className="font-bold text-xs text-gray-600">Preparing sheet...</p>
            </div>
          ) : (
            <div
              className="shadow-[0_14px_35px_rgba(15,23,42,0.16)] ring-1 ring-black/5 rounded-xs transition-all duration-150 shrink-0"
              style={{
                width: `${(layout?.paperWidth || 0) * 100 * zoomLevel}px`,
                height: `${(layout?.paperHeight || 0) * 100 * zoomLevel}px`,
              }}
            >
              <canvas ref={previewCanvasRef} className="bg-white w-full h-full block" />
            </div>
          )}
        </div>

        {/* SIMPLE SIDEBAR CONTROLS (BOTTOM ON MOBILE, LEFT ON DESKTOP) */}
        <div className="order-2 lg:order-1 w-full lg:w-[360px] shrink-0 bg-white flex flex-col min-h-0 flex-1 lg:flex-initial">
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5">
            {/* 1. Paper Size Quick Pills */}
            <div>
              <label className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1.5">
                Paper Size
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {Object.entries(basePaperSizes).map(([key, cfg]) => {
                  const active = paperSize === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPaperSize(key)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 border-gray-200 text-gray-700 hover:bg-slate-100'
                      }`}
                    >
                      {cfg.name}
                    </button>
                  );
                })}
              </div>

              {paperSize === 'custom' && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Width (in)</label>
                    <input
                      type="number"
                      min="1"
                      max="40"
                      step="0.1"
                      value={customWidth}
                      onChange={(e) => setCustomWidth(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Height (in)</label>
                    <input
                      type="number"
                      min="1"
                      max="40"
                      step="0.1"
                      value={customHeight}
                      onChange={(e) => setCustomHeight(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-slate-50 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Copies + Orientation Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Copies
                </label>
                <div className="relative">
                  <select
                    value={copies}
                    onChange={(e) => setCopies(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-slate-50 outline-none appearance-none cursor-pointer text-gray-900"
                  >
                    {copyOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'auto' ? `Auto Max (${layout?.cols * layout?.rows || 'Fit'})` : `${opt} Photos`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Orientation
                </label>
                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setOrientation('portrait')}
                    className={`py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      orientation === 'portrait' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-600'
                    }`}
                  >
                    Portrait
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('landscape')}
                    className={`py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      orientation === 'landscape' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-600'
                    }`}
                  >
                    Landscape
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Cut Guides & Border Quick Bar */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowCutGuides((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                  showCutGuides
                    ? 'bg-blue-50/70 border-blue-200 text-blue-800'
                    : 'bg-slate-50 border-gray-200 text-gray-600'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5" />
                  Cut Lines
                </span>
                <span className="text-[10px] font-black">{showCutGuides ? 'ON' : 'OFF'}</span>
              </button>

              <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 0, label: 'No' },
                  { id: 1, label: 'Thin' },
                  { id: 2, label: 'Bold' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setPhotoBorder(b.id)}
                    className={`py-1 text-[11px] font-bold rounded-lg cursor-pointer ${
                      photoBorder === b.id ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Optional Advanced Settings (Collapsed by default to keep modal simple) */}
            <div className="border border-gray-200/80 rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full px-3.5 py-2.5 bg-slate-50/80 hover:bg-slate-100/70 flex items-center justify-between text-xs font-bold text-gray-700 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Settings2 className="w-3.5 h-3.5 text-gray-500" />
                  <span>Advanced Size &amp; Margins</span>
                </span>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              {showAdvanced && (
                <div className="p-3.5 space-y-3 bg-white border-t border-gray-100 text-xs">
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">W ({photoUnit})</label>
                      <input
                        type="number"
                        step="0.1"
                        value={photoWidth}
                        onChange={(e) => handleWidthChange(Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded-lg font-semibold bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">H ({photoUnit})</label>
                      <input
                        type="number"
                        step="0.1"
                        value={photoHeight}
                        onChange={(e) => handleHeightChange(Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded-lg font-semibold bg-slate-50"
                      />
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setLockRatio((v) => !v)}
                        className={`p-1.5 rounded-lg border cursor-pointer ${lockRatio ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-gray-50 text-gray-400 border-gray-200'}`}
                        title="Lock aspect ratio"
                      >
                        {lockRatio ? <Link2 className="w-3.5 h-3.5" /> : <Unlink className="w-3.5 h-3.5" />}
                      </button>
                      <select
                        value={photoUnit}
                        onChange={(e) => handleUnitChange(e.target.value)}
                        className="flex-1 px-1.5 py-1 border border-gray-200 rounded-lg font-bold bg-slate-50 text-[11px]"
                      >
                        <option value="mm">mm</option>
                        <option value="in">in</option>
                        <option value="px">px</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-bold text-gray-600 mb-1">
                      <span>Margins &amp; Spacing</span>
                      <span className="font-mono">{pageMargin}&quot; / {spacing}&quot;</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="range" min="0" max="0.6" step="0.05" value={pageMargin} onChange={(e) => setPageMargin(Number(e.target.value))} className="w-full accent-blue-600" />
                      <input type="range" min="0" max="0.4" step="0.025" value={spacing} onChange={(e) => setSpacing(Number(e.target.value))} className="w-full accent-blue-600" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rotatePhotos}
                        onChange={(e) => setRotatePhotos(e.target.checked)}
                        className="rounded accent-blue-600"
                      />
                      <span>Auto-rotate 90°</span>
                    </label>

                    <select
                      value={dpi}
                      onChange={(e) => setDpi(Number(e.target.value))}
                      className="px-2 py-1 border border-gray-200 rounded-lg font-bold bg-slate-50 text-[11px]"
                    >
                      <option value={150}>150 DPI</option>
                      <option value={300}>300 DPI (HD)</option>
                      <option value={600}>600 DPI (Max)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setLayoutAlign('center')}
                      className={`py-1 font-bold rounded-lg cursor-pointer ${layoutAlign === 'center' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-500'}`}
                    >
                      Centered Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutAlign('top-left')}
                      className={`py-1 font-bold rounded-lg cursor-pointer ${layoutAlign === 'top-left' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-500'}`}
                    >
                      Top-Left Fit
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CLEAN FOOTER EXPORT BAR */}
          <div className="p-3.5 sm:p-4 border-t border-gray-100 bg-white shrink-0 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleExport('png')}
                disabled={isGenerating || !layout?.items?.length}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                disabled={isGenerating || !layout?.items?.length}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-4 h-4 text-rose-400" />
                <span>Save PDF</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              disabled={isGenerating || !layout?.items?.length}
              className="w-full py-2 rounded-xl border border-gray-200 hover:bg-slate-50 text-gray-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <PrinterIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>{isGenerating ? 'Preparing...' : 'Print Directly'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintSheetGenerator;
