import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Layout from './layouts/Layout'
import LoadingSpinner from './components/LoadingSpinner'
import { trackPageView } from './utils/analytics'

const LazyToaster = lazy(() =>
  import('react-hot-toast').then((mod) => ({ default: mod.Toaster }))
)

// THE FIX: Eagerly import Home to completely eliminate the Footer Layout Shift (CLS)
// The landing page should paint synchronously in the first frame.
import Home from './pages/Home'

// Lazy load all secondary pages for maximum code splitting and bundle optimization
const Resources = lazy(() => import('./pages/Resources'))
const PassportPhotoMaker = lazy(() => import('./pages/PassportPhotoMaker'))
const BackgroundRemover = lazy(() => import('./pages/BackgroundRemover'))
const ImageResizer = lazy(() => import('./pages/ImageResizer'))
const ImageCompressor = lazy(() => import('./pages/ImageCompressor'))
const ImageConverter = lazy(() => import('./pages/ImageConverter'))
const IdPdfMaker = lazy(() => import('./pages/IdPdfMaker'))
const Contact = lazy(() => import('./pages/Contact'))
const Company = lazy(() => import('./pages/Company'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Terms = lazy(() => import('./pages/Terms'))
const BlogPost = lazy(() => import('./pages/BlogPost'))
const NotFound = lazy(() => import('./pages/NotFound'))

// New Trending Experimental AI Labs & Coming Soon Pages
const LabsHub = lazy(() => import('./pages/coming-soon/LabsHub'))
const AIHeadshots = lazy(() => import('./pages/coming-soon/AIHeadshots'))
const MagicEraser = lazy(() => import('./pages/coming-soon/MagicEraser'))
const AIUpscaler = lazy(() => import('./pages/coming-soon/AIUpscaler'))
const BackgroundGenerator = lazy(() => import('./pages/coming-soon/BackgroundGenerator'))

const ROUTE_LABELS = {
  '/': 'Loading Home...',
  '/passport-photo-maker': 'Loading Passport Studio...',
  '/background-remover': 'Loading Background Remover...',
  '/image-resizer': 'Loading Image Resizer...',
  '/image-compressor': 'Loading Image Compressor...',
  '/image-converter': 'Loading Image Converter...',
  '/id-pdf-maker': 'Loading ID & PDF Studio...',
  '/images-to-pdf': 'Loading Images to PDF...',
  '/labs': 'Loading AI Labs...',
  '/ai-headshots': 'Loading AI Headshots...',
  '/magic-eraser': 'Loading Magic Eraser...',
  '/ai-upscaler': 'Loading 8K Upscaler...',
  '/ai-background-generator': 'Loading 3D Studios...',
  '/about': 'Loading About Us...',
  '/blog': 'Loading Blog & Guides...',
  '/contact': 'Loading Contact...',
  '/report': 'Loading Report Issue...',
  '/help': 'Loading Help Center...',
  '/faqs': 'Loading FAQs...',
  '/privacy-policy': 'Loading Privacy Policy...',
  '/terms': 'Loading Terms of Service...',
  '/signature-resizer': 'Loading Signature Studio...',
  '/indian-passport-photo': 'Loading India Passport Studio...',
  '/pan-card-photo': 'Loading PAN Card Photo Tool...',
  '/us-passport-photo': 'Loading US 2×2 Passport Studio...',
  '/compress-image-to-20kb': 'Loading <20 KB Compressor...',
  '/compress-image-to-50kb': 'Loading <50 KB Compressor...',
  '/compress-image-to-100kb': 'Loading <100 KB Compressor...',
  '/png-to-jpg': 'Loading PNG to JPG Converter...',
  '/webp-to-jpg': 'Loading WEBP to JPG Converter...',
  '/jpg-to-webp': 'Loading JPG to WEBP Converter...',
  '/ssc-photo-resizer': 'Loading SSC Photo Resizer...',
  '/aadhaar-card-print': 'Loading Aadhaar Print Studio...',
  '/jpg-to-pdf': 'Loading JPG to PDF Converter...',
  '/resize-image-in-cm': 'Loading CM & MM Photo Resizer...',
  '/passport-photo-white-background': 'Loading White BG Passport Maker...',
}

const getRouteLabel = (pathname) => {
  if (ROUTE_LABELS[pathname]) return ROUTE_LABELS[pathname]
  if (pathname.startsWith('/blog/')) return 'Loading Article...'
  return 'Loading page...'
}

function App() {
  const location = useLocation()
  const prevPathRef = useRef(location.pathname)
  const [isTabLoading, setIsTabLoading] = useState(false)

  useEffect(() => {
    if (prevPathRef.current === location.pathname) return
    prevPathRef.current = location.pathname

    trackPageView(location.pathname + location.search)
    window.scrollTo({ top: 0, behavior: 'instant' })

    setIsTabLoading(true)
    const timer = setTimeout(() => setIsTabLoading(false), 320)
    return () => clearTimeout(timer)
  }, [location.pathname, location.search])

  const loadingLabel = getRouteLabel(location.pathname)

  return (
    <>
      <Suspense fallback={null}>
        <LazyToaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#2563EB',
                secondary: '#fff',
              },
            },
          }}
        />
      </Suspense>
      <Layout>
        {isTabLoading && <LoadingSpinner label={loadingLabel} />}
        <div className={isTabLoading ? 'hidden' : 'contents'}>
          <Suspense fallback={isTabLoading ? null : <LoadingSpinner label={loadingLabel} />}>
            <Routes>
            {/* Synchronously loaded to guarantee 0.00 CLS */}
            <Route path="/" element={<Home />} />
            
            <Route path="/passport-photo-maker" element={<PassportPhotoMaker />} />
            <Route path="/background-remover" element={<BackgroundRemover />} />
            <Route path="/image-resizer" element={<ImageResizer />} />
            <Route path="/image-compressor" element={<ImageCompressor />} />
            <Route path="/image-converter" element={<ImageConverter />} />
            <Route path="/id-pdf-maker" element={<IdPdfMaker initialTab="id" />} />
            <Route
              path="/images-to-pdf"
              element={
                <IdPdfMaker
                  initialTab="pdf"
                  pageHeading="Images to PDF Maker"
                  seoTitle="Free Images to PDF Converter Online (A4 & Compressed) | Uploadio"
                  seoDescription="Combine mark sheets, bills, or multiple JPG/PNG photos into one clean A4 PDF privately in your browser."
                  seoUrl="/images-to-pdf"
                />
              }
            />

            {/* Dedicated High-Intent SEO Landing Routes */}
            <Route
              path="/signature-resizer"
              element={
                <PassportPhotoMaker
                  defaultPresetId="signature"
                  pageHeading="Exam & PAN Signature Resizer"
                  seoTitle="Free Signature Resizer (10 KB – 20 KB) for SSC, UPSC & PAN | Uploadio"
                  seoDescription="Resize and clean handwritten signatures under 20 KB on pure white paper for SSC, UPSC, NEET, and PAN card forms — 100% free in browser."
                  seoUrl="/signature-resizer"
                />
              }
            />
            <Route
              path="/indian-passport-photo"
              element={
                <PassportPhotoMaker
                  defaultPresetId="in-passport"
                  pageHeading="Indian Passport & Visa Photo Maker"
                  seoTitle="Free Indian Passport Photo Maker (35×45 mm) & 4×6 Print Sheet | Uploadio"
                  seoDescription="Make compliant 35×45 mm Indian passport and visa photos with instant pure white background and 4×6 print sheets directly in your browser."
                  seoUrl="/indian-passport-photo"
                />
              }
            />
            <Route
              path="/pan-card-photo"
              element={
                <PassportPhotoMaker
                  defaultPresetId="pan-card"
                  pageHeading="PAN Card Photo Resizer (NSDL / UTIITSL)"
                  seoTitle="PAN Card Photo Maker & Resizer (30×35 mm, <50 KB) | Uploadio"
                  seoDescription="Create compliant PAN card photos with white background, exact 30×35 mm size, and <50 KB export in seconds."
                  seoUrl="/pan-card-photo"
                />
              }
            />
            <Route
              path="/us-passport-photo"
              element={
                <PassportPhotoMaker
                  defaultPresetId="us-visa"
                  pageHeading="US 2×2 Passport & Visa Photo Studio"
                  seoTitle="Free US 2×2 Passport & Visa Photo Maker (White BG) | Uploadio"
                  seoDescription="Crop selfies to official US 2×2 inch (51×51 mm) passport and visa rules with automatic pure white background and 4×6 print sheets."
                  seoUrl="/us-passport-photo"
                />
              }
            />
            <Route
              path="/compress-image-to-20kb"
              element={
                <ImageCompressor
                  defaultTargetKb={20}
                  pageHeading="Compress Image Under 20 KB"
                  seoTitle="Compress Image Under 20 KB Online Free (SSC / Signature) | Uploadio"
                  seoDescription="Shrink JPG and WEBP photos under 20 KB automatically without heavy blur for exam portals and signature uploads."
                  seoUrl="/compress-image-to-20kb"
                />
              }
            />
            <Route
              path="/compress-image-to-50kb"
              element={
                <ImageCompressor
                  defaultTargetKb={50}
                  pageHeading="Compress Image Under 50 KB"
                  seoTitle="Compress Image Under 50 KB Online Free (PAN / Forms) | Uploadio"
                  seoDescription="Compress photos under 50 KB automatically in your browser — single or batch mode, zero server uploads, zero watermarks."
                  seoUrl="/compress-image-to-50kb"
                />
              }
            />
            <Route
              path="/compress-image-to-100kb"
              element={
                <ImageCompressor
                  defaultTargetKb={100}
                  pageHeading="Compress Image Under 100 KB"
                  seoTitle="Compress Image Under 100 KB Online Free | Uploadio"
                  seoDescription="Reduce photo size below 100 KB cleanly for job applications, admission portals, and web uploads directly in your browser."
                  seoUrl="/compress-image-to-100kb"
                />
              }
            />
            <Route
              path="/png-to-jpg"
              element={
                <ImageConverter
                  defaultTargetFormat="jpg"
                  pageHeading="PNG to JPG Converter"
                  seoTitle="Free PNG to JPG Converter (Batch + Transparent Fill) | Uploadio"
                  seoDescription="Convert transparent or large PNG images into crisp JPGs online. Convert up to 20 files at once privately in your browser."
                  seoUrl="/png-to-jpg"
                />
              }
            />
            <Route
              path="/webp-to-jpg"
              element={
                <ImageConverter
                  defaultTargetFormat="jpg"
                  pageHeading="WEBP to JPG Converter"
                  seoTitle="Free WEBP to JPG Converter Online (Batch Support) | Uploadio"
                  seoDescription="Switch WEBP images to universally compatible JPG in seconds with batch support and zero server uploads."
                  seoUrl="/webp-to-jpg"
                />
              }
            />
            <Route
              path="/jpg-to-webp"
              element={
                <ImageConverter
                  defaultTargetFormat="webp"
                  pageHeading="JPG to WEBP Converter"
                  seoTitle="Free JPG to WEBP Converter Online (Faster Web Images) | Uploadio"
                  seoDescription="Convert JPG images to lightweight modern WEBP format in your browser for faster websites and smaller storage."
                  seoUrl="/jpg-to-webp"
                />
              }
            />
            <Route
              path="/ssc-photo-resizer"
              element={
                <PassportPhotoMaker
                  defaultPresetId="ssc-exam"
                  pageHeading="SSC, UPSC & NEET Photo Maker (Name + Date, <50 KB)"
                  seoTitle="SSC Photo Maker with Name & Date (<50 KB) — Free Online | Uploadio"
                  seoDescription="Make SSC, UPSC, and NEET exam photos (35×45 mm) with automatic Name & Date strip, white background, and <50 KB JPG export in browser."
                  seoUrl="/ssc-photo-resizer"
                />
              }
            />
            <Route
              path="/aadhaar-card-print"
              element={
                <IdPdfMaker
                  initialTab="id"
                  pageHeading="Aadhaar & PAN Card Front-Back A4 Print Maker"
                  seoTitle="Combine Aadhaar Card Front & Back on 1 A4 Page PDF Free | Uploadio"
                  seoDescription="Merge Aadhaar, PAN, or Voter ID front and back sides cleanly onto one printable A4 PDF or JPG at crisp CR80 scale — 100% offline."
                  seoUrl="/aadhaar-card-print"
                />
              }
            />
            <Route
              path="/jpg-to-pdf"
              element={
                <IdPdfMaker
                  initialTab="pdf"
                  pageHeading="JPG & PNG to PDF Converter (<200 KB Friendly)"
                  seoTitle="Free JPG to PDF Converter Online (Merge & Compress) | Uploadio"
                  seoDescription="Combine JPG and PNG images, mark sheets, and documents into one compressed A4 PDF privately in your browser."
                  seoUrl="/jpg-to-pdf"
                />
              }
            />
            <Route
              path="/resize-image-in-cm"
              element={
                <ImageResizer
                  defaultUnit="cm"
                  pageHeading="Resize Image in CM & MM (300 DPI)"
                  seoTitle="Resize Image in CM & MM Online Free (300 DPI + KB Lock) | Uploadio"
                  seoDescription="Resize any photo to exact centimeters (cm) or millimeters (mm) at 300 DPI and lock max KB size (<20 KB / <50 KB) for online forms."
                  seoUrl="/resize-image-in-cm"
                />
              }
            />
            <Route
              path="/passport-photo-white-background"
              element={
                <PassportPhotoMaker
                  defaultPresetId="in-passport"
                  pageHeading="Passport Photo White Background Maker"
                  seoTitle="Free Passport Photo White Background Maker Online | Uploadio"
                  seoDescription="Turn any selfie or room photo into a pure white background passport photo in 1 click using browser AI — free with zero watermarks."
                  seoUrl="/passport-photo-white-background"
                />
              }
            />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />

            <Route path="/about" element={<Company />} />
            <Route path="/blog" element={<Company isBlog={true} />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            
            {/* Experimental AI Labs & Upcoming Webpages */}
            <Route path="/labs" element={<LabsHub />} />
            <Route path="/coming-soon" element={<Navigate to="/labs" replace />} />
            <Route path="/ai-headshots" element={<AIHeadshots />} />
            <Route path="/magic-eraser" element={<MagicEraser />} />
            <Route path="/ai-upscaler" element={<AIUpscaler />} />
            <Route path="/ai-background-generator" element={<BackgroundGenerator />} />

            <Route path="/report" element={<Contact isReportIssue={true} />} />
            <Route path="/help" element={<Resources />} />
            <Route path="/faqs" element={<Resources />} />
            <Route path="/api-docs" element={<Resources isApi={true} />} />

            {/* 404 Page (No soft-404 redirect) */}
            <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </div>
      </Layout>
    </>
  )
}

export default App