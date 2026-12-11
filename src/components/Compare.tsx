import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { TAG_LABEL, categoryById, productById } from '../data/catalog'
import type { Product } from '../data/types'
import { useStore } from '../store/useStore'
import { price } from '../lib/format'
import { lockScroll } from '../lib/smoothScroll'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'
import { Icon } from './Icon'

/** Floating pill that collects up to three drinks to compare. */
export function CompareDock() {
  const ids = useStore((s) => s.compare)
  const toggle = useStore((s) => s.toggleCompare)
  const open = useStore((s) => s.compareOpen)
  const setOpen = useStore((s) => s.openCompare)
  const items = ids.map((id) => productById[id]).filter(Boolean)

  return (
    <>
      <div className={`cdock glass ${items.length && !open ? 'is-on' : ''}`} aria-hidden={!items.length || open}>
        <ul className="cdock-list">
          {[0, 1, 2].map((k) => {
            const p = items[k]
            return (
              <li key={p?.id ?? `empty${k}`} className={p ? '' : 'is-empty'} style={p ? ({ '--c': p.colors.liquid } as React.CSSProperties) : undefined}>
                {p ? (
                  <>
                    <VesselArt product={p} bubbles={false} />
                    <button onClick={() => toggle(p.id)} aria-label={`Remove ${p.name} from compare`} tabIndex={items.length ? 0 : -1}>
                      <Icon name="close" size={12} />
                    </button>
                  </>
                ) : (
                  <Icon name="plus" size={14} />
                )}
              </li>
            )
          })}
        </ul>
        <button className="btn btn-primary cdock-go" disabled={items.length < 2} onClick={() => setOpen(true)} tabIndex={items.length ? 0 : -1}>
          <Icon name="compare" /> Compare {items.length}/3
        </button>
      </div>
      <CompareModal open={open} items={items} onClose={() => setOpen(false)} />
    </>
  )
}

const ROWS: { key: string; label: string; get: (p: Product) => number; unit: string; best: 'low' | 'high'; max: number }[] = [
  { key: 'price', label: 'Price', get: (p) => p.sizes[0].price, unit: '₹', best: 'low', max: 300 },
  { key: 'kcal', label: 'Calories', get: (p) => p.nutrition.kcal, unit: 'kcal', best: 'low', max: 300 },
  { key: 'sugar', label: 'Sugar', get: (p) => p.nutrition.sugar, unit: 'g', best: 'low', max: 45 },
  { key: 'caffeine', label: 'Caffeine', get: (p) => p.nutrition.caffeine, unit: 'mg', best: 'high', max: 200 },
  { key: 'fizz', label: 'Fizz', get: (p) => Math.round(p.fizz * 100), unit: '%', best: 'high', max: 100 },
  { key: 'rating', label: 'Rating', get: (p) => p.rating, unit: '★', best: 'high', max: 5 },
]

function CompareModal({ open, items, onClose }: { open: boolean; items: Product[]; onClose: () => void }) {
  const add = useStore((s) => s.add)
  const toggle = useStore((s) => s.toggleCompare)

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (open && items.length < 2) onClose()
  }, [open, items.length, onClose])

  return (
    <div className={`cmodal ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="cmodal-scrim" onClick={onClose} />
      <div className="cmodal-panel" role="dialog" aria-modal="true" aria-label="Compare drinks" data-lenis-prevent>
        <header className="cmodal-head">
          <div>
            <p className="eyebrow muted">Side by side</p>
            <h2 className="display">
              Compare <span className="serif">pours</span>
            </h2>
          </div>
          <button className="btn btn-ghost btn-round" onClick={onClose} aria-label="Close compare">
            <Icon name="close" />
          </button>
        </header>

        <div className="ctable" style={{ '--n': items.length } as React.CSSProperties}>
          {/* product heads */}
          <div className="ctable-label" />
          {items.map((p) => (
            <div key={p.id} className="ccol-head" style={{ '--c': p.colors.liquid, '--w': mix(p.colors.liquid, '#fff', 0.32) } as React.CSSProperties}>
              <button className="ccol-x" onClick={() => toggle(p.id)} aria-label={`Remove ${p.name}`}>
                <Icon name="close" size={14} />
              </button>
              <VesselArt product={p} className="ccol-art" />
              <span className="eyebrow muted">{categoryById[p.category].short}</span>
              <Link to={`/product/${p.id}`} onClick={onClose} className="ccol-name">
                {p.name}
              </Link>
              <span className="muted ccol-tag">{p.tagline}</span>
            </div>
          ))}

          {ROWS.map((r) => {
            const vals = items.map(r.get)
            const best = r.best === 'low' ? Math.min(...vals) : Math.max(...vals)
            const allSame = vals.every((v) => v === vals[0])
            return [
              <div key={r.key} className="ctable-label">
                {r.label}
                <small>{r.best === 'low' ? 'lower is better' : 'higher'}</small>
              </div>,
              ...items.map((p, k) => {
                const v = vals[k]
                const win = !allSame && v === best && (r.key !== 'caffeine' || v > 0)
                return (
                  <div key={r.key + p.id} className={`ccell ${win ? 'is-best' : ''}`} style={{ '--a': p.colors.accent } as React.CSSProperties}>
                    <strong>{r.key === 'price' ? price(v) : r.key === 'rating' ? `${v.toFixed(1)} ★` : `${v} ${r.unit}`}</strong>
                    <span className="cbar">
                      <span style={{ transform: `scaleX(${Math.min(1, v / r.max)})` }} />
                    </span>
                  </div>
                )
              }),
            ]
          })}

          <div className="ctable-label">Good to know</div>
          {items.map((p) => (
            <div key={'tags' + p.id} className="ccell ccell-tags">
              {p.tags.map((t) => (
                <span key={t}>{TAG_LABEL[t]}</span>
              ))}
            </div>
          ))}

          <div className="ctable-label">Tasting notes</div>
          {items.map((p) => (
            <div key={'notes' + p.id} className="ccell ccell-notes">
              {p.notes.join(' · ')}
            </div>
          ))}

          <div className="ctable-label" />
          {items.map((p) => (
            <div key={'buy' + p.id} className="ccell">
              <button className="btn btn-primary ccol-add" onClick={() => add(p.id)}>
                Add · {price(p.sizes[0].price)}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
