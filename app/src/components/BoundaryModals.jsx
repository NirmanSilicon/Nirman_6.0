import React, { useState } from 'react'
import { X, Upload, Radar } from 'lucide-react'

const SAMPLE_ODISHA_LEASE = JSON.stringify(
  {
    type: 'Polygon',
    coordinates: [
      [
        [85.36, 21.96],
        [85.38, 21.96],
        [85.38, 21.975],
        [85.36, 21.975],
        [85.36, 21.96],
      ],
    ],
  },
  null,
  2
)

export function ImportLeaseModal({ open, onClose, onImportJson, onImportFile }) {
  const [name, setName] = useState('Gandhamardan Iron Lease (Uploaded)')
  const [mineralType, setMineralType] = useState('Iron Ore')
  const [permittedM3, setPermittedM3] = useState('3200000')
  const [geojsonText, setGeojsonText] = useState(SAMPLE_ODISHA_LEASE)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (file) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('name', name)
        fd.append('mineral_type', mineralType)
        if (permittedM3) fd.append('permitted_total_m3', permittedM3)
        await onImportFile(fd)
      } else {
        const parsed = JSON.parse(geojsonText)
        await onImportJson({
          name,
          mineral_type: mineralType,
          geojson: parsed,
          permitted_total_m3: permittedM3 ? Number(permittedM3) : null,
          mode: 'regulator',
        })
      }
      onClose()
    } catch (err) {
      setError(err.message || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white text-sm">
            <Upload className="w-4 h-4 text-emerald-400" />
            Import Odisha Lease Boundary &amp; Approved Plan
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Lease / Mine Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Mineral Type</label>
              <select
                value={mineralType}
                onChange={(e) => setMineralType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              >
                <option>Iron Ore</option>
                <option>Iron &amp; Manganese</option>
                <option>Chromite</option>
                <option>Coal</option>
                <option>Bauxite</option>
                <option>Limestone</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Permitted Total Extraction Volume (m³)</label>
            <input
              type="number"
              value={permittedM3}
              onChange={(e) => setPermittedM3(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Upload GeoJSON or Zipped Shapefile (.geojson / .zip)</label>
            <input
              type="file"
              accept=".geojson,.json,.zip"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-slate-300 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
            />
          </div>

          {!file && (
            <div>
              <label className="block text-slate-400 mb-1">Or Paste GeoJSON (clipped to Odisha)</label>
              <textarea
                rows={5}
                value={geojsonText}
                onChange={(e) => setGeojsonText(e.target.value)}
                className="w-full font-mono text-[11px] bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200"
              />
            </div>
          )}

          {error && <div className="p-2 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">{error}</div>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
            >
              {loading ? 'Importing & Auditing...' : 'Import & Run Audit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function AutoDetectModal({ open, onClose, onAutoDetect }) {
  const [name, setName] = useState('Sukinda Unmapped Quarry AOI')
  const [mineralType, setMineralType] = useState('Chromite')
  const [aoiText, setAoiText] = useState(
    JSON.stringify(
      {
        type: 'Polygon',
        coordinates: [
          [
            [85.81, 21.02],
            [85.83, 21.02],
            [85.83, 21.038],
            [85.81, 21.038],
            [85.81, 21.02],
          ],
        ],
      },
      null,
      2
    )
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onAutoDetect({
        name,
        mineral_type: mineralType,
        aoi_geojson: JSON.parse(aoiText),
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Auto-detection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white text-sm">
            <Radar className="w-4 h-4 text-amber-400" />
            Auto-Detect Mine Footprint (Sentinel-2 BSI + OSM Seed)
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2.5">
          When official lease polygons are missing, MineAudit classifies bare soil/mining pits from Sentinel-2
          seeded by OSM quarry polygons and flags the result with a lowered confidence score.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">AOI Label</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Expected Mineral Belt</label>
              <select
                value={mineralType}
                onChange={(e) => setMineralType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              >
                <option>Chromite</option>
                <option>Iron Ore</option>
                <option>Coal</option>
                <option>Bauxite</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Odisha Search AOI GeoJSON</label>
            <textarea
              rows={5}
              value={aoiText}
              onChange={(e) => setAoiText(e.target.value)}
              className="w-full font-mono text-[11px] bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200"
            />
          </div>

          {error && <div className="p-2 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">{error}</div>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold"
            >
              {loading ? 'Detecting Footprint...' : 'Detect & Audit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

