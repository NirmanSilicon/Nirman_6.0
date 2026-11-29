import { useApp } from '../state'
import { Home, Info, MapIcon, Pulse } from './Icons'
import type { Page } from '../types'

export const PAGES: Page[] = ['home', 'map', 'impact', 'about']
const ICONS = { home: Home, map: MapIcon, impact: Pulse, about: Info }

/** Site navigation links – a row with a sliding indicator on laptops, a list inside the menu on phones. */
export function NavLinks({ page, go, vertical = false, onPick }: { page: Page; go: (p: Page) => void; vertical?: boolean; onPick?: () => void }) {
  const { t } = useApp()
  return (
    <nav className={vertical ? 'menu-links' : 'nav-links'} aria-label="Main" style={{ ['--i' as string]: PAGES.indexOf(page) }}>
      {!vertical && <i className="nav-ind" aria-hidden="true" />}
      {PAGES.map((p, i) => {
        const Icon = ICONS[p]
        return (
          <a key={p} href={'#' + p} className={page === p ? 'on' : ''} aria-current={page === p ? 'page' : undefined}
            style={{ ['--i' as string]: i }}
            onClick={(e) => { e.preventDefault(); onPick?.(); go(p) }}>
            {vertical && <Icon size={20} />}
            <span>{t('nav.' + p)}</span>
          </a>
        )
      })}
    </nav>
  )
}
