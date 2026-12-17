import { useEffect, useState, useCallback } from 'react'
import { trackEvent } from './analytics'

let deferredPrompt = null
const listeners = new Set()

const notifyListeners = () => {
  listeners.forEach((cb) => cb(Boolean(deferredPrompt)))
}

export const registerPWA = () => {
  if (typeof window === 'undefined') return

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    notifyListeners()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notifyListeners()
    trackEvent('pwa_installed', { platform: navigator.platform || 'web' })
  })

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener(
      'load',
      () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {})
      },
      { once: true }
    )
  }
}

export const usePwaInstall = () => {
  const [canInstall, setCanInstall] = useState(() => Boolean(deferredPrompt))
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true
    )
  })

  useEffect(() => {
    const handler = (available) => {
      setCanInstall(available)
      if (!available && window.matchMedia?.('(display-mode: standalone)')?.matches) {
        setIsInstalled(true)
      }
    }
    listeners.add(handler)
    return () => listeners.delete(handler)
  }, [])

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      deferredPrompt = null
      notifyListeners()
      setIsInstalled(true)
      return true
    }
    return false
  }, [])

  return { canInstall, isInstalled, promptInstall }
}
