import { useState } from 'react'
import { useApp } from '../state'
import { rupee } from '../format'
import Sheet from './Sheet'
import type { Scan } from '../types'
import { priceAnalysis } from '../services/pricing'

export default function SoldSheet({ scan, onClose }: { scan: Scan; onClose: () => void }) {
  const { t, markSold, market } = useApp()
  const [price, setPrice] = useState('')
  const n = Number(price)
  const now = priceAnalysis(scan, market).totals.all
  const atMarket = n >= now[0]
  return (
    <Sheet onClose={onClose} label={t('sold.title')}>
      {(close) => (
        <div className="sheet-body">
          <h3>{t('sold.title')}</h3>
          <p className="muted">{t('sold.sub')}</p>
          <label className="money-input">
            <span>₹</span>
            <input type="number" inputMode="numeric" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={t('sold.placeholder')} autoFocus />
          </label>
          <div className={'sold-hint' + (n > 0 ? ' show' : '') + (atMarket ? ' good' : '')}>
            {n > 0 && <span>{rupee(n)} {atMarket ? '· +30' : '· +20'} {t('pts')}</span>}
          </div>
          <div className="sheet-actions">
            <button className="btn btn-ghost" onClick={close}>{t('cancel')}</button>
            <button className="btn btn-primary" disabled={!(n > 0)} onClick={() => { markSold(scan.id, n); close() }}>{t('save')}</button>
          </div>
          <small className="muted">{t('sold.bonus')}</small>
        </div>
      )}
    </Sheet>
  )
}
