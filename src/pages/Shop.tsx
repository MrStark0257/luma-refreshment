import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES, PRODUCTS, TAG_LABEL, categoryById, zoneById } from '../data/catalog'
import type { CategoryId, Tag } from '../data/types'
import { useReveal } from '../lib/useReveal'
import { useTheme } from '../lib/useTheme'
import { ProductCard } from '../components/ProductCard'
import { Icon } from '../components/Icon'
import { useStore } from '../store/useStore'
import { RecentStrip } from '../components/RecentStrip'

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'kcal' | 'caffeine' | 'rating'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'rating', label: 'Top rated' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'kcal', label: 'Fewest calories' },
  { id: 'caffeine', label: 'Most caffeine' },
]

const TAGS: Tag[] = ['zero-sugar', 'vegan', 'sparkling', 'cold-pressed', 'caffeinated', 'no-caffeine', 'high-protein']

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const cat = (params.get('cat') as CategoryId | null) ?? 'all'
  usePageTitle(cat === 'all' ? 'Shop' : categoryById[cat]?.name ?? 'Shop')
  const [tags, setTags] = useState<Tag[]>([])
  const [q, setQ] = useState(params.get('q') ?? '')
  const [sort, setSort] = useState<Sort>('featured')
  const [saved, setSaved] = useState(false)
  const liked = useStore((s) => s.liked)
  const recent = useStore((s) => s.recent)
  const query = useDeferredValue(q.trim().toLowerCase())

  const zone = cat !== 'all' ? zoneById[categoryById[cat]?.zone] : null
  useTheme(zone?.accent ?? '#19c2a0', zone?.deep ?? '#0c5c52', zone?.liquid ?? '#bff3e6', zone?.glow)

  const list = useMemo(() => {
    let out = PRODUCTS.filter((p) => (cat === 'all' ? true : p.category === cat))
    if (saved) out = out.filter((p) => liked.includes(p.id))
    if (tags.length) out = out.filter((p) => tags.every((t) => p.tags.includes(t)))
    if (query)
      out = out.filter((p) =>
        [p.name, p.tagline, p.description, categoryById[p.category].name, ...p.ingredients, ...p.notes]
          .join(' ')
          .toLowerCase()
          .includes(query),
      )
    const s = [...out]
    switch (sort) {
      case 'price-asc':
        s.sort((a, b) => a.sizes[0].price - b.sizes[0].price)
        break
      case 'price-desc':
        s.sort((a, b) => b.sizes[0].price - a.sizes[0].price)
        break
      case 'kcal':
        s.sort((a, b) => a.nutrition.kcal - b.nutrition.kcal)
        break
      case 'caffeine':
        s.sort((a, b) => b.nutrition.caffeine - a.nutrition.caffeine)
        break
      case 'rating':
        s.sort((a, b) => b.rating - a.rating)
        break
      default:
        s.sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    }
    return s
  }, [cat, tags, query, sort, saved, liked])

  const listKey = `${cat}|${tags.join()}|${query}|${sort}|${saved}`
  useReveal(listKey)

  const setCat = (c: CategoryId | 'all') => {
    const next = new URLSearchParams(params)
    if (c === 'all') next.delete('cat')
    else next.set('cat', c)
    setParams(next, { replace: true })
  }
  const toggleTag = (t: Tag) => setTags((ts) => (ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t]))

  useEffect(() => {
    if (cat !== 'all' && !categoryById[cat]) setCat('all')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat])

  const reset = () => {
    setTags([])
    setSaved(false)
    setQ('')
    setSort('featured')
    setCat('all')
  }

  return (
    <div className="shop">
      <header className="shop-head container">
        <p className="eyebrow muted">The shop · {PRODUCTS.length} drinks</p>
        <h1 className="display shop-title">
          {cat === 'all' ? (
            <>
              Every <span className="serif">pour</span>
            </>
          ) : (
            categoryById[cat]?.name
          )}
        </h1>
        <p className="shop-blurb muted">
          {cat === 'all' ? 'Juices, sodas, teas, coffee, energy and mocktails. All made in small batches.' : categoryById[cat]?.blurb}
        </p>
      </header>

      <div className="shop-bar">
        <div className="container shop-bar-in">
          <div className="shop-cats" role="toolbar" aria-label="Categories" data-lenis-prevent>
            <button className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>
              All
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
                <i className="dot" style={{ background: zoneById[c.zone].accent }} />
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container shop-tools">
        <label className="shop-search">
          <Icon name="search" />
          <span className="sr-only">Search drinks</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search mango, mint, cold brew…" />
          {q && (
            <button onClick={() => setQ('')} aria-label="Clear search">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        <div className="shop-tags" role="group" aria-label="Filter by attributes">
          <button className="chip chip-sm chip-saved" aria-pressed={saved} onClick={() => setSaved((v) => !v)}>
            <Icon name={saved ? 'heart-fill' : 'heart'} size={14} />
            Saved{liked.length ? ` · ${liked.length}` : ''}
          </button>
          {TAGS.map((t) => (
            <button key={t} className="chip chip-sm" aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>
              {tags.includes(t) && <Icon name="check" size={14} />}
              {TAG_LABEL[t]}
            </button>
          ))}
        </div>
        <label className="shop-sort">
          <span className="sr-only">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="container">
        <p className="shop-count muted" aria-live="polite">
          {list.length} {list.length === 1 ? 'drink' : 'drinks'}
        </p>
        {list.length ? (
          <div className="pgrid" key={listKey}>
            {list.map((p, k) => (
              <ProductCard key={p.id} product={p} index={k} />
            ))}
          </div>
        ) : (
          <div className="shop-empty">
            <p className="serif">{saved && !liked.length ? 'No saved drinks yet. Tap the heart on any drink.' : 'Nothing poured for that combination.'}</p>
            <button className="btn btn-primary" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </div>
      <RecentStrip ids={recent} />
    </div>
  )
}
