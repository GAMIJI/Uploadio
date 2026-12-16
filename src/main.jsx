import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import './index.css'

// Defer third-party analytics until first user interaction (or long post-load idle)
// so cold initial page load, LCP, TBT, and unused-JS budgets stay clean.
let analyticsStarted = false
const startAnalytics = () => {
  if (analyticsStarted) return
  analyticsStarted = true

  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'

  if (!isLocal) {
    import('@vercel/analytics')
      .then(({ inject }) => inject())
      .catch(() => {})
  }

  import('react-ga4')
    .then(({ default: ReactGA }) => {
      ReactGA.initialize('G-LXMJ8EGPZ4')
      ReactGA.send('pageview')
    })
    .catch(() => {})
}

if (typeof window !== 'undefined') {
  const triggerEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart']
  const onFirstInteraction = () => {
    triggerEvents.forEach((evt) => window.removeEventListener(evt, onFirstInteraction))
    startAnalytics()
  }
  triggerEvents.forEach((evt) =>
    window.addEventListener(evt, onFirstInteraction, { once: true, passive: true })
  )
  window.addEventListener(
    'load',
    () => {
      setTimeout(startAnalytics, 9000)
    },
    { once: true }
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <App />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
)
