import React, { lazy, Suspense, useEffect, useRef } from 'react'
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
const PhotoEditor = lazy(() => import('./pages/PhotoEditor'))
const Contact = lazy(() => import('./pages/Contact'))
const Company = lazy(() => import('./pages/Company'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Terms = lazy(() => import('./pages/Terms'))
const BlogPost = lazy(() => import('./pages/BlogPost'))

// New Trending Experimental AI Labs & Coming Soon Pages
const LabsHub = lazy(() => import('./pages/coming-soon/LabsHub'))
const AIHeadshots = lazy(() => import('./pages/coming-soon/AIHeadshots'))
const MagicEraser = lazy(() => import('./pages/coming-soon/MagicEraser'))
const AIUpscaler = lazy(() => import('./pages/coming-soon/AIUpscaler'))
const BackgroundGenerator = lazy(() => import('./pages/coming-soon/BackgroundGenerator'))

function RouteTracker() {
  const location = useLocation()
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    trackPageView(location.pathname + location.search)
  }, [location.pathname, location.search])

  return null
}

function App() {
  return (
    <>
      <RouteTracker />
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
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* Synchronously loaded to guarantee 0.00 CLS */}
            <Route path="/" element={<Home />} />
            
            <Route path="/passport-photo-maker" element={<PassportPhotoMaker />} />
            <Route path="/background-remover" element={<BackgroundRemover />} />
            <Route path="/image-resizer" element={<ImageResizer />} />
            <Route path="/image-compressor" element={<ImageCompressor />} />
            <Route path="/image-converter" element={<ImageConverter />} />
            <Route path="/photo-editor" element={<PhotoEditor />} />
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

            {/* 404 Catch-All: Redirect unknown routes safely to Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </>
  )
}

export default App