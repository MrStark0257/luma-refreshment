import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartCount, cartTotal, findProduct, useStore } from '../store/useStore'
import { price } from '../lib/format'
import { lockScroll } from '../lib/smoothScroll'
import { VesselArt } from './VesselArt'
import { Icon } from './Icon'

const FREE_SHIPPING = 999

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen)
  const setOpen = useStore((s) => s.openCart)
  const cart = useStore((s) => s.cart)
  const setQty = useStore((s) => s.setQty)
  const remove = useStore((s) => s.remove)
  const navigate = useNavigate()
  const total = cartTotal(cart)
  const count = cartCount(cart)
  const toFree = Math.max(0, FREE_SHIPPING - total)

  useEffect(() => {
    lockScroll(open)
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  return (
    <div className={`drawer ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="drawer-scrim" onClick={() => setOpen(false)} />
      <aside className="drawer-panel" role="dialog" aria-label="Your bag" aria-modal="true">
        <header className="drawer-head">
          <h2 className="display">
            Your bag <sup>{count}</sup>
          </h2>
          <button className="btn btn-ghost btn-round" onClick={() => setOpen(false)} aria-label="Close bag">
            <Icon name="close" />
          </button>
        </header>

        <div className="drawer-ship">
          <div className="drawer-ship-bar">
            <span style={{ width: `${Math.min(100, (total / FREE_SHIPPING) * 100)}%` }} />
          </div>
          <p>
            {toFree > 0 ? (
              <>
                Add <b>{price(toFree)}</b> more for free chilled delivery
              </>
            ) : (
              <>
                <Icon name="check" size={16} /> Free chilled delivery unlocked
              </>
            )}
          </p>
        </div>

        <div className="drawer-body" data-lenis-prevent>
          {cart.length === 0 ? (
            <div className="drawer-empty">
              <p className="serif">Your bag is thirsty.</p>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setOpen(false)
                  navigate('/shop')
                }}
              >
                Browse drinks <Icon name="arrow" />
              </button>
            </div>
          ) : (
            <ul className="drawer-list">
              {cart.map((l) => {
                const p = findProduct(l.id)
                const s = p?.sizes[l.size]
                if (!p || !s) return null
                return (
                  <li key={`${l.id}:${l.size}`} className="drawer-item">
                    <Link
                      to={p.id.startsWith('mix-') ? `/mix-lab?m=${p.id.slice(4)}` : `/product/${p.id}`}
                      onClick={() => setOpen(false)}
                      className="drawer-thumb"
                      style={{ background: p.colors.liquid }}
                    >
                      <VesselArt product={p} bubbles={false} />
                    </Link>
                    <div className="drawer-item-info">
                      <strong>{p.name}</strong>
                      <span className="muted">
                        {s.label} · {s.ml} ml
                      </span>
                      <div className="qty">
                        <button onClick={() => setQty(l.id, l.size, l.qty - 1)} aria-label="Decrease quantity">
                          <Icon name="minus" size={16} />
                        </button>
                        <span>{l.qty}</span>
                        <button onClick={() => setQty(l.id, l.size, l.qty + 1)} aria-label="Increase quantity">
                          <Icon name="plus" size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="drawer-item-end">
                      <strong>{price(s.price * l.qty)}</strong>
                      <button className="drawer-remove" onClick={() => remove(l.id, l.size)} aria-label={`Remove ${p.name}`}>
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <footer className="drawer-foot">
            <div className="drawer-total">
              <span>Subtotal</span>
              <strong className="display">{price(total)}</strong>
            </div>
            <button
              className="btn btn-primary drawer-cta"
              onClick={() => {
                setOpen(false)
                navigate('/checkout')
              }}
            >
              Checkout <Icon name="arrow" />
            </button>
            <p className="drawer-note muted">Demo store · no payment is taken</p>
          </footer>
        )}
      </aside>
    </div>
  )
}
