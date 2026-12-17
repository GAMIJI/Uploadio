import React, { useState, useRef, useEffect, useCallback, useMemo, Suspense, lazy } from 'react';
import {
  Download, RotateCcw, Crop as CropIcon, Check, Layers, Wand2, Sparkles,
  Image as ImageIcon, Loader2, Sliders, Upload, Undo2, ZoomIn, RotateCw,
  Grid, Printer, FileImage, Palette, Sun, Contrast, Droplet, Eye, X, Shield,
  Zap, Eraser, CheckCircle, Type, FileText, HelpCircle, Lightbulb, Globe,
  ChevronRight, ScanFace, RefreshCw, ArrowLeft, ArrowRight, PenTool
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../pages/SEO';
import { trackEvent } from '../utils/analytics';
import { useToolIntegration } from '../utils/useToolIntegration';
import PostActionBar from '../components/common/PostActionBar';
import { generateBreadcrumbSchema, generateWebApplicationSchema } from '../seo/schemas';
import { TipsModal } from '../components/passport/TipsModal';

// Lazy-load heavy modules only when needed
const PrintSheetGenerator = lazy(() => import('../components/PrintSheetGenerator'));
const ImageUploader = lazy(() => import('../components/ImageUploader'));
const SignaturePadModal = lazy(() => import('../components/SignaturePadModal'));

export const COUNTRY_PRESETS = [
  { id: 'in-passport', name: 'India Passport', flag: '🇮🇳', size: '35×45 mm', w: 35, h: 45, unit: 'mm', ratio: '35:45', bg: '#FFFFFF', note: 'White background • 70–80% face' },
  { id: 'us-visa', name: 'US Visa / 2×2"', flag: '🇺🇸', size: '2×2 in', w: 2, h: 2, unit: 'in', ratio: '1:1', bg: '#FFFFFF', note: 'Pure white • No glasses' },
  { id: 'uk-passport', name: 'UK / Schengen', flag: '🇪🇺', size: '35×45 mm', w: 35, h: 45, unit: 'mm', ratio: '35:45', bg: '#F3F4F6', note: 'Light grey or off-white' },
  { id: 'ca-passport', name: 'Canada Passport', flag: '🇨🇦', size: '50×70 mm', w: 50, h: 70, unit: 'mm', ratio: '50:70', bg: '#FFFFFF', note: 'White or light neutral' },
  { id: 'pan-card', name: 'PAN Card', flag: '💳', size: '30×35 mm', w: 30, h: 35, unit: 'mm', ratio: '30:35', bg: '#FFFFFF', note: 'White backdrop • Sharp face' },
  { id: 'aadhaar', name: 'Aadhaar Card', flag: '🆔', size: '25×30 mm', w: 25, h: 30, unit: 'mm', ratio: '25:30', bg: '#FFFFFF', note: 'Compact ID format' },
  { id: 'ssc-exam', name: 'Exam (Name + Date)', flag: '📝', size: '35×45 mm', w: 35, h: 45, unit: 'mm', ratio: '35:45', bg: '#FFFFFF', autoNameDate: true, defaultMaxKb: 50, note: 'SSC / UPSC / NEET (<50 KB)' },
  { id: 'signature', name: 'Signature (SSC/PAN)', flag: '✍️', size: '50×20 mm', w: 50, h: 20, unit: 'mm', ratio: '5:2', bg: '#FFFFFF', defaultMaxKb: 20, isSignature: true, note: 'White paper • Crisp ink (<20 KB)' },
];

const BACKDROP_SWATCHES = [
  { name: 'Pure White', color: '#FFFFFF', hint: 'Passport Std' },
  { name: 'Off White', color: '#FAFAFA', hint: 'US Visa' },
  { name: 'Light Grey', color: '#F3F4F6', hint: 'UK / EU' },
  { name: 'Sky Blue', color: '#DBEAFE', hint: 'Soft Studio' },
  { name: 'Official Blue', color: '#1E40AF', hint: 'Embassy' },
  { name: 'Navy', color: '#1E3A5F', hint: 'Formal ID' },
];

const KB_LIMIT_OPTIONS = [
  { id: 'hd', label: 'Max HD', desc: 'Best for printing', maxKb: null },
  { id: '200', label: '< 200 KB', desc: 'Visa portals', maxKb: 200 },
  { id: '50', label: '< 50 KB', desc: 'SSC / UPSC / PAN', maxKb: 50 },
  { id: '20', label: '< 20 KB', desc: 'Strict compact', maxKb: 20 },
];

// --- GEOMETRY & IMAGE HELPERS ---

const getCenteredCrop = (imgW, imgH, ratioStr = '35:45') => {
  if (!imgW || !imgH) return { width: 300, height: 300, x: 0, y: 0 };

  let targetRatio = null;
  if (ratioStr && ratioStr !== 'Free') {
    const [rw, rh] = ratioStr.split(':').map(Number);
    if (rw > 0 && rh > 0) targetRatio = rw / rh;
  }

  let width, height;
  if (!targetRatio) {
    width = imgW * 0.84;
    height = imgH * 0.84;
  } else {
    width = imgW * 0.84;
    height = width / targetRatio;
    if (height > imgH * 0.88) {
      height = imgH * 0.88;
      width = height * targetRatio;
    }
    if (width > imgW * 0.88) {
      width = imgW * 0.88;
      height = width / targetRatio;
    }
  }

  const x = Math.max(0, (imgW - width) / 2);
  // Keep top headroom intact so hair/forehead are never clipped in portrait shots
  const y = Math.max(0, Math.min(imgH - height, (imgH - height) * 0.14));
  return { width, height, x, y };
};

const adaptCropToAspectRatio = (curPos, curSize, imgW, imgH, ratioStr) => {
  if (!imgW || !imgH || !curSize?.width || !curSize?.height) {
    return getCenteredCrop(imgW, imgH, ratioStr);
  }

  let targetRatio = null;
  if (ratioStr && ratioStr !== 'Free') {
    const [rw, rh] = ratioStr.split(':').map(Number);
    if (rw > 0 && rh > 0) targetRatio = rw / rh;
  }

  let newW = curSize.width;
  let newH = curSize.height;

  if (targetRatio) {
    const area = Math.max(1600, curSize.width * curSize.height);
    newH = Math.sqrt(area / targetRatio);
    newW = newH * targetRatio;

    if (newW > imgW) {
      newW = imgW;
      newH = newW / targetRatio;
    }
    if (newH > imgH) {
      newH = imgH;
      newW = newH * targetRatio;
    }
  }

  newW = Math.max(40, Math.min(imgW, newW));
  newH = Math.max(40, Math.min(imgH, newH));

  const cx = curPos.x + curSize.width / 2;
  const x = Math.max(0, Math.min(imgW - newW, cx - newW / 2));
  // Anchor mostly to the top edge (15% delta) so headroom above the face stays preserved
  const rawY = curPos.y - (newH - curSize.height) * 0.15;
  const y = Math.max(0, Math.min(imgH - newH, rawY));

  return { width: newW, height: newH, x, y };
};

const getAspectRatioString = (width, height) => {
  if (!width || !height) return 'Free';
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const w = Math.round(width);
  const h = Math.round(height);
  const divisor = gcd(w, h) || 1;
  const rw = Math.round(w / divisor);
  const rh = Math.round(h / divisor);
  if (rw > 40 || rh > 40) return `${(width / height).toFixed(2)}:1`;
  return `${rw}:${rh}`;
};

const dataUrlSizeKb = (dataUrl) => {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.round((base64.length * 3) / 4 / 1024);
};

const encodeJpegUnderKb = (sourceCanvas, maxKb) => {
  if (!maxKb) {
    const dataUrl = sourceCanvas.toDataURL('image/jpeg', 0.94);
    return { dataUrl, sizeKb: dataUrlSizeKb(dataUrl), width: sourceCanvas.width, height: sourceCanvas.height };
  }

  let workCanvas = sourceCanvas;
  // Pre-clamp giant dimensions if aiming for compact portal KB
  const maxDim = maxKb <= 50 ? 600 : 1000;
  if (workCanvas.width > maxDim || workCanvas.height > maxDim) {
    const scale = maxDim / Math.max(workCanvas.width, workCanvas.height);
    const resized = document.createElement('canvas');
    resized.width = Math.round(workCanvas.width * scale);
    resized.height = Math.round(workCanvas.height * scale);
    const rCtx = resized.getContext('2d');
    rCtx.imageSmoothingEnabled = true;
    rCtx.imageSmoothingQuality = 'high';
    rCtx.drawImage(workCanvas, 0, 0, resized.width, resized.height);
    workCanvas = resized;
  }

  // Binary search JPEG quality for crisp result under maxKb
  let low = 0.25;
  let high = 0.94;
  let bestUrl = workCanvas.toDataURL('image/jpeg', low);

  for (let i = 0; i < 6; i++) {
    const mid = (low + high) / 2;
    const candidate = workCanvas.toDataURL('image/jpeg', mid);
    if (dataUrlSizeKb(candidate) <= maxKb) {
      bestUrl = candidate;
      low = mid;
    } else {
      high = mid;
    }
  }

  // Fallback downscale once if still above maxKb (e.g. <20 KB)
  if (dataUrlSizeKb(bestUrl) > maxKb) {
    const smaller = document.createElement('canvas');
    smaller.width = Math.max(180, Math.round(workCanvas.width * 0.65));
    smaller.height = Math.max(180, Math.round(workCanvas.height * 0.65));
    const sCtx = smaller.getContext('2d');
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(workCanvas, 0, 0, smaller.width, smaller.height);
    bestUrl = smaller.toDataURL('image/jpeg', 0.72);
    return { dataUrl: bestUrl, sizeKb: dataUrlSizeKb(bestUrl), width: smaller.width, height: smaller.height };
  }

  return { dataUrl: bestUrl, sizeKb: dataUrlSizeKb(bestUrl), width: workCanvas.width, height: workCanvas.height };
};

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export default function PassportPhotoMaker({
  defaultPresetId = 'in-passport',
  pageHeading = 'AI Passport Studio',
  seoTitle = 'Free AI Passport Photo Studio — Fast, Private & Official Specs',
  seoDescription = 'Make official passport, visa, PAN, signature, and exam photos in seconds. Auto crop to country presets, remove background to pure white, compress under 50 KB, and generate 4x6 print sheets.',
  seoUrl = '/passport-photo-maker',
} = {}) {
  const initialPreset = COUNTRY_PRESETS.find((p) => p.id === defaultPresetId) || COUNTRY_PRESETS[0];

  // Upload & Tab Navigation
  const [uploadedImage, setUploadedImage] = useState(null);
  const [activeTab, setActiveTab] = useState('crop'); // 'crop' | 'bg' | 'adjust' | 'export'
  const [showTipsModal, setShowTipsModal] = useState(false);
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [showSignaturePad, setShowSignaturePad] = useState(false);

  // Preset & Physical Dimensions
  const [selectedPresetId, setSelectedPresetId] = useState(initialPreset.id);
  const [passportWidth, setPassportWidth] = useState(initialPreset.w);
  const [passportHeight, setPassportHeight] = useState(initialPreset.h);
  const [passportUnit, setPassportUnit] = useState(initialPreset.unit);

  // Processed Caches
  const [cropResult, setCropResult] = useState(null);
  const [isCropDirty, setIsCropDirty] = useState(true);
  const [bgRemovedResult, setBgRemovedResult] = useState(null);
  const [useCutout, setUseCutout] = useState(false);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [printPreviewImage, setPrintPreviewImage] = useState(null);

  // Processing Status
  const [isProcessing, setIsProcessing] = useState(false);
  const [removalProgress, setRemovalProgress] = useState(0);
  const [removalStage, setRemovalStage] = useState('');

  // Crop State
  const [originalImageDimensions, setOriginalImageDimensions] = useState({ width: 0, height: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [cropPosition, setCropPosition] = useState({ x: 0, y: 0 });
  const [cropSize, setCropSize] = useState({ width: 300, height: 385 });
  const [cropAspectRatio, setCropAspectRatio] = useState(initialPreset.ratio || '35:45');
  const [showGrid, setShowGrid] = useState(true);
  const [showBiometricGuide, setShowBiometricGuide] = useState(!initialPreset.isSignature);
  const [faceMetrics, setFaceMetrics] = useState(null);
  const [isDetectingFace, setIsDetectingFace] = useState(false);
  const [noFaceBlocked, setNoFaceBlocked] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragStartCropPos, setDragStartCropPos] = useState({ x: 0, y: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState(null);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0, posX: 0, posY: 0 });

  // Adjustments & Exam Caption
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [autoEnhanced, setAutoEnhanced] = useState(false);

  const [enableNameDate, setEnableNameDate] = useState(false);
  const [personName, setPersonName] = useState('');
  const [photoDate, setPhotoDate] = useState('');
  const [fontSize, setFontSize] = useState(16);

  // Export KB Limiter
  const [targetMaxKb, setTargetMaxKb] = useState(null);

  // Manual Eraser Mode
  const [isEraserMode, setIsEraserMode] = useState(false);
  const [eraserSize, setEraserSize] = useState(22);
  const [isErasing, setIsErasing] = useState(false);
  const [eraserHistory, setEraserHistory] = useState([]);

  const imageRef = useRef(null);
  const cropRafRef = useRef(null);
  const progressTimerRef = useRef(null);
  const eraserCanvasRef = useRef(null);
  const lastEraserPos = useRef({ x: 0, y: 0 });
  const hasErasedRef = useRef(false);
  const eraserRafRef = useRef(null);
  const hasCustomCropRef = useRef(false);

  const activePreset = useMemo(
    () => COUNTRY_PRESETS.find((p) => p.id === selectedPresetId) || COUNTRY_PRESETS[0],
    [selectedPresetId]
  );

  // Cleanup blob URLs & timers on unmount
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (cropRafRef.current) cancelAnimationFrame(cropRafRef.current);
      if (eraserRafRef.current) cancelAnimationFrame(eraserRafRef.current);
    };
  }, []);

  // --- PRESET & UPLOAD HANDLERS ---

  const applyAspectRatioToBox = useCallback(async (ratio, dims = originalImageDimensions, forceReset = false) => {
    const nextRatio = ratio === 'Free' ? null : ratio;

    // If aspect ratio didn't actually change and crop already exists, keep user's crop & cutout intact
    if (!forceReset && nextRatio === cropAspectRatio && dims.width > 0 && dims.height > 0 && cropSize.width > 0) {
      return;
    }

    if (forceReset) {
      hasCustomCropRef.current = false;
    }

    setCropAspectRatio(nextRatio);
    setIsCropDirty(true);

    if (dims.width > 0 && dims.height > 0) {
      const nextBox = !forceReset && hasCustomCropRef.current
        ? adaptCropToAspectRatio(cropPosition, cropSize, dims.width, dims.height, nextRatio)
        : getCenteredCrop(dims.width, dims.height, nextRatio);

      setCropSize({ width: nextBox.width, height: nextBox.height });
      setCropPosition({ x: nextBox.x, y: nextBox.y });

      if (uploadedImage?.preview && activeTab !== 'crop') {
        try {
          const img = await loadImage(uploadedImage.preview);
          const canvas = document.createElement('canvas');
          const sx = Math.max(0, Math.round(nextBox.x));
          const sy = Math.max(0, Math.round(nextBox.y));
          const sw = Math.max(10, Math.min(img.width - sx, Math.round(nextBox.width)));
          const sh = Math.max(10, Math.min(img.height - sy, Math.round(nextBox.height)));
          canvas.width = sw;
          canvas.height = sh;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          setCropResult(canvas.toDataURL('image/png', 1.0));
          setIsCropDirty(false);
          setBgRemovedResult(null);
          setUseCutout(false);
        } catch {
          // Keep dirty flag so next export/tab switch catches it
        }
      }
    }
  }, [originalImageDimensions, uploadedImage, activeTab, cropAspectRatio, cropPosition, cropSize]);

  const clearUploadedAsset = useCallback(() => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    if (uploadedImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(uploadedImage.preview);
    }
    hasCustomCropRef.current = false;
    setFaceMetrics(null);
    setIsDetectingFace(false);
    setNoFaceBlocked(false);
    setUploadedImage(null);
    setImageLoaded(false);
    setOriginalImageDimensions({ width: 0, height: 0 });
    setCropResult(null);
    setIsCropDirty(true);
    setBgRemovedResult(null);
    setUseCutout(false);
    setPrintPreviewImage(null);
    setIsProcessing(false);
    setShowPrintSheet(false);
    setIsEraserMode(false);
    setEraserHistory([]);
    setZoom(100);
    setRotation(0);
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setAutoEnhanced(false);
    setActiveTab('crop');
  }, [uploadedImage]);

  const applyPreset = useCallback((preset, silent = false) => {
    const prevPreset = COUNTRY_PRESETS.find((p) => p.id === selectedPresetId);
    const switchingSignatureMode = Boolean(prevPreset?.isSignature) !== Boolean(preset.isSignature);

    if (switchingSignatureMode && uploadedImage) {
      clearUploadedAsset();
    }

    setSelectedPresetId(preset.id);
    setPassportWidth(preset.w);
    setPassportHeight(preset.h);
    setPassportUnit(preset.unit);
    if (preset.bg) setBgColor(preset.bg);
    setShowBiometricGuide(!preset.isSignature);

    if (preset.isSignature) {
      setContrast(30);
      setBrightness(12);
      setSaturation(-100);
      setAutoEnhanced(true);
      setEnableNameDate(false);
      setTargetMaxKb(preset.defaultMaxKb || 20);
      setActiveTab((prev) => (prev === 'bg' ? 'crop' : prev));
    } else {
      if (switchingSignatureMode) {
        setContrast(0);
        setBrightness(0);
        setSaturation(0);
        setAutoEnhanced(false);
        setTargetMaxKb(preset.defaultMaxKb || null);
      } else if (preset.defaultMaxKb) {
        setTargetMaxKb(preset.defaultMaxKb);
      }
      if (!preset.autoNameDate) {
        setEnableNameDate(false);
      }
    }

    if (preset.autoNameDate) {
      setEnableNameDate(true);
      if (!photoDate) {
        const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
        setPhotoDate(today);
      }
    }

    applyAspectRatioToBox(preset.ratio);
    if (!silent) {
      toast.success(
        switchingSignatureMode
          ? `${preset.name} ready — upload or draw a new ${preset.isSignature ? 'signature' : 'photo'}`
          : `${preset.name} (${preset.size}) selected`,
        { icon: preset.flag }
      );
    }
  }, [selectedPresetId, uploadedImage, clearUploadedAsset, applyAspectRatioToBox, photoDate]);

  useEffect(() => {
    const found = COUNTRY_PRESETS.find((p) => p.id === defaultPresetId);
    if (found) {
      applyPreset(found, true);
    }
  }, [defaultPresetId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleImageUpload = useCallback((image) => {
    if (!image?.preview) {
      toast.error('Invalid image file.');
      return;
    }
    if (uploadedImage?.preview?.startsWith('blob:')) {
      URL.revokeObjectURL(uploadedImage.preview);
    }
    hasCustomCropRef.current = false;
    setFaceMetrics(null);
    setIsDetectingFace(false);
    setNoFaceBlocked(false);
    setUploadedImage(image);
    setImageLoaded(false);
    setOriginalImageDimensions({ width: 0, height: 0 });
    setCropResult(null);
    setIsCropDirty(true);
    setBgRemovedResult(null);
    setUseCutout(false);
    setIsEraserMode(false);
    setEraserHistory([]);
    setActiveTab('crop');
  }, [uploadedImage]);

  const handleUseSample = useCallback((sampleUrl) => {
    handleImageUpload({
      preview: sampleUrl,
      name: 'sample-portrait.webp',
      type: 'image/webp',
    });
    toast.success('Demo portrait loaded!', { icon: '⚡' });
  }, [handleImageUpload]);

  useToolIntegration(Boolean(uploadedImage), handleImageUpload);

  const handleStartOver = clearUploadedAsset;

  // --- CROP ENGINE ---

  const runAutoFaceCenter = useCallback(async (imgEl, imgW, imgH, ratio, silent = false) => {
    if (!imgEl || !imgW || !imgH) return false;
    setIsDetectingFace(true);
    try {
      const { analyzePortraitFace, computeBiometricPassportCrop } = await import('../services/faceDetection');
      const analysis = await analyzePortraitFace(imgEl);
      if (analysis.status === 'no_face') {
        setShowBiometricGuide(false);
        setNoFaceBlocked(true);
        toast.error('No human face detected! Please upload a front-facing portrait photo.', {
          id: 'no-face-guard',
        });
        return false;
      }
      if (analysis.status !== 'found' || !analysis.face) {
        if (!silent) toast('Face detector offline — drag the frame manually.', { icon: 'ℹ️' });
        return false;
      }
      const nextCrop = computeBiometricPassportCrop(analysis.face, imgW, imgH, ratio);
      if (!nextCrop) return false;
      setCropSize({ width: nextCrop.width, height: nextCrop.height });
      setCropPosition({ x: nextCrop.x, y: nextCrop.y });
      setFaceMetrics({ headTiltDeg: nextCrop.headTiltDeg, confidence: nextCrop.confidence });
      setNoFaceBlocked(false);
      setShowBiometricGuide(true);
      setIsCropDirty(true);
      if (!silent) {
        hasCustomCropRef.current = true;
        toast.success('Face auto-centered to passport standards!', { icon: '🎯' });
      }
      return true;
    } catch {
      if (!silent) toast.error('Could not run face detection.');
      return false;
    } finally {
      setIsDetectingFace(false);
    }
  }, []);

  const onSourceImageLoad = useCallback((e) => {
    const imgEl = e.target;
    const w = imgEl.naturalWidth;
    const h = imgEl.naturalHeight;
    setOriginalImageDimensions({ width: w, height: h });
    const centered = getCenteredCrop(w, h, cropAspectRatio);
    setCropSize({ width: centered.width, height: centered.height });
    setCropPosition({ x: centered.x, y: centered.y });
    setIsCropDirty(true);
    setImageLoaded(true);

    if (!activePreset?.isSignature) {
      runAutoFaceCenter(imgEl, w, h, cropAspectRatio, true);
    }
  }, [cropAspectRatio, activePreset, runAutoFaceCenter]);

  const getRenderedImageMetrics = useCallback(() => {
    if (!imageRef.current || originalImageDimensions.width === 0) return null;
    const rect = imageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      rect,
      scaleX: originalImageDimensions.width / rect.width,
      scaleY: originalImageDimensions.height / rect.height,
    };
  }, [originalImageDimensions]);

  const getPointerInImage = useCallback((clientX, clientY) => {
    const metrics = getRenderedImageMetrics();
    if (!metrics) return { x: 0, y: 0 };
    const { rect, scaleX, scaleY } = metrics;
    return {
      x: Math.max(0, Math.min((clientX - rect.left) * scaleX, originalImageDimensions.width)),
      y: Math.max(0, Math.min((clientY - rect.top) * scaleY, originalImageDimensions.height)),
    };
  }, [getRenderedImageMetrics, originalImageDimensions]);

  const startCropInteraction = useCallback((clientX, clientY, target) => {
    if (target?.classList?.contains('resize-handle')) {
      setIsResizing(true);
      setResizeDirection(target.dataset.direction);
      const pos = getPointerInImage(clientX, clientY);
      setResizeStart({
        x: pos.x,
        y: pos.y,
        width: cropSize.width,
        height: cropSize.height,
        posX: cropPosition.x,
        posY: cropPosition.y,
      });
      return;
    }
    setIsDragging(true);
    const pos = getPointerInImage(clientX, clientY);
    setDragStart(pos);
    setDragStartCropPos({ x: cropPosition.x, y: cropPosition.y });
  }, [cropPosition, cropSize, getPointerInImage]);

  const processCropMove = useCallback((clientX, clientY) => {
    if (!isDragging && !isResizing) return;
    if (cropRafRef.current) cancelAnimationFrame(cropRafRef.current);

    cropRafRef.current = requestAnimationFrame(() => {
      const mousePos = getPointerInImage(clientX, clientY);

      if (isDragging) {
        const dx = mousePos.x - dragStart.x;
        const dy = mousePos.y - dragStart.y;
        setCropPosition({
          x: Math.max(0, Math.min(dragStartCropPos.x + dx, originalImageDimensions.width - cropSize.width)),
          y: Math.max(0, Math.min(dragStartCropPos.y + dy, originalImageDimensions.height - cropSize.height)),
        });
        hasCustomCropRef.current = true;
        setIsCropDirty(true);
      } else if (isResizing && resizeDirection) {
        const dx = mousePos.x - resizeStart.x;
        const dy = mousePos.y - resizeStart.y;
        let newW = resizeStart.width;
        let newH = resizeStart.height;
        let newX = resizeStart.posX;
        let newY = resizeStart.posY;

        let aspect = null;
        if (cropAspectRatio && cropAspectRatio !== 'Free') {
          const [rw, rh] = cropAspectRatio.split(':').map(Number);
          if (rw > 0 && rh > 0) aspect = rw / rh;
        }

        if (resizeDirection.includes('e')) newW = Math.max(50, resizeStart.width + dx);
        if (resizeDirection.includes('w')) {
          newW = Math.max(50, resizeStart.width - dx);
          newX = resizeStart.posX + resizeStart.width - newW;
        }
        if (resizeDirection.includes('s')) newH = Math.max(50, resizeStart.height + dy);
        if (resizeDirection.includes('n')) {
          newH = Math.max(50, resizeStart.height - dy);
          newY = resizeStart.posY + resizeStart.height - newH;
        }

        if (aspect) {
          if (resizeDirection === 'e' || resizeDirection === 'w') {
            newH = newW / aspect;
            newY = resizeStart.posY + (resizeStart.height - newH) / 2;
          } else if (resizeDirection === 'n' || resizeDirection === 's') {
            newW = newH * aspect;
            newX = resizeStart.posX + (resizeStart.width - newW) / 2;
          } else if (newW / newH > aspect) {
            newW = newH * aspect;
            if (resizeDirection.includes('w')) newX = resizeStart.posX + resizeStart.width - newW;
          } else {
            newH = newW / aspect;
            if (resizeDirection.includes('n')) newY = resizeStart.posY + resizeStart.height - newH;
          }
        }

        if (newX < 0) { newW += newX; newX = 0; if (aspect) newH = newW / aspect; }
        if (newY < 0) { newH += newY; newY = 0; if (aspect) newW = newH * aspect; }
        if (newX + newW > originalImageDimensions.width) {
          newW = originalImageDimensions.width - newX;
          if (aspect) newH = newW / aspect;
        }
        if (newY + newH > originalImageDimensions.height) {
          newH = originalImageDimensions.height - newY;
          if (aspect) newW = newH * aspect;
        }

        if (newW >= 40 && newH >= 40) {
          setCropSize({ width: newW, height: newH });
          setCropPosition({ x: newX, y: newY });
          hasCustomCropRef.current = true;
          setIsCropDirty(true);
        }
      }
    });
  }, [isDragging, isResizing, getPointerInImage, dragStart, dragStartCropPos, cropSize, originalImageDimensions, cropAspectRatio, resizeDirection, resizeStart]);

  useEffect(() => {
    if (!isDragging && !isResizing) return;
    const onMouseMove = (e) => processCropMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches.length > 0) processCropMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onEnd = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeDirection(null);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
      if (cropRafRef.current) cancelAnimationFrame(cropRafRef.current);
    };
  }, [isDragging, isResizing, processCropMove]);

  const ensureCropped = useCallback(async () => {
    if (!uploadedImage?.preview) throw new Error('No image loaded');
    if (!isCropDirty && cropResult) return cropResult;

    const img = await loadImage(uploadedImage.preview);
    const cw = Math.max(10, Math.round(cropSize.width || img.width));
    const ch = Math.max(10, Math.round(cropSize.height || img.height));
    const cx = Math.max(0, Math.round(cropPosition.x));
    const cy = Math.max(0, Math.round(cropPosition.y));

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    setCropResult(dataUrl);
    setIsCropDirty(false);
    // If user re-cropped the original photo, clear stale BG cutout so cutout matches crop
    if (bgRemovedResult && isCropDirty) {
      setBgRemovedResult(null);
      setUseCutout(false);
    }
    return dataUrl;
  }, [uploadedImage, isCropDirty, cropResult, cropSize, cropPosition, bgRemovedResult]);

  const handleTabSwitch = useCallback(async (tabId) => {
    if (tabId !== 'crop' && noFaceBlocked && !activePreset?.isSignature) {
      toast.error('Please upload a portrait photo or choose "Continue manually anyway" first.', {
        id: 'no-face-guard',
      });
      return;
    }
    if (tabId !== 'crop' && uploadedImage && (isCropDirty || !cropResult)) {
      try {
        await ensureCropped();
      } catch {
        // Fallback silently
      }
    }
    if (tabId !== 'bg') setIsEraserMode(false);
    setActiveTab(tabId);
  }, [uploadedImage, isCropDirty, cropResult, ensureCropped, noFaceBlocked, activePreset]);

  // --- AI BACKGROUND REMOVAL ---

  const handleRemoveBackground = useCallback(async () => {
    if (!uploadedImage?.preview) return;
    setIsProcessing(true);
    setRemovalProgress(10);
    setRemovalStage('Cropping & preparing AI...');

    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    let sim = 10;
    progressTimerRef.current = setInterval(() => {
      sim = Math.min(92, sim + Math.random() * 6 + 2);
      setRemovalProgress(sim);
      if (sim > 35 && sim < 70) setRemovalStage('Detecting portrait edges...');
      else if (sim >= 70) setRemovalStage('Refining hair & shoulders...');
    }, 120);

    try {
      const croppedUrl = await ensureCropped();
      const img = await loadImage(croppedUrl);
      const { removeBackground } = await import('../services/backgroundRemoval');
      const cutoutDataUrl = await removeBackground(img, 'auto', (p) => {
        setRemovalProgress(Math.max(sim, Math.min(96, Math.round(p * 100))));
      });

      if (!cutoutDataUrl) throw new Error('Cutout empty');
      setBgRemovedResult(cutoutDataUrl);
      setUseCutout(true);
      if (bgColor === 'transparent') {
        setBgColor(activePreset.bg || '#FFFFFF');
      }
      setRemovalProgress(100);
      setRemovalStage('Done');
      toast.success('Background removed cleanly!', { icon: '✨' });
    } catch {
      toast.error('Could not remove background. Please try another photo.');
    } finally {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      setIsProcessing(false);
    }
  }, [uploadedImage, ensureCropped, bgColor, activePreset]);

  // --- MANUAL ERASER ---

  useEffect(() => {
    if (!isEraserMode || !eraserCanvasRef.current || !bgRemovedResult) return;
    const canvas = eraserCanvasRef.current;
    const ctx = canvas.getContext('2d');
    loadImage(bgRemovedResult).then((img) => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setEraserHistory([bgRemovedResult]);
      hasErasedRef.current = false;
    });
  }, [isEraserMode]);

  const getEraserPos = useCallback((e) => {
    const canvas = eraserCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) * canvas.width) / rect.width,
      y: ((cy - rect.top) * canvas.height) / rect.height,
    };
  }, []);

  const strokeErase = useCallback((x1, y1, x2, y2) => {
    const canvas = eraserCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scaleFactor = Math.max(1, canvas.width / 500);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.lineWidth = eraserSize * scaleFactor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }, [eraserSize]);

  const handleEraserStart = useCallback((e) => {
    if (!isEraserMode) return;
    e.preventDefault();
    setIsErasing(true);
    hasErasedRef.current = true;
    const pos = getEraserPos(e);
    lastEraserPos.current = pos;
    strokeErase(pos.x, pos.y, pos.x, pos.y);
  }, [isEraserMode, getEraserPos, strokeErase]);

  const handleEraserMove = useCallback((e) => {
    if (!isErasing || !isEraserMode) return;
    e.preventDefault();
    hasErasedRef.current = true;
    const pos = getEraserPos(e);
    if (eraserRafRef.current) cancelAnimationFrame(eraserRafRef.current);
    eraserRafRef.current = requestAnimationFrame(() => {
      strokeErase(lastEraserPos.current.x, lastEraserPos.current.y, pos.x, pos.y);
      lastEraserPos.current = pos;
    });
  }, [isErasing, isEraserMode, getEraserPos, strokeErase]);

  const handleEraserEnd = useCallback(() => {
    if (!isErasing) return;
    setIsErasing(false);
    if (hasErasedRef.current && eraserCanvasRef.current) {
      const updated = eraserCanvasRef.current.toDataURL('image/png');
      setBgRemovedResult(updated);
      setEraserHistory((prev) => [...prev, updated]);
      hasErasedRef.current = false;
    }
  }, [isErasing]);

  const undoEraser = useCallback(() => {
    if (eraserHistory.length <= 1) return;
    const next = eraserHistory.slice(0, -1);
    const prevUrl = next[next.length - 1];
    setEraserHistory(next);
    setBgRemovedResult(prevUrl);
    if (eraserCanvasRef.current) {
      const canvas = eraserCanvasRef.current;
      const ctx = canvas.getContext('2d');
      loadImage(prevUrl).then((img) => {
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      });
    }
  }, [eraserHistory]);

  // --- AUTO STUDIO ENHANCE & EXPORT ENGINE ---

  const toggleAutoEnhance = useCallback(() => {
    if (!autoEnhanced) {
      setBrightness(6);
      setContrast(8);
      setSaturation(4);
      setAutoEnhanced(true);
      toast.success('Studio lighting balanced!', { icon: '✨' });
    } else {
      setBrightness(0);
      setContrast(0);
      setSaturation(0);
      setAutoEnhanced(false);
    }
  }, [autoEnhanced]);

  const buildFinalAsset = useCallback(async ({ format = 'png', maxKb = null } = {}) => {
    const baseCropped = await ensureCropped();
    const sourceUrl = useCutout && bgRemovedResult ? bgRemovedResult : baseCropped;
    const img = await loadImage(sourceUrl);

    // Keep sharp print-grade pixels (clamped cleanly at 1600px max edge for speed)
    const maxEdge = 1600;
    let outW = img.width;
    let outH = img.height;
    if (outW > maxEdge || outH > maxEdge) {
      const s = maxEdge / Math.max(outW, outH);
      outW = Math.round(outW * s);
      outH = Math.round(outH * s);
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (format === 'jpg' || (bgColor && bgColor !== 'transparent')) {
      ctx.fillStyle = bgColor && bgColor !== 'transparent' ? bgColor : '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom / 100, zoom / 100);
    ctx.translate(-outW / 2, -outH / 2);

    const filters = [];
    if (brightness !== 0) filters.push(`brightness(${100 + brightness}%)`);
    if (contrast !== 0) filters.push(`contrast(${100 + contrast}%)`);
    if (saturation !== 0) filters.push(`saturate(${100 + saturation}%)`);
    ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';

    ctx.drawImage(img, 0, 0, outW, outH);
    ctx.restore();

    if (enableNameDate && (personName || photoDate)) {
      const boxHeight = Math.max(36, Math.round(outH * 0.16));
      const boxY = outH - boxHeight;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, boxY, outW, boxHeight);

      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = Math.max(1, Math.round(outW * 0.003));
      ctx.beginPath();
      ctx.moveTo(0, boxY);
      ctx.lineTo(outW, boxY);
      ctx.stroke();

      const scaledFont = Math.round((outW / 350) * fontSize);
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (personName && photoDate) {
        ctx.font = `bold ${scaledFont}px sans-serif`;
        ctx.fillText(personName.toUpperCase(), outW / 2, boxY + boxHeight * 0.34);
        ctx.font = `600 ${Math.round(scaledFont * 0.82)}px sans-serif`;
        ctx.fillText(photoDate, outW / 2, boxY + boxHeight * 0.72);
      } else {
        ctx.font = `bold ${scaledFont}px sans-serif`;
        ctx.fillText((personName || photoDate).toUpperCase(), outW / 2, boxY + boxHeight * 0.5);
      }
    }

    if (format === 'jpg') {
      return encodeJpegUnderKb(canvas, maxKb);
    }
    const pngUrl = canvas.toDataURL('image/png', 1.0);
    return { dataUrl: pngUrl, sizeKb: dataUrlSizeKb(pngUrl), width: outW, height: outH };
  }, [ensureCropped, useCutout, bgRemovedResult, bgColor, rotation, zoom, brightness, contrast, saturation, enableNameDate, personName, photoDate, fontSize]);

  const handleDownload = useCallback(async (format = 'jpg') => {
    if (noFaceBlocked && !activePreset?.isSignature) {
      toast.error('Please upload a portrait photo or choose "Continue manually anyway" first.', {
        id: 'no-face-guard',
      });
      return;
    }
    setIsProcessing(true);
    try {
      const { dataUrl, sizeKb } = await buildFinalAsset({
        format,
        maxKb: format === 'jpg' ? targetMaxKb : null,
      });
      const link = document.createElement('a');
      link.download = `uploadio-${activePreset.id}-${Date.now()}.${format}`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      trackEvent('photo_downloaded', { tool: 'passport_maker', format });
      toast.success(`Downloaded ${format.toUpperCase()} (${sizeKb} KB)`, { icon: '✅' });
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [buildFinalAsset, targetMaxKb, activePreset, noFaceBlocked]);

  const handleDownloadPdf = useCallback(async () => {
    if (noFaceBlocked && !activePreset?.isSignature) {
      toast.error('Please upload a portrait photo or choose "Continue manually anyway" first.', {
        id: 'no-face-guard',
      });
      return;
    }
    setIsProcessing(true);
    try {
      const { dataUrl } = await buildFinalAsset({ format: 'jpg', maxKb: null });
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const sizeMm =
        passportUnit === 'mm'
          ? { w: passportWidth, h: passportHeight }
          : passportUnit === 'in'
            ? { w: passportWidth * 25.4, h: passportHeight * 25.4 }
            : { w: 35, h: 45 };
      doc.addImage(dataUrl, 'JPEG', 15, 15, sizeMm.w, sizeMm.h);
      doc.save(`uploadio-${activePreset.id}-${Date.now()}.pdf`);
      trackEvent('photo_downloaded', { tool: 'passport_maker', format: 'pdf' });
      toast.success('PDF downloaded!', { icon: '📄' });
    } catch {
      toast.error('Failed to generate PDF.');
    } finally {
      setIsProcessing(false);
    }
  }, [buildFinalAsset, passportUnit, passportWidth, passportHeight, activePreset, noFaceBlocked]);

  const handleOpenPrintSheet = useCallback(async () => {
    if (noFaceBlocked && !activePreset?.isSignature) {
      toast.error('Please upload a portrait photo or choose "Continue manually anyway" first.', {
        id: 'no-face-guard',
      });
      return;
    }
    setIsProcessing(true);
    try {
      const { dataUrl } = await buildFinalAsset({ format: 'jpg', maxKb: null });
      setPrintPreviewImage(dataUrl);
      setShowPrintSheet(true);
    } catch {
      toast.error('Failed to prepare print sheet.');
    } finally {
      setIsProcessing(false);
    }
  }, [buildFinalAsset]);

  // --- DERIVED DISPLAY STYLES ---

  const activePreviewImage = useMemo(() => {
    if (useCutout && bgRemovedResult) return bgRemovedResult;
    return cropResult || uploadedImage?.preview;
  }, [useCutout, bgRemovedResult, cropResult, uploadedImage]);

  const liveFilterStyle = useMemo(() => {
    const filters = [];
    if (brightness !== 0) filters.push(`brightness(${100 + brightness}%)`);
    if (contrast !== 0) filters.push(`contrast(${100 + contrast}%)`);
    if (saturation !== 0) filters.push(`saturate(${100 + saturation}%)`);
    return { filter: filters.join(' ') || 'none' };
  }, [brightness, contrast, saturation]);

  const getCropOverlayStyle = () => {
    const metrics = getRenderedImageMetrics();
    if (!metrics) return { display: 'none' };
    const { scaleX, scaleY } = metrics;
    return {
      position: 'absolute',
      left: `${cropPosition.x / scaleX}px`,
      top: `${cropPosition.y / scaleY}px`,
      width: `${cropSize.width / scaleX}px`,
      height: `${cropSize.height / scaleY}px`,
      border: '2px solid rgba(255, 255, 255, 0.95)',
      boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
      cursor: 'move',
      zIndex: 20,
      touchAction: 'none',
    };
  };

  const targetPixelDims = useMemo(() => {
    const wMm = passportUnit === 'mm' ? passportWidth : passportUnit === 'in' ? passportWidth * 25.4 : (passportWidth / 300) * 25.4;
    const hMm = passportUnit === 'mm' ? passportHeight : passportUnit === 'in' ? passportHeight * 25.4 : (passportHeight / 300) * 25.4;
    return {
      w: Math.round((wMm / 25.4) * 300),
      h: Math.round((hMm / 25.4) * 300),
    };
  }, [passportWidth, passportHeight, passportUnit]);

  const isSignatureMode = Boolean(activePreset?.isSignature);
  const isFaceBlocked = noFaceBlocked && !isSignatureMode;

  const studioTabs = isSignatureMode
    ? [
        { id: 'crop', label: 'Crop & Size', icon: CropIcon },
        { id: 'adjust', label: 'Ink Clean', icon: Sliders },
        { id: 'export', label: 'Export <20 KB', icon: Download },
      ]
    : [
        { id: 'crop', label: 'Crop & Size', icon: CropIcon },
        { id: 'bg', label: 'Background', icon: Wand2 },
        { id: 'adjust', label: 'Light & Text', icon: Sliders },
        { id: 'export', label: 'Export & Print', icon: Download },
      ];

  // --- SEO STRUCTURED DATA ---
  const structuredData = useMemo(
    () => [
      generateWebApplicationSchema(
        pageHeading,
        seoUrl,
        seoDescription
      ),
      generateBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: pageHeading, url: seoUrl },
      ]),
    ],
    [pageHeading, seoUrl, seoDescription]
  );

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDescription}
        url={seoUrl}
        structuredData={structuredData}
      />

      <style>{`
        .crop-overlay { touch-action: none; user-select: none; }
        .resize-handle { touch-action: none; }
        @keyframes scanLine {
          0% { top: 0%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { top: 98%; opacity: 0; }
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/30 font-sans text-gray-800">
        {!uploadedImage ? (
          /* ================= PHASE 1: ABOVE-THE-FOLD UPLOAD STUDIO ================= */
          <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-2 sm:pt-4 pb-8 space-y-2.5 sm:space-y-4 animate-in fade-in duration-300">
            {/* Single-Row Compact Header */}
            <div className="flex items-center justify-between gap-2 bg-white/80 backdrop-blur-xl px-3 sm:px-4 py-2 rounded-2xl border border-white shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-base sm:text-2xl font-black text-gray-900 tracking-tight truncate">
                  {pageHeading}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 shrink-0">
                  <Shield className="w-3 h-3 text-emerald-600" />
                  <span>100% In-Browser • Free</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowTipsModal(true)}
                className="text-[11px] sm:text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 sm:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>Tips</span>
                <span className="hidden sm:inline">&amp; Guidelines</span>
              </button>
            </div>

            {/* Top Main Workspace: Upload First (Zero Scroll) + Presets & Demo Beside */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
              {/* LEFT: Immediate Upload Dropzone */}
              <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl p-3 sm:p-5 border border-white shadow-xl shadow-blue-500/5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold text-gray-700 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Upload your portrait</span>
                  </span>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-full truncate max-w-[165px] sm:max-w-none">
                    {activePreset.flag} {activePreset.name} ({activePreset.size})
                  </span>
                </div>

                <Suspense
                  fallback={
                    <div className="p-8 flex justify-center">
                      <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                    </div>
                  }
                >
                  <ImageUploader onImageUpload={handleImageUpload} theme="blue" compact={true} />
                </Suspense>
              </div>

              {/* RIGHT: Document Format Picker & Instant Demo */}
              <div className="lg:col-span-5 flex flex-col gap-2.5 sm:gap-3.5 justify-between">
                {/* Country & Document Format (Horizontal pill row on mobile, 2-col grid on desktop) */}
                <div className="bg-white/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-white shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      Document Size
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-gray-400">Swipe or Tap</span>
                  </div>

                  <div className="flex lg:grid lg:grid-cols-2 gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0">
                    {COUNTRY_PRESETS.map((p) => {
                      const active = selectedPresetId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyPreset(p)}
                          className={`shrink-0 lg:shrink px-2.5 py-1.5 sm:py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                            active
                              ? 'border-blue-600 bg-blue-50/90 text-blue-900 ring-1 ring-blue-500/30 shadow-xs'
                              : 'border-gray-200/80 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                          }`}
                        >
                          <span className="text-base leading-none shrink-0">{p.flag}</span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] sm:text-xs font-bold whitespace-nowrap lg:truncate">{p.name}</div>
                            <div className="text-[10px] font-mono font-semibold text-gray-400 whitespace-nowrap">{p.size}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Instant Sample / Draw Signature */}
                <div className="bg-white/90 rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-white shadow-lg flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                        {isSignatureMode ? <PenTool className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                      </div>
                      <h2 className="text-[11px] sm:text-xs font-extrabold text-gray-900 uppercase tracking-wider">
                        {isSignatureMode ? 'Draw Digital Signature' : 'Try Sample Photo'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTipsModal(true)}
                      className="text-[11px] font-bold text-amber-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isSignatureMode ? 'Signature Rules' : 'Save 95% Printing'}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {isSignatureMode ? (
                    <button
                      type="button"
                      onClick={() => setShowSignaturePad(true)}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:opacity-95 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <PenTool className="w-4 h-4 text-blue-300" />
                      <span>Open Digital Signature Pad (Mouse / Touch)</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleUseSample('/samples/sample-1.webp')}
                        className="flex items-center gap-2 p-1.5 sm:p-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-all text-left cursor-pointer"
                      >
                        <img src="/samples/sample-1.webp" alt="Selfie demo" className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-gray-900 truncate">Selfie</div>
                          <div className="text-[10px] text-gray-400">Outdoor</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUseSample('/samples/sample-2.webp')}
                        className="flex items-center gap-2 p-1.5 sm:p-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-all text-left cursor-pointer"
                      >
                        <img src="/samples/sample-2.webp" alt="Portrait demo" className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-gray-900 truncate">Portrait</div>
                          <div className="text-[10px] text-gray-400">Indoor</div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ================= PHASE 2: ALL-IN-ONE FAST STUDIO ================= */
          <section className="max-w-7xl mx-auto px-2.5 sm:px-6 py-2 space-y-2.5">
            {/* Top Studio Toolbar */}
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm px-2.5 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
              {/* Left: Preset Indicator + Quick Switch */}
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                  <ScanFace className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Document Preset"
                    value={selectedPresetId}
                    onChange={(e) => {
                      const found = COUNTRY_PRESETS.find((p) => p.id === e.target.value);
                      if (found) applyPreset(found);
                    }}
                    className="text-xs sm:text-sm font-extrabold text-gray-900 bg-slate-100 hover:bg-slate-200/70 border border-gray-200 rounded-xl px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer"
                  >
                    {COUNTRY_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.flag} {p.name} ({p.size})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Center: Desktop 4-Tab Switcher */}
              <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {studioTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      disabled={tab.id !== 'crop' && isFaceBlocked}
                      onClick={() => handleTabSwitch(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-white text-blue-600 shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Right: Quick Utilities & Instant Finish */}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowTipsModal(true)}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Photo Guidelines"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  <span className="hidden sm:inline">Tips</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartOver}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Upload different photo"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>

                {!isSignatureMode ? (
                  <button
                    type="button"
                    onClick={handleOpenPrintSheet}
                    disabled={isProcessing || isFaceBlocked}
                    className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    title="4x6 & A4 Print Sheet"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="sm:hidden">Sheet</span>
                    <span className="hidden sm:inline">4×6 Print</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSignaturePad(true)}
                    className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-colors cursor-pointer"
                    title="Draw Signature"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>Draw Sign</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDownload('jpg')}
                  disabled={isProcessing || isFaceBlocked}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Mobile Tab Bar (3 tabs for signature, 4 for portrait) */}
            <div className={`grid ${isSignatureMode ? 'grid-cols-3' : 'grid-cols-4'} bg-white/95 backdrop-blur-xl rounded-2xl border border-gray-200/80 shadow-sm p-1 gap-1 lg:hidden`}>
              {studioTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={tab.id !== 'crop' && isFaceBlocked}
                    onClick={() => handleTabSwitch(tab.id)}
                    className={`py-1.5 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active ? 'bg-blue-600 text-white shadow-xs' : 'text-gray-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Studio Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
              {/* LEFT / CENTER: Live Stage */}
              <div className="lg:col-span-7 xl:col-span-8 bg-white/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-lg p-2.5 sm:p-4 flex flex-col items-center justify-between min-h-0 sm:min-h-[420px] relative overflow-hidden">
                {/* Stage Header Info */}
                <div className="w-full flex items-center justify-between text-[11px] sm:text-xs text-gray-500 mb-1.5 sm:mb-2 px-1 gap-2">
                  <span className="font-semibold flex items-center gap-1.5 truncate">
                    {activeTab === 'crop' ? (
                      <>
                        <CropIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">Drag box to align face</span>
                      </>
                    ) : isEraserMode ? (
                      <>
                        <Eraser className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span className="truncate">Brush background specks</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">Live WYSIWYG Preview</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono text-[10px] sm:text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold shrink-0">
                    {passportWidth}×{passportHeight}{passportUnit} • {targetPixelDims.w}×{targetPixelDims.h}px
                  </span>
                </div>

                {/* Canvas / Preview Area */}
                <div className="flex-1 w-full bg-slate-100/80 rounded-xl sm:rounded-2xl border border-gray-200/60 flex items-center justify-center p-2 sm:p-3 relative overflow-hidden min-h-[190px] sm:min-h-[340px]">
                  {activeTab === 'crop' ? (
                    /* CROP STAGE */
                    <div className="relative inline-block overflow-hidden rounded-lg shadow-xl select-none" style={{ lineHeight: 0 }}>
                      <img
                        ref={imageRef}
                        src={uploadedImage.preview}
                        alt="Crop workspace"
                        onLoad={onSourceImageLoad}
                        className={`max-w-full max-h-[28vh] sm:max-h-[46vh] w-auto h-auto block object-contain transition-all ${
                          noFaceBlocked && !isSignatureMode ? 'blur-sm brightness-50' : ''
                        }`}
                        draggable={false}
                      />
                      {noFaceBlocked && !isSignatureMode && (
                        <div className="absolute inset-0 z-40 flex items-center justify-center p-4" style={{ lineHeight: 'normal' }}>
                          <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-red-200 shadow-2xl p-4 sm:p-5 max-w-xs text-center space-y-3">
                            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                              <ScanFace className="w-5 h-5" />
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-sm font-black text-gray-900">No Human Face Detected</h3>
                              <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                                Passport &amp; ID photos require a clear front-facing human portrait.
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={handleStartOver}
                                className="w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                              >
                                Upload a Portrait Photo
                              </button>
                              <button
                                type="button"
                                onClick={() => setNoFaceBlocked(false)}
                                className="w-full py-1.5 text-[11px] font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
                              >
                                Continue manually anyway
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      {imageLoaded && originalImageDimensions.width > 0 && !(noFaceBlocked && !isSignatureMode) && (
                        <div
                          style={getCropOverlayStyle()}
                          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); startCropInteraction(e.clientX, e.clientY, e.target); }}
                          onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startCropInteraction(e.touches[0].clientX, e.touches[0].clientY, e.target); }}
                          className="crop-overlay"
                        >
                          {/* Biometric Head & Eye Alignment Guide */}
                          {showBiometricGuide && (
                            <svg
                              viewBox="0 0 100 128"
                              preserveAspectRatio="none"
                              className="absolute inset-0 w-full h-full pointer-events-none"
                            >
                              {/* Crown guide line */}
                              <line x1="15" y1="10" x2="85" y2="10" stroke="rgba(59,130,246,0.7)" strokeWidth="0.7" strokeDasharray="3 2" />
                              {/* Eye level line */}
                              <line x1="12" y1="54" x2="88" y2="54" stroke="rgba(16,185,129,0.8)" strokeWidth="0.8" strokeDasharray="3 2" />
                              {/* Face oval */}
                              <ellipse cx="50" cy="54" rx="27" ry="38" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.1" strokeDasharray="4 3" />
                              {/* Chin guide line */}
                              <line x1="20" y1="92" x2="80" y2="92" stroke="rgba(59,130,246,0.7)" strokeWidth="0.7" strokeDasharray="3 2" />
                            </svg>
                          )}

                          {/* Rule of Thirds Grid */}
                          {showGrid && (
                            <div className="absolute inset-0 pointer-events-none opacity-35">
                              <div className="absolute top-1/3 left-0 right-0 h-px bg-white" />
                              <div className="absolute top-2/3 left-0 right-0 h-px bg-white" />
                              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white" />
                              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white" />
                            </div>
                          )}

                          {/* Corner & Edge Handles */}
                          {[
                            { dir: 'nw', s: { top: -5, left: -5 } },
                            { dir: 'ne', s: { top: -5, right: -5 } },
                            { dir: 'sw', s: { bottom: -5, left: -5 } },
                            { dir: 'se', s: { bottom: -5, right: -5 } },
                            { dir: 'n', s: { top: -5, left: '50%', transform: 'translateX(-50%)' } },
                            { dir: 's', s: { bottom: -5, left: '50%', transform: 'translateX(-50%)' } },
                            { dir: 'w', s: { left: -5, top: '50%', transform: 'translateY(-50%)' } },
                            { dir: 'e', s: { right: -5, top: '50%', transform: 'translateY(-50%)' } },
                          ].map(({ dir, s }) => (
                            <div
                              key={dir}
                              data-direction={dir}
                              className="resize-handle"
                              style={{
                                position: 'absolute',
                                width: 14,
                                height: 14,
                                backgroundColor: '#ffffff',
                                border: '2.5px solid #2563EB',
                                borderRadius: '9999px',
                                cursor: `${dir}-resize`,
                                zIndex: 30,
                                boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                                ...s,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : isEraserMode && bgRemovedResult ? (
                    /* MANUAL ERASER CANVAS */
                    <div className="relative inline-block shadow-2xl rounded-lg overflow-hidden">
                      <div
                        className="absolute inset-0 z-0 opacity-25"
                        style={{ backgroundImage: 'repeating-conic-gradient(#cbd5e1 0% 25%, transparent 0% 50%)', backgroundSize: '16px 16px' }}
                      />
                      <canvas
                        ref={eraserCanvasRef}
                        className="relative z-10 max-h-[28vh] sm:max-h-[46vh] max-w-full w-auto h-auto cursor-crosshair touch-none block"
                        onMouseDown={handleEraserStart}
                        onMouseMove={handleEraserMove}
                        onMouseUp={handleEraserEnd}
                        onMouseLeave={handleEraserEnd}
                        onTouchStart={handleEraserStart}
                        onTouchMove={handleEraserMove}
                        onTouchEnd={handleEraserEnd}
                      />
                    </div>
                  ) : (
                    /* LIVE RESULT STAGE */
                    <div
                      className="relative inline-block shadow-2xl rounded-lg overflow-hidden transition-colors duration-200 ring-1 ring-black/10"
                      style={{ backgroundColor: bgColor !== 'transparent' ? bgColor : undefined }}
                    >
                      {bgColor === 'transparent' && (
                        <div
                          className="absolute inset-0 z-0 opacity-25"
                          style={{ backgroundImage: 'repeating-conic-gradient(#cbd5e1 0% 25%, transparent 0% 50%)', backgroundSize: '16px 16px' }}
                        />
                      )}

                      <div style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)`, transition: 'transform 0.1s ease-out' }}>
                        <img
                          src={activePreviewImage}
                          alt="Live passport photo preview"
                          className="relative z-10 max-w-full max-h-[28vh] sm:max-h-[46vh] w-auto h-auto object-contain block select-none"
                          style={liveFilterStyle}
                          draggable={false}
                        />
                      </div>

                      {enableNameDate && (personName || photoDate) && (
                        <div
                          className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-300 flex flex-col items-center justify-center z-20 px-2"
                          style={{ height: '16%', minHeight: '34px' }}
                        >
                          {personName && (
                            <span className="font-bold text-gray-900 uppercase truncate max-w-full leading-tight" style={{ fontSize: `${Math.max(9, fontSize * 0.75)}px` }}>
                              {personName}
                            </span>
                          )}
                          {photoDate && (
                            <span className="font-semibold text-gray-700 truncate max-w-full leading-tight" style={{ fontSize: `${Math.max(8, fontSize * 0.65)}px` }}>
                              {photoDate}
                            </span>
                          )}
                        </div>
                      )}

                      {/* AI Scanning Overlay */}
                      {isProcessing && removalStage && (
                        <div className="absolute inset-0 z-30 bg-slate-900/45 backdrop-blur-[2px] flex flex-col items-center justify-center text-white">
                          <div
                            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 shadow-[0_0_16px_4px_rgba(139,92,246,0.7)]"
                            style={{ animation: 'scanLine 1.8s ease-in-out infinite' }}
                          />
                          <div className="bg-gray-900/85 px-5 py-3.5 rounded-2xl border border-white/15 text-center shadow-2xl">
                            <Loader2 className="w-6 h-6 animate-spin text-purple-400 mx-auto mb-1.5" />
                            <div className="text-lg font-black">{Math.round(removalProgress)}%</div>
                            <div className="text-[11px] font-semibold text-gray-300">{removalStage}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Stage Footer Bar */}
                <div className="w-full flex flex-wrap items-center justify-between gap-2 mt-3 px-1">
                  {activeTab === 'crop' ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {!isSignatureMode && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                runAutoFaceCenter(
                                  imageRef.current,
                                  originalImageDimensions.width,
                                  originalImageDimensions.height,
                                  cropAspectRatio,
                                  false
                                )
                              }
                              disabled={isDetectingFace || !imageLoaded}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isDetectingFace ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ScanFace className="w-3.5 h-3.5" />
                              )}
                              <span>{isDetectingFace ? 'Detecting...' : 'Auto-Center Face'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowBiometricGuide(!showBiometricGuide)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                showBiometricGuide ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-gray-600 border-gray-200'
                              }`}
                            >
                              {showBiometricGuide ? '✓ Face Guide' : 'Face Guide'}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowGrid(!showGrid)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            showGrid ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-gray-600 border-gray-200'
                          }`}
                        >
                          Grid
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isFaceBlocked}
                        onClick={() => handleTabSwitch(isSignatureMode ? 'adjust' : 'bg')}
                        className="px-4 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isSignatureMode ? 'Apply & Next: Ink Clean' : 'Apply & Next: Background'}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="text-xs font-semibold text-gray-500 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{activePreset.note}</span>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        {!isSignatureMode && !useCutout && (
                          <button
                            type="button"
                            onClick={handleRemoveBackground}
                            disabled={isProcessing}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>1-Click White BG</span>
                          </button>
                        )}
                        {activeTab === 'bg' && (
                          <button
                            type="button"
                            onClick={() => handleTabSwitch('adjust')}
                            className="px-3.5 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Next: Light & Text</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {activeTab === 'adjust' && (
                          <button
                            type="button"
                            onClick={() => handleTabSwitch('export')}
                            className="px-3.5 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Next: Export</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* RIGHT: Clean Unified Control Panel */}
              <div className="lg:col-span-5 xl:col-span-4 bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-lg overflow-hidden flex flex-col">
                <div className="p-3 sm:p-5 space-y-4">
                  {/* TAB 1: CROP & SIZE */}
                  {activeTab === 'crop' && (
                    <div className="space-y-3.5 sm:space-y-4 animate-in fade-in duration-200">
                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-1.5 sm:mb-2">
                          Quick Country Presets
                        </label>
                        <div className="flex lg:grid lg:grid-cols-2 gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0">
                          {COUNTRY_PRESETS.slice(0, 6).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => applyPreset(p)}
                              className={`shrink-0 lg:shrink flex items-center gap-2 px-2.5 py-1.5 sm:p-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                                selectedPresetId === p.id
                                  ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold'
                                  : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold'
                              }`}
                            >
                              <span className="text-base">{p.flag}</span>
                              <div className="min-w-0">
                                <div className="whitespace-nowrap lg:truncate">{p.name}</div>
                                <div className="text-[10px] text-gray-400 font-mono whitespace-nowrap">{p.size}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                          Aspect Ratio Lock
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {['35:45', '1:1', '30:35', '50:70', '2:3', '4:3', '3:4', 'Free'].map((ratio) => {
                            const selected = cropAspectRatio === (ratio === 'Free' ? null : ratio);
                            return (
                              <button
                                key={ratio}
                                type="button"
                                onClick={() => applyAspectRatioToBox(ratio)}
                                className={`py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                  selected
                                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                              >
                                {ratio}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Width</label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={passportWidth}
                            onChange={(e) => setPassportWidth(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Height</label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={passportHeight}
                            onChange={(e) => setPassportHeight(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Unit</label>
                          <select
                            value={passportUnit}
                            onChange={(e) => setPassportUnit(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none cursor-pointer"
                          >
                            <option value="mm">mm</option>
                            <option value="in">in</option>
                            <option value="px">px</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => applyAspectRatioToBox(cropAspectRatio || 'Free', originalImageDimensions, true)}
                          className="flex-1 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Crop</span>
                        </button>
                        <button
                          type="button"
                          disabled={isFaceBlocked}
                          onClick={() => handleTabSwitch(isSignatureMode ? 'adjust' : 'bg')}
                          className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSignatureMode ? 'Next: Ink Clean' : 'Apply Crop'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: BACKGROUND */}
                  {activeTab === 'bg' && (
                    <div className="space-y-4 animate-in fade-in duration-200">
                      {/* 1-Click AI Removal Card */}
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50/70 border border-purple-200/70 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-purple-950 flex items-center gap-1.5">
                            <Wand2 className="w-4 h-4 text-purple-600" />
                            AI Background Removal
                          </span>
                          {bgRemovedResult && (
                            <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                              Ready
                            </span>
                          )}
                        </div>

                        {!bgRemovedResult ? (
                          <>
                            <p className="text-xs text-purple-900/75 font-medium">
                              Automatically cut out messy walls or rooms and replace with pure passport white.
                            </p>
                            <button
                              type="button"
                              onClick={handleRemoveBackground}
                              disabled={isProcessing}
                              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-md shadow-purple-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {isProcessing ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  <span>Removing ({Math.round(removalProgress)}%)...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-4 h-4" />
                                  <span>Remove Background (Auto White)</span>
                                </>
                              )}
                            </button>
                          </>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setUseCutout(!useCutout)}
                              className="py-2 px-3 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50 flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{useCutout ? 'Show Original' : 'Use Cutout'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsEraserMode(!isEraserMode)}
                              className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                isEraserMode
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-white border-purple-200 text-purple-800 hover:bg-purple-50'
                              }`}
                            >
                              <Eraser className="w-3.5 h-3.5" />
                              <span>{isEraserMode ? 'Done Erasing' : 'Touch-up'}</span>
                            </button>
                          </div>
                        )}

                        {isEraserMode && (
                          <div className="pt-2 border-t border-purple-200/60 space-y-2">
                            <div className="flex justify-between text-[11px] font-bold text-purple-900">
                              <span>Brush Size</span>
                              <span>{eraserSize}px</span>
                            </div>
                            <input
                              type="range"
                              min={6}
                              max={70}
                              value={eraserSize}
                              onChange={(e) => setEraserSize(Number(e.target.value))}
                              className="w-full accent-purple-600"
                            />
                            <button
                              type="button"
                              onClick={undoEraser}
                              disabled={eraserHistory.length <= 1}
                              className="w-full py-1.5 rounded-lg bg-white border border-purple-200 text-xs font-bold text-gray-700 disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                              <span>Undo Brush Stroke</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Solid Backdrop Color Swatches */}
                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
                          Backdrop Color
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {BACKDROP_SWATCHES.map((sw) => (
                            <button
                              key={sw.color}
                              type="button"
                              onClick={() => setBgColor(sw.color)}
                              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                bgColor === sw.color
                                  ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/40'
                                  : 'border-gray-200 hover:border-gray-300 bg-white'
                              }`}
                            >
                              <div className="w-full h-6 rounded-md border border-gray-200 mb-1" style={{ backgroundColor: sw.color }} />
                              <div className="text-[11px] font-bold text-gray-800 truncate">{sw.name}</div>
                              <div className="text-[9px] text-gray-400 truncate">{sw.hint}</div>
                            </button>
                          ))}
                        </div>

                        <div className="mt-2.5 flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200">
                          <Palette className="w-4 h-4 text-gray-500 ml-1" />
                          <span className="text-xs font-semibold text-gray-600">Custom:</span>
                          <input
                            type="color"
                            value={bgColor === 'transparent' ? '#ffffff' : bgColor}
                            onChange={(e) => setBgColor(e.target.value)}
                            className="w-7 h-7 rounded cursor-pointer border border-gray-300"
                            aria-label="Custom background color"
                          />
                          <button
                            type="button"
                            onClick={() => setBgColor('transparent')}
                            className={`ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              bgColor === 'transparent' ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-white text-gray-600 border-gray-200'
                            }`}
                          >
                            Transparent
                          </button>
                        </div>
                      </div>

                      {/* Navigation */}
                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => handleTabSwitch('crop')}
                          className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTabSwitch('adjust')}
                          className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer"
                        >
                          <span>Next: Light & Text</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ADJUST & NAME/DATE */}
                  {activeTab === 'adjust' && (
                    <div className="space-y-4 animate-in fade-in duration-200">
                      {/* 1-Click Auto Lighting / Clean Signature Ink */}
                      <button
                        type="button"
                        onClick={() => {
                          if (activePreset?.isSignature) {
                            if (saturation === -100 && contrast >= 25) {
                              setBrightness(0);
                              setContrast(0);
                              setSaturation(0);
                              setAutoEnhanced(false);
                            } else {
                              setBrightness(14);
                              setContrast(34);
                              setSaturation(-100);
                              setAutoEnhanced(true);
                            }
                          } else {
                            toggleAutoEnhance();
                          }
                        }}
                        className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          autoEnhanced
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 text-blue-800 hover:border-blue-300'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        <span>
                          {activePreset?.isSignature
                            ? saturation === -100 && contrast >= 25
                              ? '✓ Crisp Signature Ink Applied (Reset)'
                              : '1-Click Crisp Signature Ink (B&W)'
                            : autoEnhanced
                              ? '✓ Studio Light Applied (Reset)'
                              : '1-Click Auto Studio Light'}
                        </span>
                      </button>

                      {/* Sliders */}
                      <div className="space-y-3 bg-slate-50/70 p-3.5 rounded-2xl border border-gray-200/70">
                        <div>
                          <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                            <span className="flex items-center gap-1.5"><Sun className="w-3.5 h-3.5 text-amber-500" /> Brightness</span>
                            <span className="font-mono">{brightness > 0 ? `+${brightness}` : brightness}</span>
                          </div>
                          <input type="range" min={-50} max={50} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-blue-600" />
                        </div>

                        <div>
                          <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                            <span className="flex items-center gap-1.5"><Contrast className="w-3.5 h-3.5 text-indigo-500" /> Contrast</span>
                            <span className="font-mono">{contrast > 0 ? `+${contrast}` : contrast}</span>
                          </div>
                          <input type="range" min={-50} max={50} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-blue-600" />
                        </div>

                        {!isSignatureMode && (
                          <div>
                            <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                              <span className="flex items-center gap-1.5"><Droplet className="w-3.5 h-3.5 text-pink-500" /> Saturation</span>
                              <span className="font-mono">{saturation > 0 ? `+${saturation}` : saturation}</span>
                            </div>
                            <input type="range" min={-50} max={50} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-blue-600" />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <div className="flex justify-between text-[11px] font-bold text-gray-600 mb-1">
                              <span className="flex items-center gap-1"><ZoomIn className="w-3 h-3" /> Zoom</span>
                              <span>{zoom}%</span>
                            </div>
                            <input type="range" min={75} max={150} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-blue-600" />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] font-bold text-gray-600 mb-1">
                              <span className="flex items-center gap-1"><RotateCw className="w-3 h-3" /> Tilt</span>
                              <span>{rotation}°</span>
                            </div>
                            <input type="range" min={-25} max={25} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full accent-blue-600" />
                          </div>
                        </div>
                      </div>

                      {/* Exam Name & Date Banner (Only for portrait photos, hidden in signature mode) */}
                      {!isSignatureMode && (
                      <div className="bg-white p-3.5 rounded-2xl border border-gray-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-extrabold text-gray-800 flex items-center gap-1.5">
                            <Type className="w-3.5 h-3.5 text-blue-600" />
                            <span>Name & Date Banner (Exam)</span>
                          </label>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enableNameDate}
                            onClick={() => setEnableNameDate(!enableNameDate)}
                            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${enableNameDate ? 'bg-blue-600' : 'bg-gray-200'}`}
                          >
                            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${enableNameDate ? 'translate-x-5' : 'translate-x-0.5'}`} />
                          </button>
                        </div>

                        {enableNameDate && (
                          <div className="space-y-2.5 pt-2 border-t border-gray-100">
                            <input
                              type="text"
                              value={personName}
                              onChange={(e) => setPersonName(e.target.value)}
                              placeholder="FULL NAME (e.g. AMIT VERMA)"
                              className="w-full px-3 py-2 text-xs font-bold uppercase border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={photoDate}
                                onChange={(e) => setPhotoDate(e.target.value)}
                                placeholder="Date (DD-MM-YYYY)"
                                className="flex-1 px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
                                  setPhotoDate(today);
                                }}
                                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                              >
                                Today
                              </button>
                            </div>
                            <div>
                              <div className="flex justify-between text-[11px] font-bold text-gray-600 mb-1">
                                <span>Text Size</span>
                                <span className="font-mono">{fontSize}px</span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={24}
                                value={fontSize}
                                onChange={(e) => setFontSize(Number(e.target.value))}
                                className="w-full accent-blue-600"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      )}

                      {/* Navigation */}
                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => handleTabSwitch(isSignatureMode ? 'crop' : 'bg')}
                          className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTabSwitch('export')}
                          className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer"
                        >
                          <span>{isSignatureMode ? 'Next: Export <20 KB' : 'Next: Export & Print'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: EXPORT & PRINT */}
                  {activeTab === 'export' && (
                    <div className="space-y-3.5 animate-in fade-in duration-200">
                      {/* Passport Readiness Biometric Checklist */}
                      {!isSignatureMode && (() => {
                        const widthInInches =
                          passportUnit === 'in'
                            ? passportWidth
                            : passportUnit === 'px'
                            ? passportWidth / 300
                            : passportWidth / 25.4;
                        const estimatedDpi = widthInInches > 0 ? Math.round(cropSize.width / widthInInches) : 300;
                        const sharpOk = estimatedDpi >= 180;
                        const cleanBg = useCutout || ['#FFFFFF', '#FAFAFA', '#F3F4F6'].includes(bgColor);
                        const tiltOk = !faceMetrics || Math.abs(faceMetrics.headTiltDeg) <= 6;

                        return (
                          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                              <span className="flex items-center gap-1">
                                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Biometric Check</span>
                              </span>
                              <span className="text-[10px] font-bold text-slate-500">
                                {passportWidth}×{passportHeight} {passportUnit}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                              <div className={`px-2 py-1 rounded-lg border ${sharpOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                                {sharpOk ? `✓ ${estimatedDpi} DPI` : `⚠ Low Res (${estimatedDpi})`}
                              </div>
                              <div className={`px-2 py-1 rounded-lg border ${tiltOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                                {faceMetrics
                                  ? tiltOk
                                    ? '✓ Eyes Level'
                                    : `⚠ Tilt ${faceMetrics.headTiltDeg}°`
                                  : '✓ Framed'}
                              </div>
                              <div className={`px-2 py-1 rounded-lg border ${cleanBg ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
                                {cleanBg ? '✓ Clean BG' : 'Studio BG'}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Print Sheet Card (Hidden in Signature Mode) */}
                      {!isSignatureMode && (
                        <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-indigo-900 to-blue-900 text-white space-y-2.5 relative overflow-hidden">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-extrabold flex items-center gap-1.5">
                              <Printer className="w-4 h-4 text-indigo-300 shrink-0" />
                              <span>4×6&quot; &amp; A4 Print Sheet</span>
                            </span>
                            <span className="text-[10px] font-black bg-white/15 px-2 py-0.5 rounded-full shrink-0">Save 95%</span>
                          </div>
                          <p className="text-[11px] text-indigo-200 leading-snug">
                            Tile multiple copies with cut lines onto 4×6&quot; or A4 paper.
                          </p>
                          <button
                            type="button"
                            onClick={handleOpenPrintSheet}
                            disabled={isProcessing}
                            className="w-full py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-950 font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Generate Print Sheet</span>
                          </button>
                        </div>
                      )}

                      {/* File Size Target Selector */}
                      <div>
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-1.5">
                          JPG File Size Target (Online Portals)
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                          {KB_LIMIT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTargetMaxKb(opt.maxKb)}
                              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                targetMaxKb === opt.maxKb
                                  ? 'border-blue-600 bg-blue-50/80 text-blue-900 ring-1 ring-blue-500/30'
                                  : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                              }`}
                            >
                              <div className="text-xs font-extrabold">{opt.label}</div>
                              <div className="text-[10px] text-gray-500 font-medium">{opt.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Download Buttons */}
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleDownload('jpg')}
                          disabled={isProcessing}
                          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download JPG {targetMaxKb ? `(Under ${targetMaxKb} KB)` : '(High-Res)'}</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload('png')}
                            disabled={isProcessing}
                            className="py-2 px-3 rounded-xl border border-gray-200 hover:bg-gray-50 bg-white text-gray-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                            <span>PNG Format</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadPdf}
                            disabled={isProcessing}
                            className="py-2 px-3 rounded-xl border border-red-200 hover:bg-red-50 bg-white text-red-600 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <FileImage className="w-3.5 h-3.5" />
                            <span>PDF Format</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleTabSwitch('adjust')}
                          className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{isSignatureMode ? 'Back to Ink Clean' : 'Back to Light & Text'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {!isFaceBlocked && (
              <PostActionBar
                currentPath="/passport-photo-maker"
                getTransferImage={() => buildFinalAsset({ format: 'png', maxKb: null }).then((r) => r.dataUrl)}
              />
            )}
          </section>
        )}

        {/* Print Sheet Generator Modal */}
        {showPrintSheet && (
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-sm flex items-start sm:items-center justify-center z-50 p-2 pt-3 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setShowPrintSheet(false)}
          >
            <div
              className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col border border-gray-200"
              onClick={(e) => e.stopPropagation()}
            >
              <Suspense
                fallback={
                  <div className="p-12 text-center flex flex-col items-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
                    <span className="text-sm font-semibold text-gray-500">Loading Print Sheet Engine...</span>
                  </div>
                }
              >
                <PrintSheetGenerator
                  passportPhoto={printPreviewImage || activePreviewImage}
                  passportSize={{ width: passportWidth, height: passportHeight, unit: passportUnit }}
                  onBack={() => setShowPrintSheet(false)}
                />
              </Suspense>
            </div>
          </div>
        )}

        {/* Concise Global Specs & FAQ */}
        <section className="bg-white/80 border-t border-slate-200/80 py-14 px-4 md:px-8 mt-8">
          <div className="max-w-5xl mx-auto space-y-10">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Supported Official Passport & ID Dimensions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {COUNTRY_PRESETS.slice(0, 4).map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{p.flag}</span>
                      <span className="text-xs font-extrabold text-slate-900">{p.name}</span>
                    </div>
                    <div className="text-sm font-black text-blue-600">{p.size}</div>
                    <p className="text-[11px] text-slate-500 mt-1">{p.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                Quick Answers
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Are my photos uploaded to a server?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    No. Cropping, AI background removal, lighting adjustments, and print layout generation all run locally in your browser.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">How do I compress under 50 KB for exam forms?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Open the <strong>Export & Print</strong> tab (or pick the <strong>Exam (Name + Date)</strong> preset) and choose <strong>&lt; 50 KB</strong> before clicking Download JPG.
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Can I print multiple copies on 4×6" paper?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Yes! Click <strong>4×6 Print</strong> in the top toolbar anytime to generate a ready-to-print sheet with automatic cut guides.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <TipsModal isOpen={showTipsModal} onClose={() => setShowTipsModal(false)} />
        {showSignaturePad && (
          <Suspense fallback={null}>
            <SignaturePadModal
              isOpen={showSignaturePad}
              onClose={() => setShowSignaturePad(false)}
              onComplete={handleImageUpload}
            />
          </Suspense>
        )}
      </div>
    </>
  );
}
