import { Link } from 'react-router-dom'
import { productById } from '../data/catalog'
import { price } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'

/** Small "recently viewed" row; also used on the shop page. */
export function RecentStrip({ ids }: { ids: string[] }) {
  const items = ids.map((x) => productById[x]).filter(Boolean).slice(0, 6)
  if (!items.length) return null
  return (
    <section className="container recent" aria-label="Recently viewed">
      <p className="eyebrow muted">Recently viewed</p>
      <ul className="recent-list" data-lenis-prevent>
        {items.map((r) => (
          <li key={r.id}>
            <Link to={`/product/${r.id}`} style={{ '--c': mix(r.colors.liquid, '#fff', 0.25) } as React.CSSProperties}>
              <VesselArt product={r} bubbles={false} />
              <span>
                <strong>{r.name}</strong>
                <small className="muted">{price(r.sizes[0].price)}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
