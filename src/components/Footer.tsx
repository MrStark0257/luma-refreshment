import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, ZONES } from '../data/catalog'
import { useStore } from '../store/useStore'
import { scrollToTop } from '../lib/smoothScroll'
import { Icon } from './Icon'
import { SoundToggle } from './Delight'
import { productById } from '../data/catalog'

export function Footer() {
  const say = useStore((s) => s.say)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)
  const word = useRef<HTMLDivElement>(null)
  // the big LUMA fills like a glass, with the last drink you looked at
  const last = useStore((s) => (s.recent[0] ? productById[s.recent[0]] : undefined))
  useEffect(() => {
    const el = word.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-full', e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // letters swell near the cursor (desktop)
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !word.current) return
    for (const el of Array.from(word.current.children) as HTMLElement[]) {
      const r = el.getBoundingClientRect()
      const d = Math.abs(e.clientX - (r.left + r.width / 2)) / window.innerWidth
      const k = Math.max(0, 1 - d * 4)
      el.style.setProperty('--k', k.toFixed(3))
    }
  }
  const onLeave = () => {
    word.current?.querySelectorAll<HTMLElement>('span').forEach((el) => el.style.setProperty('--k', '0'))
  }

  return (
    <footer className="footer">
      <div className="footer-stripe">
        {ZONES.map((z) => (
          <span key={z.id} style={{ background: z.accent }} />
        ))}
      </div>
      <div className="container footer-grid">
        <div className="footer-news">
          <p className="serif footer-kicker">fresh drops, first</p>
          <h3 className="display footer-h">
            Get on the <em className="serif">pour list</em>
          </h3>
          {joined ? (
            <p className="footer-ok">
              <Icon name="check" /> You're in. Watch your inbox for the next drop.
            </p>
          ) : (
            <form
              className="footer-form"
              onSubmit={(e) => {
                e.preventDefault()
                if (!/^\S+@\S+\.\S+$/.test(email)) {
                  say('Please enter a valid email')
                  return
                }
                setJoined(true)
                say('Subscribed (demo only, nothing was sent)')
              }}
            >
              <label htmlFor="news-email" className="sr-only">
                Email
              </label>
              <input id="news-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-primary" type="submit">
                Join <Icon name="arrow" />
              </button>
            </form>
          )}
        </div>
        <div className="footer-cols">
          <div>
            <h4 className="eyebrow">Shop</h4>
            {CATEGORIES.slice(0, 5).map((c) => (
              <Link key={c.id} to={`/shop?cat=${c.id}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <div>
            <h4 className="eyebrow">&nbsp;</h4>
            {CATEGORIES.slice(5).map((c) => (
              <Link key={c.id} to={`/shop?cat=${c.id}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <div>
            <h4 className="eyebrow">Spectrum</h4>
            {ZONES.map((z) => (
              <Link key={z.id} to={`/collections/${z.id}`}>
                <i style={{ background: z.accent }} /> {z.name}
              </Link>
            ))}
          </div>
          <div>
            <h4 className="eyebrow">LUMA</h4>
            <Link to="/about">Our story</Link>
            <Link to="/mix-lab">Mix Lab</Link>
            <Link to="/contact">Contact</Link>
            <a href="#" onClick={(e) => e.preventDefault()}>
              Instagram <Icon name="arrow-up-right" size={14} />
            </a>
          </div>
        </div>
      </div>

      <div
        className="footer-word display"
        ref={word}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={last ? ({ '--fill': last.colors.accent } as React.CSSProperties) : undefined}
        aria-hidden
      >
        {'LUMA'.split('').map((ch, i) => (
          <span key={i} style={{ '--c': ZONES[i + 1].accent } as React.CSSProperties}>
            {ch}
          </span>
        ))}
      </div>

      {last && (
        <p className="container serif footer-filled" style={{ '--fill': last.colors.accent } as React.CSSProperties}>
          topped up with <b>{last.name}</b>, the last drink you looked at
        </p>
      )}

      <div className="container footer-legal">
        <span>© {new Date().getFullYear()} LUMA Refreshment Co. A demo storefront: fictional brand, no real orders.</span>
        <SoundToggle withLabel />
        <button className="footer-top" onClick={() => scrollToTop(false)}>
          Back to top ↑
        </button>
      </div>
    </footer>
  )
}
