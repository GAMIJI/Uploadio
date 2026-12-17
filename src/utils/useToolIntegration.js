import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

/**
 * Warns the user before refreshing/closing the browser tab while an image is actively being edited.
 */
export const useUnsavedGuard = (isDirty) => {
  useEffect(() => {
    if (!isDirty) return
    const handleBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])
}

/**
 * Accepts an image passed via React Router location.state from another Uploadio tool
 * and initializes the target tool without requiring manual re-upload.
 */
export const useTransferredImage = (onReceive) => {
  const location = useLocation()
  const navigate = useNavigate()
  const handledRef = useRef(false)

  useEffect(() => {
    const incoming = location.state?.transferredImage
    const incomingName = location.state?.fileName || `uploadio-transfer-${Date.now()}.png`
    if (!incoming || handledRef.current) return
    handledRef.current = true

    // Clear router state immediately so reloads do not re-trigger import
    navigate(location.pathname, { replace: true, state: null })

    let cancelled = false
    fetch(incoming)
      .then((res) => res.blob())
      .then((blob) => {
        if (cancelled) return
        const ext = blob.type.includes('jpeg') ? 'jpg' : blob.type.includes('webp') ? 'webp' : 'png'
        const safeName = incomingName.includes('.') ? incomingName : `${incomingName}.${ext}`
        const file = new File([blob], safeName, { type: blob.type || 'image/png' })
        const preview = URL.createObjectURL(file)
        onReceive({ file, preview })
        toast.success('Photo loaded from previous tool!', { icon: '⚡' })
      })
      .catch(() => {
        if (!cancelled) {
          toast.error('Could not transfer photo automatically — please upload manually.')
        }
      })

    return () => {
      cancelled = true
    }
  }, [location.state, location.pathname, navigate, onReceive])
}

/**
 * Unified comfort hook for Uploadio tools: guards unsaved work & handles cross-tool photo handoff.
 */
export const useToolIntegration = (isDirty, onReceive) => {
  useUnsavedGuard(isDirty)
  useTransferredImage(onReceive)
}
