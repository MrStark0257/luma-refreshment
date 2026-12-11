import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { cartCount, useStore } from '../store/useStore'
import { Logo } from './Logo'
import { Icon } from './Icon'
import { SoundToggle } from './Delight'

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/collections/fresh', label: 'Spectrum' },
  { to: '/mix-lab', label: 'Mix Lab' },
  { to: '/about', label: 'Story' },
]

export function Nav() {
  const count = useStore((s) => cartCount(s.cart))
  const bump = useStore((s) => s.bump)
  const openCart = useStore((s) => s.openCart)
  const menuOpen = useStore((s) => s.menuOpen)
  const setMenu = useStore((s) => s.setMenu)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const badge = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)
      setHidden(y > 300 && y > last + 2)
      if (y < last - 2) setHidden(false)
      last = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // badge pop on every add
  useEffect(() => {
    if (!bump || !badge.current) return
    badge.current.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }],
      { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)' },
    )
    setHidden(false)
  }, [bump])

  useEffect(() => setMenu(false), [pathname, setMenu])

  // Escape closes the full-screen menu
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, setMenu])

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''} ${hidden && !menuOpen ? 'is-hidden' : ''} ${menuOpen ? 'is-menu' : ''}`}>
      <div className="nav-inner">
        <Link to="/" className="nav-logo" aria-label="LUMA home">
          <Logo />
        </Link>
        <nav className="nav-links" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-actions">
          <SoundToggle />
          <Link to="/shop" className="nav-icon" aria-label="Search the shop">
            <Icon name="search" />
          </Link>
          <button className="nav-bag" onClick={() => openCart(true)} aria-label={`Open bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon name="bag" />
            <span className="nav-bag-label">Bag</span>
            <span ref={badge} className="nav-badge">
              {count}
            </span>
          </button>
          <button
            className={`nav-burger ${menuOpen ? 'is-open' : ''}`}
            onClick={() => setMenu(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}
