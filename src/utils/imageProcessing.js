export const FORMAT_META = {
  jpg: { id: 'jpg', label: 'JPG', mime: 'image/jpeg', badge: 'Smallest photo' },
  png: { id: 'png', label: 'PNG', mime: 'image/png', badge: 'Lossless + Alpha' },
  webp: { id: 'webp', label: 'WEBP', mime: 'image/webp', badge: 'Modern Web' },
}

export const formatFileBytes = (bytes) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

export const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image decode failed'))
    img.src = src
  })

const canvasToBlobAsync = (canvas, mime, quality) =>
  new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), mime, quality))

export const compressImageElement = async (
  sourceImg,
  { compressMode = 'quality', qual = 75, maxKb = 100, mime = 'image/jpeg' }
) => {
  const origW = sourceImg.naturalWidth || sourceImg.width
  const origH = sourceImg.naturalHeight || sourceImg.height
  const effectiveMime = compressMode === 'targetKb' && mime === 'image/png' ? 'image/jpeg' : mime

  const drawToCanvas = (w, h) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    if (effectiveMime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.drawImage(sourceImg, 0, 0, w, h)
    return canvas
  }

  let finalBlob = null
  let finalW = origW
  let finalH = origH

  if (compressMode === 'quality') {
    const canvas = drawToCanvas(origW, origH)
    finalBlob = await canvasToBlobAsync(
      canvas,
      effectiveMime,
      effectiveMime === 'image/png' ? undefined : qual / 100
    )
  } else {
    const maxBytes = maxKb * 1024
    let scale = 1

    for (let pass = 0; pass < 4; pass++) {
      finalW = Math.max(120, Math.round(origW * scale))
      finalH = Math.max(120, Math.round(origH * scale))
      const canvas = drawToCanvas(finalW, finalH)

      let low = 0.15
      let high = 0.94
      let bestBlob = await canvasToBlobAsync(canvas, effectiveMime, low)

      for (let i = 0; i < 6; i++) {
        const mid = (low + high) / 2
        const candidate = await canvasToBlobAsync(canvas, effectiveMime, mid)
        if (candidate && candidate.size <= maxBytes) {
          bestBlob = candidate
          low = mid
        } else {
          high = mid
        }
      }

      finalBlob = bestBlob
      if (bestBlob && bestBlob.size <= maxBytes) break
      scale *= 0.65
    }
  }

  if (!finalBlob) throw new Error('Compression failed')
  return {
    blob: finalBlob,
    url: URL.createObjectURL(finalBlob),
    bytes: finalBlob.size,
    width: finalW,
    height: finalH,
    effectiveMime,
  }
}

export const convertImageElement = async (
  sourceImg,
  { formatId = 'png', quality = 92, fillHex = '#FFFFFF' }
) => {
  const fmt = FORMAT_META[formatId] || FORMAT_META.png
  const w = sourceImg.naturalWidth || sourceImg.width
  const h = sourceImg.naturalHeight || sourceImg.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  if (fmt.id === 'jpg') {
    ctx.fillStyle = fillHex || '#FFFFFF'
    ctx.fillRect(0, 0, w, h)
  } else {
    ctx.clearRect(0, 0, w, h)
  }

  ctx.drawImage(sourceImg, 0, 0)
  const blob = await canvasToBlobAsync(canvas, fmt.mime, fmt.id === 'png' ? undefined : quality / 100)
  if (!blob) throw new Error('Conversion failed')

  return {
    blob,
    url: URL.createObjectURL(blob),
    bytes: blob.size,
    formatId: fmt.id,
  }
}

export const downloadBlobUrl = (url, filename) => {
  const link = document.createElement('a')
  link.download = filename
  link.href = url
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
