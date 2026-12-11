import { memo, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../data/types'
import { categoryById } from '../data/catalog'
import { useStore } from '../store/useStore'
import { price } from '../lib/format'
import { mix } from '../lib/color'
import { VesselArt } from './VesselArt'
import { GarnishArt } from './GarnishArt'
import { Icon } from './Icon'

function ProductCardImpl({ product, index = 0 }: { product: Product; index?: number }) {
  const ref = useRef<HTMLElement>(null)
  const add = useStore((s) => s.add)
  const liked = useStore((s) => s.liked.includes(product.id))
  const toggleLike = useStore((s) => s.toggleLike)
  const inCompare = useStore((s) => s.compare.includes(product.id))
  const toggleCompare = useStore((s) => s.toggleCompare)
  const setQuick = useStore((s) => s.setQuick)
  const c = product.colors

  // Pointer tilt: written straight to CSS variables, no React state.
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    ref.current.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`)
    ref.current.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`)
    ref.current.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
    ref.current.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
  }
  const onLeave = () => {
    ref.current?.style.setProperty('--rx', '0deg')
    ref.current?.style.setProperty('--ry', '0deg')
  }

  return (
    <article
      ref={ref}
      className="pcard"
      data-reveal
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={
        {
          '--c-accent': c.accent,
          '--c-deep': c.deep,
          '--c-liquid': c.liquid,
          '--c-wash': mix(c.liquid, '#ffffff', 0.28),
          '--d': `${(index % 4) * 0.06}s`,
        } as React.CSSProperties
      }
    >
      <Link to={`/product/${product.id}`} className="pcard-link" aria-label={`${product.name}, ${product.tagline}`}>
        <div className="pcard-stage">
          <div className="pcard-bg" />
          <span className="pcard-name-bg display" aria-hidden>
            {product.name.split(' ')[0]}
          </span>
          <GarnishArt kind={product.garnish[0]} className="pcard-g pcard-g1" />
          <GarnishArt kind={product.garnish[1]} className="pcard-g pcard-g2" />
          <VesselArt product={product} className="pcard-art" />
        </div>
        <div className="pcard-info">
          <div className="pcard-meta">
            <span className="eyebrow">{categoryById[product.category].short}</span>
            {product.isNew && <span className="pcard-new">New</span>}
          </div>
          <h3 className="pcard-title">{product.name}</h3>
          <p className="pcard-tag muted">{product.tagline}</p>
        </div>
      </Link>
      <div className="pcard-buy">
        <span className="pcard-price">
          {price(product.sizes[0].price)}
          <small className="muted"> · {product.sizes[0].ml} ml</small>
        </span>
        <button
          className="pcard-add"
          onClick={() => add(product.id)}
          aria-label={`Add ${product.name} to bag`}
        >
          <Icon name="plus" />
        </button>
      </div>
      <button
        className="pcard-like"
        aria-pressed={liked}
        aria-label={liked ? 'Remove from favourites' : 'Save to favourites'}
        onClick={() => toggleLike(product.id)}
      >
        <Icon name={liked ? 'heart-fill' : 'heart'} />
      </button>
      <div className="pcard-tools">
        <button className="pcard-tool" onClick={() => setQuick(product.id)} aria-label={`Quick view ${product.name}`}>
          <Icon name="eye" size={18} />
          <span>Quick view</span>
        </button>
        <button className="pcard-tool" aria-pressed={inCompare} onClick={() => toggleCompare(product.id)} aria-label={inCompare ? `Remove ${product.name} from compare` : `Compare ${product.name}`}>
          <Icon name={inCompare ? 'check' : 'compare'} size={18} />
          <span>{inCompare ? 'Comparing' : 'Compare'}</span>
        </button>
      </div>
    </article>
  )
}

export const ProductCard = memo(ProductCardImpl)
