import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { NAV_LINKS } from './Nav'
import { lockScroll } from '../lib/smoothScroll'
import { pad2 } from '../lib/format'

export function MobileMenu() {
  const open = useStore((s) => s.menuOpen)
  useEffect(() => {
    lockScroll(open)
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])
  return (
    <div className={`mmenu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <nav className="mmenu-list" aria-label="Mobile">
        {NAV_LINKS.map((l, i) => (
          <NavLink key={l.to} to={l.to} end={l.end} className="mmenu-item" style={{ '--i': i } as React.CSSProperties} tabIndex={open ? 0 : -1}>
            <span className="mmenu-n">{pad2(i + 1)}</span>
            <span className="display">{l.label}</span>
          </NavLink>
        ))}
      </nav>
      <p className="mmenu-foot serif">a spectrum of refreshment</p>
    </div>
  )
}
