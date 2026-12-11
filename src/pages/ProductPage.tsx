import { lazy, Suspense, useEffect, useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { Link, useParams } from 'react-router-dom'
import { PRODUCTS, TAG_LABEL, categoryById, productById, zoneOf } from '../data/catalog'
import { useStore } from '../store/useStore'
import { useTheme } from '../lib/useTheme'
import { useReveal } from '../lib/useReveal'
import { price } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from '../components/VesselArt'
import { GarnishArt } from '../components/GarnishArt'
import { ProductCard } from '../components/ProductCard'
import { Icon } from '../components/Icon'
import { RecentStrip } from '../components/RecentStrip'
import NotFound from './NotFound'
import { Bubbles, WaveEdge } from '../components/Liquid'
import { hasWebGL, isMobileView } from '../lib/webgl'

const ProductViewer = lazy(() => import('../three/ProductViewer'))

export default function ProductPage() {
  const { id = '' } = useParams()
  const p = productById[id]
  usePageTitle(p?.name ?? 'Not found')
  const [size, setSize] = useState(0)
  const [qty, setQty] = useState(1)
  const add = useStore((s) => s.add)
  const liked = useStore((s) => (p ? s.liked.includes(p.id) : false))
  const toggleLike = useStore((s) => s.toggleLike)
  const inCompare = useStore((s) => (p ? s.compare.includes(p.id) : false))
  const toggleCompare = useStore((s) => s.toggleCompare)
  const pushRecent = useStore((s) => s.pushRecent)
  const [webgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setSize(0)
    setQty(1)
  }, [id])
  // remember this view, but show the list as it was when the page opened
  const [recentAtOpen, setRecentAtOpen] = useState<string[]>([])
  useEffect(() => {
    setRecentAtOpen(useStore.getState().recent.filter((x) => x !== id))
    if (productById[id]) pushRecent(id)
  }, [id, pushRecent])

  useTheme(p?.colors.accent ?? '#19c2a0', p?.colors.deep ?? '#0c5c52', p?.colors.liquid ?? '#bff3e6')
  useReveal(id)

  if (!p) return <NotFound />

  const cat = categoryById[p.category]
  const zone = zoneOf(p)
  const related = PRODUCTS.filter((x) => x.id !== p.id && (x.category === p.category || zoneOf(x).id === zone.id)).slice(0, 4)
  const s = p.sizes[size]

  return (
    <div className="pdp" style={{ '--p-liquid': p.colors.liquid, '--p-wash': mix(p.colors.liquid, '#fff', 0.3) } as React.CSSProperties}>
      <section className="pdp-hero">
        <div className="pdp-visual noise">
          {p.fizz >= 0.5 && <Bubbles count={16} />}
          <div className="pdp-ring" />
          <span className="pdp-bigname display" aria-hidden>
            {p.name.split(' ')[0]}
          </span>
          {p.garnish.map((g, k) => (
            <GarnishArt key={k} kind={g} className={`pdp-g pdp-g${k}`} />
          ))}
          <VesselArt product={p} className={`pdp-art ${ready ? 'is-hidden' : ''}`} />
          {webgl && (
            <Suspense fallback={null}>
              <ProductViewer productId={p.id} mobile={isMobileView()} onReady={() => setReady(true)} />
            </Suspense>
          )}
          {ready && (
            <span className="pdp-drag">
              <Icon name="arrow-left" size={14} /> drag to turn <Icon name="arrow" size={14} />
            </span>
          )}
          <WaveEdge />
        </div>

        <div className="pdp-info">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/shop">Shop</Link> / <Link to={`/shop?cat=${cat.id}`}>{cat.name}</Link> / <span>{p.name}</span>
          </nav>
          <div className="pdp-zone">
            <i style={{ background: zone.accent }} /> {zone.name} · {zone.mood}
          </div>
          <h1 className="display pdp-title">{p.name}</h1>
          <p className="serif pdp-tagline">{p.tagline}</p>
          <div className="pdp-rating">
            <Icon name="star" size={16} /> {p.rating.toFixed(1)} <span className="muted">· demo rating</span>
          </div>
          <p className="pdp-desc">{p.description}</p>

          <div className="pdp-notes">
            {p.notes.map((n, k) => (
              <span key={n} className="pdp-note" style={{ '--k': k } as React.CSSProperties}>
                {n}
              </span>
            ))}
          </div>

          <div className="pdp-sizes" role="radiogroup" aria-label="Size">
            {p.sizes.map((sz, k) => (
              <button key={sz.label} role="radio" aria-checked={size === k} className="pdp-size" onClick={() => setSize(k)}>
                <span className="pdp-size-l">{sz.label}</span>
                <span className="muted">{sz.ml} ml</span>
                <strong>{price(sz.price)}</strong>
              </button>
            ))}
          </div>

          <div className="pdp-buy">
            <div className="qty qty-lg">
              <button onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="Decrease quantity">
                <Icon name="minus" size={18} />
              </button>
              <span>{qty}</span>
              <button onClick={() => setQty((n) => Math.min(99, n + 1))} aria-label="Increase quantity">
                <Icon name="plus" size={18} />
              </button>
            </div>
            <button className="btn btn-primary pdp-add" onClick={() => add(p.id, size, qty)}>
              Add to bag · {price(s.price * qty)}
            </button>
            <button className="btn btn-ghost btn-round pdp-like" aria-pressed={liked} onClick={() => toggleLike(p.id)} aria-label="Save to favourites">
              <Icon name={liked ? 'heart-fill' : 'heart'} />
            </button>
            <button className="btn btn-ghost btn-round" aria-pressed={inCompare} onClick={() => toggleCompare(p.id)} aria-label={inCompare ? 'Remove from compare' : 'Add to compare'}>
              <Icon name={inCompare ? 'check' : 'compare'} />
            </button>
          </div>

          <ul className="pdp-tags">
            {p.tags.map((t) => (
              <li key={t}>{TAG_LABEL[t]}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container pdp-details">
        <div className="pdp-card" data-reveal>
          <h2 className="eyebrow">Nutrition · per {s.ml} ml</h2>
          <dl className="pdp-nutri">
            {[
              ['Calories', `${Math.round((p.nutrition.kcal * s.ml) / p.sizes[0].ml)}`, 'kcal', p.nutrition.kcal / 300],
              ['Sugar', `${Math.round((p.nutrition.sugar * s.ml) / p.sizes[0].ml)}`, 'g', p.nutrition.sugar / 40],
              ['Caffeine', `${Math.round((p.nutrition.caffeine * s.ml) / p.sizes[0].ml)}`, 'mg', p.nutrition.caffeine / 200],
            ].map(([k, v, u, f]) => (
              <div key={k as string}>
                <dt>{k}</dt>
                <dd>
                  <strong className="display">{v}</strong> {u}
                </dd>
                <span className="pdp-meter">
                  <span style={{ width: `${Math.min(100, (f as number) * 100)}%` }} />
                </span>
              </div>
            ))}
          </dl>
        </div>
        <div className="pdp-card" data-reveal style={{ '--d': '.08s' } as React.CSSProperties}>
          <h2 className="eyebrow">What's inside</h2>
          <ul className="pdp-ingr">
            {p.ingredients.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className="pdp-card" data-reveal style={{ '--d': '.16s' } as React.CSSProperties}>
          <h2 className="eyebrow">Serve it</h2>
          <p>
            Best at <strong>{p.fizz > 0 ? '3–4°C' : '4–6°C'}</strong>. {cat.vessel === 'can' || cat.vessel === 'slim' ? 'Pour into a tall glass over ice to open up the aroma.' : 'Give it a gentle swirl before you sip.'}
          </p>
          <p className="muted">Ships chilled. Best within 10 days of delivery.</p>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container pdp-related">
          <div className="shead" data-reveal>
            <h2 className="display">
              You might <span className="serif">also love</span>
            </h2>
          </div>
          <div className="pgrid">
            {related.map((r, k) => (
              <ProductCard key={r.id} product={r} index={k} />
            ))}
          </div>
        </section>
      )}

      <RecentStrip ids={recentAtOpen} />
    </div>
  )
}
