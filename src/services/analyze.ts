import { BOARDS } from '../data/boards'
import type { Analysis } from '../types'

/**
 * Sends the photo for analysis.
 *
 * - If VITE_API_URL is set the image is POSTed as multipart/form-data (field "image").
 *   The backend must return: { boardType, confidence, parts:[{id,kind,name,model,maker,qty,newUsd:[lo,hi],condition,confidence,notes,box}], metals:{massG,auMg,agMg,pdMg,cuG} }
 *   (strings may be plain text or {en,hi}). Prices are then calculated here from live rates.
 * - Otherwise one of the sample boards is returned so the whole flow can be shown without a model.
 */
export async function analyzeBoard(blob: Blob): Promise<Analysis> {
  const base = { scanId: 'OB-' + Date.now().toString(36).toUpperCase(), scannedAt: new Date().toISOString() }
  const url = import.meta.env.VITE_API_URL as string | undefined
  if (url) {
    const body = new FormData()
    body.append('image', blob, 'board.jpg')
    const res = await fetch(url, { method: 'POST', body })
    if (!res.ok) throw new Error('Analysis failed (' + res.status + ')')
    const j = await res.json()
    return { ...base, ...j, boardId: j.boardId || 'live', demo: false }
  }
  await new Promise((r) => setTimeout(r, 400))
  const b = BOARDS[(blob?.size || 0) % BOARDS.length]
  const parts = structuredClone(b.parts)
  const confidence = Math.round(parts.reduce((s, p) => s + p.confidence, 0) / parts.length)
  return { ...base, boardId: b.id, boardType: b.name, confidence, parts, metals: b.metals, demo: true }
}

/** small thumbnail so recent scans can show a picture without storing the full photo */
export function makeThumb(imageUrl: string, size = 120): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = size
      c.getContext('2d')?.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
      resolve(c.toDataURL('image/jpeg', 0.6))
    }
    img.onerror = () => resolve('')
    img.src = imageUrl
  })
}
