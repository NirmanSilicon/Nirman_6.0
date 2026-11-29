import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useApp } from '../state'
import { STATES } from '../data/places'
import { gmapsFind, placeName, searchPlace, type SearchHit } from '../services/places'
import { useReveal, haptic } from '../lib/motion'
import MapView from './MapView'
import { StoreRow, StoreSkeleton, useAddresses, useNearby } from './Stores'
import { ChevronDown, External, Locate, Refresh, Search } from './Icons'
import type { PlaceType } from '../types'

type Filter = 'all' | PlaceType
const RADII = [3000, 7000, 15000, 25000]

export default function MapPage() {
  const { t, loc, setLoc, toast } = useApp()
  const [radius, setRadius] = useState(7000)
  const [filter, setFilter] = useState<Filter>('all')
  const [sel, setSel] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)
  const near = useNearby(loc, radius)
  const list = useMemo(() => near.items.filter((p) => filter === 'all' || p.type === filter), [near.items, filter])
  const addrOf = useAddresses(list, 10)
  const root = useReveal<HTMLElement>([])

  const state = STATES[loc.state] ? loc.state : ''
  const cities = STATES[state] || []
  const pickState = (s: string) => { const c = STATES[s][0]; setLoc({ label: `${c[0]}, ${s}`, state: s, city: c[0], lat: c[1], lng: c[2] }); setSel(null) }
  const pickCity = (name: string) => { const c = cities.find((x) => x[0] === name); if (!c) return; setLoc({ label: `${c[0]}, ${state}`, state, city: c[0], lat: c[1], lng: c[2] }); setSel(null) }

  const doSearch = async (e: FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    setSearching(true)
    try { setResults(await searchPlace(q)) } catch { toast(t('map.searchFail')) }
    setSearching(false)
  }
  const choose = (r: SearchHit) => { setLoc({ label: r.label, state: r.state, city: r.city, lat: r.lat, lng: r.lng }); setResults([]); setQ(''); setSel(null) }

  const useMine = () => {
    if (!navigator.geolocation) return toast(t('map.noGeo'))
    setLocating(true)
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: lat, longitude: lng } = pos.coords
      const n = await placeName(lat, lng)
      setLoc({ label: n.label, state: n.state, city: n.city, lat, lng }); setSel(null); setLocating(false)
    }, () => { toast(t('map.geoDenied')); setLocating(false) }, { enableHighAccuracy: false, timeout: 10000 })
  }

  const select = (id: string) => {
    setSel(id); haptic(6)
    if (window.innerWidth < 960) mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const counts: Record<Filter, number> = {
    all: near.items.length,
    recycler: near.items.filter((p) => p.type === 'recycler').length,
    reseller: near.items.filter((p) => p.type === 'reseller').length,
    repair: near.items.filter((p) => p.type === 'repair').length,
  }
  const filters: Filter[] = ['all', 'recycler', 'reseller', 'repair']

  return (
    <main className="page mappage" ref={root}>
      <header className="page-head" data-reveal>
        <span className="eyebrow">{t('nav.map')}</span>
        <h1>{t('map.title')}</h1>
        <p className="muted">{t('map.sub')}</p>
      </header>

      <div className="map-layout">
      <div className="map-ctrl">
      <form className="searchbar" onSubmit={doSearch} data-reveal>
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('map.searchPh')} aria-label={t('map.search')} enterKeyHint="search" />
        <button className={'btn btn-primary btn-sm' + (searching ? ' loading' : '')} disabled={searching}><span>{t('map.go')}</span></button>
        {results.length > 0 && (
          <ul className="search-results">{results.map((r, i) => <li key={r.lat + ',' + r.lng} style={{ ['--i' as string]: i }}><button type="button" onClick={() => choose(r)}>{r.label}</button></li>)}</ul>
        )}
      </form>

      <div className="map-controls" data-reveal>
        <label className="select">
          <small>{t('map.state')}</small>
          <select value={state} onChange={(e) => pickState(e.target.value)}>
            {!state && <option value="">{t('map.custom')}</option>}
            {Object.keys(STATES).map((s) => <option key={s}>{s}</option>)}
          </select>
          <ChevronDown size={16} />
        </label>
        <label className="select">
          <small>{t('map.city')}</small>
          <select value={cities.some((c) => c[0] === loc.city) ? loc.city : ''} onChange={(e) => pickCity(e.target.value)} disabled={!state}>
            {!cities.some((c) => c[0] === loc.city) && <option value="">{loc.city || '—'}</option>}
            {cities.map((c) => <option key={c[0]}>{c[0]}</option>)}
          </select>
          <ChevronDown size={16} />
        </label>
      </div>

      <div className="map-row2" data-reveal>
        <div className="radius" role="radiogroup" aria-label={t('map.radius')} style={{ ['--i' as string]: RADII.indexOf(radius) }}>
          <i className="radius-pill" />
          {RADII.map((r) => <button key={r} role="radio" aria-checked={radius === r} className={radius === r ? 'on' : ''} onClick={() => setRadius(r)}>{r / 1000} km</button>)}
        </div>
        <button className={'btn btn-soft locate' + (locating ? ' loading' : '')} onClick={useMine} aria-label={t('map.useMine')}><span><Locate size={18} /> {t('map.useMine')}</span></button>
      </div>

      </div>

      <div className="card map-card" ref={mapRef} data-reveal>
        <MapView center={loc} label={loc.label} items={list} selectedId={sel} onSelect={setSel} />
        <div className="map-legend">
          <span><i className="pin-dot recycler" />{t('type.recycler')}</span>
          <span><i className="pin-dot reseller" />{t('type.reseller')}</span>
          <span><i className="pin-dot repair" />{t('type.repair')}</span>
        </div>
      </div>

      <div className="map-list">
      <div className="filters" role="tablist">
        {filters.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={'filter' + (filter === f ? ' on' : '')} onClick={() => { setFilter(f); haptic(5) }}>
            {t('filter.' + f)} <span>{counts[f]}</span>
          </button>
        ))}
      </div>

      <section className="card list-card">
        {near.loading && <StoreSkeleton n={4} />}
        {near.error && <div className="pad"><p>{t('stores.error')}</p><button className="btn btn-ghost btn-sm" onClick={near.retry}><Refresh size={16} /> {t('retry')}</button></div>}
        {!near.loading && !near.error && list.length === 0 && <p className="muted pad">{t('stores.none')}</p>}
        {!near.loading && <ul className="stores stagger" key={filter + loc.lat + radius}>{list.map((p, i) => <StoreRow key={p.id} p={p} i={Math.min(i, 8)} address={addrOf(p)} active={sel === p.id} onClick={() => select(p.id)} />)}</ul>}
      </section>

      <div className="list-foot">
        <a className="btn btn-ghost btn-block" target="_blank" rel="noreferrer" href={gmapsFind(loc.city)}><External size={16} /> {t('map.findGoogle')}</a>
        <small className="muted">{t('stores.verify')}</small>
      </div>
      </div>
      </div>
    </main>
  )
}
