import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TAG_LABEL, categoryById, productById } from '../data/catalog'
import { useStore } from '../store/useStore'
import { price } from '../lib/format'
import { lockScroll } from '../lib/smoothScroll'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'
import { GarnishArt } from './GarnishArt'
import { Icon } from './Icon'

/** A light product preview over the shop grid. */
export function QuickView() {
  const id = useStore((s) => s.quick)
  const setQuick = useStore((s) => s.setQuick)
  const add = useStore((s) => s.add)
  const inCompare = useStore((s) => (id ? s.compare.includes(id) : false))
  const toggleCompare = useStore((s) => s.toggleCompare)
  const [size, setSize] = useState(0)
  const [last, setLast] = useState<string | null>(null)
  // keep the last product rendered while the panel animates out
  if (id && id !== last) {
    setLast(id)
    setSize(0)
  }
  const p = last ? productById[last] : null
  const open = !!id

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setQuick(null)
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, setQuick])

  if (!p) return null
  const s = p.sizes[size]
  const close = () => setQuick(null)

  return (
    <div className={`qv ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="qv-scrim" onClick={close} />
      <div className="qv-panel" role="dialog" aria-modal="true" aria-label={`${p.name} quick view`} style={{ '--c': p.colors.liquid, '--a': p.colors.accent, '--w': mix(p.colors.liquid, '#fff', 0.55) } as React.CSSProperties}>
        <div className="qv-visual">
          <span className="qv-big display" aria-hidden>
            {p.name.split(' ')[0]}
          </span>
          {p.garnish.slice(0, 2).map((g, k) => (
            <GarnishArt key={k} kind={g} className={`qv-g qv-g${k}`} />
          ))}
          <VesselArt key={p.id} product={p} className="qv-art" />
        </div>
        <div className="qv-info">
          <button className="btn btn-ghost btn-round qv-close" onClick={close} aria-label="Close quick view">
            <Icon name="close" />
          </button>
          <p className="eyebrow muted">{categoryById[p.category].name}</p>
          <h2 className="display qv-title">{p.name}</h2>
          <p className="serif qv-tag">{p.tagline}</p>
          <p className="muted qv-desc">{p.description}</p>
          <ul className="qv-facts">
            <li>
              <strong>{p.nutrition.kcal}</strong> kcal
            </li>
            <li>
              <strong>{p.nutrition.sugar}</strong> g sugar
            </li>
            <li>
              <strong>{p.nutrition.caffeine}</strong> mg caffeine
            </li>
          </ul>
          <div className="qv-sizes" role="radiogroup" aria-label="Size">
            {p.sizes.map((z, k) => (
              <button key={z.label} role="radio" aria-checked={k === size} className={k === size ? 'is-on' : ''} onClick={() => setSize(k)}>
                <span>{z.label}</span>
                <small>{z.ml} ml</small>
                <strong>{price(z.price)}</strong>
              </button>
            ))}
          </div>
          <div className="qv-act">
            <button
              className="btn btn-primary"
              onClick={() => {
                add(p.id, size)
                close()
              }}
            >
              Add · {price(s.price)}
            </button>
            <button className="btn btn-ghost btn-round" aria-pressed={inCompare} onClick={() => toggleCompare(p.id)} aria-label={inCompare ? 'Remove from compare' : 'Add to compare'}>
              <Icon name={inCompare ? 'check' : 'compare'} />
            </button>
          </div>
          <div className="qv-foot">
            <span className="muted">{p.tags.map((t) => TAG_LABEL[t]).join(' · ')}</span>
            <Link to={`/product/${p.id}`} onClick={close} className="qv-more">
              Full details <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
