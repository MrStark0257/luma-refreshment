import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'
import { CATEGORIES, ZONES, productsInZone, zoneById } from '../data/catalog'
import type { ZoneId } from '../data/types'
import { useTheme } from '../lib/useTheme'
import { useReveal } from '../lib/useReveal'
import { ProductCard } from '../components/ProductCard'
import { VesselArt } from '../components/VesselArt'
import { Icon } from '../components/Icon'
import NotFound from './NotFound'
import { Bubbles, WaveEdge } from '../components/Liquid'

export default function Collection() {
  const { zone: zid = '' } = useParams()
  const z = zoneById[zid as ZoneId]
  usePageTitle(z ? `${z.name} collection` : 'Not found')
  useTheme(z?.accent ?? '#19c2a0', z?.deep ?? '#0c5c52', z?.liquid ?? '#bff3e6', z?.glow)
  useReveal(zid)
  const dark = z?.id === 'charge'
  // light nav over the dark hero (the scrolled nav has its own light background)
  useEffect(() => {
    if (!dark) return
    document.documentElement.classList.add('nav-on-dark')
    return () => document.documentElement.classList.remove('nav-on-dark')
  }, [dark])
  if (!z) return <NotFound />
  const list = productsInZone(z.id)
  const cats = CATEGORIES.filter((c) => c.zone === z.id)
  const k = ZONES.findIndex((x) => x.id === z.id)
  const prev = ZONES[(k + ZONES.length - 1) % ZONES.length]
  const next = ZONES[(k + 1) % ZONES.length]
  const show = list.slice(0, 3)
  const avg = (f: (n: (typeof list)[number]) => number) => Math.round(list.reduce((s, p) => s + f(p), 0) / list.length)
  const from = Math.min(...list.map((p) => p.sizes[0].price))

  return (
    <div className={`coll ${dark ? 'is-dark' : ''}`} style={{ '--w0': z.wash[0], '--w1': z.wash[1], '--a': z.accent } as React.CSSProperties}>
      <section className="coll-hero noise">
        {(z.id === 'fizz' || z.id === 'charge') && <Bubbles key={`bubbles-${z.id}`} count={18} />}
        <div className="container">
          <div className="coll-steps" role="tablist" aria-label="Spectrum zones">
            {ZONES.map((x) => (
              <Link key={x.id} to={`/collections/${x.id}`} className={`coll-step ${x.id === z.id ? 'is-on' : ''}`} style={{ '--c': x.accent } as React.CSSProperties}>
                <span>{x.index}</span> {x.name}
              </Link>
            ))}
          </div>
          <p className="eyebrow coll-mood">
            {z.index} · {z.mood}
          </p>
          <h1 className="display coll-title">{z.name}</h1>
          <p className="serif coll-line">{z.line}</p>
          <div className="coll-cats">
            {cats.map((c) => (
              <Link key={c.id} to={`/shop?cat=${c.id}`} className="chip">
                {c.name} <Icon name="arrow-up-right" size={14} />
              </Link>
            ))}
          </div>
          <dl className="coll-stats">
            <div>
              <dt>Drinks</dt>
              <dd className="display">{list.length}</dd>
            </div>
            <div>
              <dt>From</dt>
              <dd className="display">₹{from}</dd>
            </div>
            <div>
              <dt>Avg kcal</dt>
              <dd className="display">{avg((p) => p.nutrition.kcal)}</dd>
            </div>
            <div>
              <dt>Avg caffeine</dt>
              <dd className="display">{avg((p) => p.nutrition.caffeine)} mg</dd>
            </div>
          </dl>
        </div>
        <div className="coll-show" aria-hidden key={z.id}>
          {show.map((p, i) => (
            <VesselArt key={p.id} product={p} className={`coll-v coll-v${i}`} />
          ))}
        </div>
        <WaveEdge />
      </section>
      <section className="container coll-list">
        <div className="pgrid">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
        <div className="coll-pager">
          <Link to={`/collections/${prev.id}`} className="btn btn-ghost">
            <Icon name="arrow-left" /> {prev.name}
          </Link>
          <Link to={`/collections/${next.id}`} className="btn btn-primary">
            Next: {next.name} <Icon name="arrow" />
          </Link>
        </div>
      </section>
    </div>
  )
}
