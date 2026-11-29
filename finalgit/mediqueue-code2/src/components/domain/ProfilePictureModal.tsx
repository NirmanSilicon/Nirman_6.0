import { ImagePlus, Minus, Plus, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

interface Props {
  open: boolean
  onClose: () => void
  currentPicture: string | null
  displayName: string
  onSaved: () => Promise<void> | void
}

const MAX_BYTES = 2 * 1024 * 1024

export function ProfilePictureModal({ open, onClose, currentPicture, displayName, onSaved }: Props) {
  const [preview, setPreview] = useState<string | null>(currentPicture)
  const [zoom, setZoom] = useState(1)
  const [hasNew, setHasNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removed, setRemoved] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setRemoved(false)
      setNotice(null)
      setConfirmRemove(false)
    }
  }, [open])

  useEffect(() => {
    if (open) {
      setPreview(currentPicture)
      setZoom(1)
      setHasNew(false)
      setError(null)
    }
  }, [open, currentPicture])

  if (!open) return null

  function handleFile(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WEBP image.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 2 MB or smaller.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setPreview(String(reader.result))
      setZoom(1)
      setHasNew(true)
      setError(null)
      setRemoved(false)
      setNotice(null)
      setConfirmRemove(false)
    }
    reader.onerror = () => setError('Could not read that image.')
    reader.readAsDataURL(file)
  }

  async function save() {
    if (!preview || !hasNew) {
      onClose()
      return
    }
    setSaving(true)
    setError(null)
    try {
      const img = new Image()
      img.src = preview
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Could not load the selected image.'))
      })

      const size = 256
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Could not prepare the image.')
      const scale = zoom * Math.max(size / img.width, size / img.height)
      const w = img.width * scale
      const h = img.height * scale
      const x = (size - w) / 2
      const y = (size - h) / 2
      ctx.drawImage(img, x, y, w, h)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9)

      await api.updateProfilePicture(dataUrl)
      await onSaved()
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the picture.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      await api.updateProfilePicture(null)
      await onSaved()
      setPreview(null)
      setHasNew(false)
      setRemoved(true)
      setConfirmRemove(false)
      setNotice('Profile picture removed. Your default avatar has been restored.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove the picture.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-brand-dark/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Change profile picture"
    >
      <div className="animate-scale-in w-full max-w-md overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_40px_100px_-30px_rgba(16,42,67,0.55)]">
        <div className="flex items-start justify-between gap-4 border-b border-line/75 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-soft/70 text-brand">
              <ImagePlus className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-[12.5px] font-extrabold text-brand-dark">Profile picture</h2>
              <p className="mt-0.5 text-[9px] text-ink-soft">A clear, recent photo works best.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="grid h-7 w-7 place-items-center rounded-md text-ink-soft transition hover:bg-mist hover:text-ink"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>

        <div className="px-5 py-5">
          <div className="relative mx-auto grid h-36 w-36 place-items-center overflow-hidden rounded-full border-[3px] border-white bg-brand-gradient text-2xl font-extrabold text-white shadow-[0_0_0_1px_rgba(16,42,67,0.1),0_18px_36px_-20px_rgba(16,42,67,0.45)]">
            <span aria-hidden className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/25" />
            {preview ? (
              <img
                src={preview}
                alt="Profile preview"
                className="h-full w-full object-cover transition-transform duration-150 ease-out"
                style={{ transform: `scale(${zoom})` }}
              />
            ) : (
              initials(displayName)
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) handleFile(file)
              event.target.value = ''
            }}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              disabled={saving}
            >
              <Upload className="h-3 w-3" aria-hidden />
              {preview ? 'Choose another' : 'Choose image'}
            </Button>
            {currentPicture && !removed ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmRemove(true)}
                disabled={saving || confirmRemove}
              >
                <Trash2 className="h-3 w-3" aria-hidden />
                Remove
              </Button>
            ) : null}
          </div>

          {hasNew ? (
            <div className="mt-4 rounded-lg border border-line/75 bg-paper px-3.5 py-3">
              <div className="flex items-center justify-between text-[9px] font-extrabold uppercase tracking-[0.09em] text-ink-soft">
                <span>Adjust zoom</span>
                <span className="tabular-nums text-brand">{zoom.toFixed(1)}×</span>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setZoom((value) => Math.max(1, value - 0.1))}
                  className="grid h-7 w-7 place-items-center rounded-md border border-line bg-white text-ink-soft transition hover:border-brand/30 hover:text-brand"
                  aria-label="Zoom out"
                >
                  <Minus className="h-3 w-3" aria-hidden />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="h-1.5 flex-1 accent-brand"
                />
                <button
                  type="button"
                  onClick={() => setZoom((value) => Math.min(3, value + 0.1))}
                  className="grid h-7 w-7 place-items-center rounded-md border border-line bg-white text-ink-soft transition hover:border-brand/30 hover:text-brand"
                  aria-label="Zoom in"
                >
                  <Plus className="h-3 w-3" aria-hidden />
                </button>
              </div>
            </div>
          ) : null}

          <p className="mt-3 text-center text-[9px] leading-relaxed text-ink-soft/75">
            JPG, PNG or WEBP · up to 2 MB · saved to your MediQueue account
          </p>

          {confirmRemove ? (
            <div className="animate-rise mt-3 rounded-lg border border-rose-200/80 bg-rose-50/70 p-3">
              <p className="text-[10.5px] font-extrabold text-rose-700">Remove your profile picture?</p>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-rose-600/85">
                Your initials will be shown instead. You can upload a new photo at any time.
              </p>
              <div className="mt-2.5 flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmRemove(false)}
                  disabled={saving}
                >
                  Keep photo
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => void remove()}
                  disabled={saving}
                >
                  {saving ? 'Removing…' : 'Remove photo'}
                </Button>
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="mt-3 rounded-lg border border-rose-200/70 bg-rose-50 px-3 py-2.5 text-[10px] font-semibold leading-relaxed text-rose-700">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p className="mt-3 rounded-lg border border-emerald-200/70 bg-emerald-50 px-3 py-2.5 text-[10px] font-semibold leading-relaxed text-emerald-700">
              {notice}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line/75 bg-paper px-5 py-3.5">
          {removed ? (
            <Button size="sm" onClick={onClose}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void save()}
                disabled={saving || !hasNew}
                className={cn(saving || !hasNew ? 'cursor-not-allowed' : undefined)}
              >
                {saving ? 'Saving…' : 'Save photo'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
