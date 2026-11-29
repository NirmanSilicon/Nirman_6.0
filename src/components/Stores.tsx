import { useEffect, useState } from 'react'
import { useApp } from '../state'
import { fetchNearby, gmapsDirections, gmapsPlace, reverseAddress } from '../services/places'
import { fmtKm } from '../format'
import { External, Phone, Pin } from './Icons'
import type { Loc, Place } from '../types'

/** loads nearby places for the selected location */
export function useNearby(loc: Loc, radius = 7000) {
  const [state, setState] = useState<{ items: Place[]; loading: boolean; error: string }>({ items: [], loading: true, error: '' })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const ctl = new AbortController()
    setState((s) => ({ ...s, loading: true, error: '' }))
    fetchNearby(loc, radius, ctl.signal)
      .then((items) => setState({ items, loading: false, error: '' }))
      .catch((e) => { if ((e as Error).name !== 'AbortError') setState({ items: [], loading: false, error: 'x' }) })
    return () => ctl.abort()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.lat, loc.lng, radius, tick])
  return { ...state, retry: () => setTick((n) => n + 1) }
}

/** fills in missing addresses one at a time (polite to the free geocoder) */
export function useAddresses(items: Place[], limit = 8) {
  const [map, setMap] = useState<Record<string, string>>({})
  const key = items.slice(0, limit).map((i) => i.id).join('|')
  useEffect(() => {
    let alive = true
    items.slice(0, limit).filter((i) => !i.address).forEach((i) => {
      reverseAddress(i).then((a) => { if (alive && a) setMap((m) => (m[i.id] === a ? m : { ...m, [i.id]: a })) })
    })
    return () => { alive = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, limit])
  return (i: Place) => i.address || map[i.id] || ''
}

export function StoreSkeleton({ n = 3 }: { n?: number }) {
  return <ul className="stores">{Array.from({ length: n }, (_, i) => <li key={i} className="store skel"><span className="sk sk-ic" /><div><span className="sk sk-l" /><span className="sk sk-s" /></div></li>)}</ul>
}

export function StoreRow({ p, address, active, onClick, i = 0 }: { p: Place; address: string; active?: boolean; onClick?: () => void; i?: number }) {
  const { t } = useApp()
  return (
    <li className={'store' + (active ? ' sel' : '')} onClick={onClick} style={{ ['--i' as string]: i }}>
      <span className={'store-ic ' + p.type}><Pin size={18} /></span>
      <div className="store-main">
        <div className="store-top"><h4>{p.name}</h4><span className="km">{fmtKm(p.km)}</span></div>
        <div className="tags">
          <span className={'tag ' + (p.type === 'recycler' ? 'good' : p.type === 'repair' ? 'fair' : 'neutral')}>{t('type.' + p.type)}</span>
          {p.hours && <small className="muted">{p.hours.length > 32 ? p.hours.slice(0, 32) + '…' : p.hours}</small>}
        </div>
        <p className="addr">{address || t('stores.noAddress')}</p>
        <div className="store-actions">
          <a className="chip-link" target="_blank" rel="noreferrer" href={gmapsDirections(p)} onClick={(e) => e.stopPropagation()}><External size={14} /> {t('stores.directions')}</a>
          <a className="chip-link" target="_blank" rel="noreferrer" href={gmapsPlace(p)} onClick={(e) => e.stopPropagation()}><Pin size={14} /> {t('stores.gmaps')}</a>
          {p.phone && <a className="chip-link" href={'tel:' + p.phone.replace(/\s/g, '')} onClick={(e) => e.stopPropagation()}><Phone size={14} /> {t('stores.call')}</a>}
        </div>
      </div>
    </li>
  )
}
