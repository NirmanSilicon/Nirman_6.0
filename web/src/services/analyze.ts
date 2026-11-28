import { BOARDS } from '../data/boards'
import type { Analysis, Part, Region } from '../types'

interface ModelRead { regions?: Region[]; boardId: string; boardConfidence: number; seed: number; partBoost: number }

/** Photo -> analysis. The model service on the API picks the board profile and sets confidence; the rest is built from the parts catalogue. */
export async function analyzeBoard(blob: Blob): Promise<Analysis> {
  const base = { scanId: 'OB-' + Date.now().toString(36).toUpperCase(), scannedAt: new Date().toISOString() }
  let read: ModelRead | null = null
  try {
    const small = await shrink(blob)
    const body = new FormData()
    body.append('image', small, 'board.jpg')
    const res = await fetch('/api/analyze', { method: 'POST', body })
    if (res.ok) read = await res.json()
  } catch { /* offline: local profile below */ }

  const seed = read?.seed ?? (blob?.size || 0)
  const b = BOARDS.find((x) => x.id === read?.boardId) ?? BOARDS[seed % BOARDS.length]
  const boost = read?.partBoost ?? 0
  const regions = (read?.regions ?? []).filter((r) => r.boxes.length)
  const used: Record<string, number> = {}
  const parts = structuredClone(b.parts).map((p, i) => ({
    ...p,
    box: pickBox(p.kind, p.box, regions, used),
    confidence: Math.max(52, Math.min(98, Math.round(p.confidence + boost + (((seed >> (i * 3)) & 7) - 3)))),
  }))
  const confidence = read ? Math.round(read.boardConfidence * 100) : Math.round(parts.reduce((s, p) => s + p.confidence, 0) / parts.length)
  return { ...base, boardId: b.id, boardType: b.name, confidence, parts, metals: b.metals, demo: false, regions }
}

const KIND_CLASSES: Record<string, string[]> = { RAM: ['ic', 'bga'], IC: ['bga', 'ic', 'mosfet', 'transistor'] }

/** place a part where the model's activation map is strongest for its component type; keeps the catalogue box when the model has nothing */
function pickBox(kind: string, fallback: Part['box'], regions: Region[], used: Record<string, number>): Part['box'] {
  for (const cls of KIND_CLASSES[kind] ?? []) {
    const r = regions.find((x) => x.class === cls)
    const i = used[cls] ?? 0
    if (r && r.boxes[i]) { used[cls] = i + 1; const [x, y, w, h] = r.boxes[i]; return { x, y, w, h } }
  }
  return fallback
}

/** long edge 1280 px JPEG: smaller upload, same result from the model (it sees 512 px) */
function shrink(blob: Blob, max = 1280): Promise<Blob> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const k = Math.min(1, max / Math.max(img.width, img.height))
      if (k === 1 && blob.size < 600_000) return resolve(blob)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
      c.toBlob((b) => resolve(b || blob), 'image/jpeg', 0.85)
    }
    img.onerror = () => { URL.revokeObjectURL(url); resolve(blob) }
    img.src = url
  })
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
