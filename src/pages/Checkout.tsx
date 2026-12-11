import { useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { Link } from 'react-router-dom'
import { cartTotal, findProduct, useStore } from '../store/useStore'
import { useTheme } from '../lib/useTheme'
import { price } from '../lib/format'
import { Icon } from '../components/Icon'
import { scrollToTop } from '../lib/smoothScroll'

/** Demo checkout: collects nothing sensitive, takes no payment. */
export default function Checkout() {
  usePageTitle('Checkout')
  useTheme('#19c2a0', '#0c5c52', '#bff3e6')
  const cart = useStore((s) => s.cart)
  const clear = useStore((s) => s.clear)
  const [done, setDone] = useState<null | { n: string; total: number }>(null)
  const total = cartTotal(cart)
  const ship = total >= 999 || total === 0 ? 0 : 79

  if (done)
    return (
      <section className="container simple-page">
        <span className="contact-check">
          <Icon name="check" size={32} />
        </span>
        <h1 className="display simple-title">
          Order <span className="serif">poured!</span>
        </h1>
        <p className="simple-lead">
          Demo order <b>#{done.n}</b> for {price(done.total)}. Nothing was charged and nothing will ship: this is a showcase store.
        </p>
        <Link to="/shop" className="btn btn-primary">
          Keep exploring <Icon name="arrow" />
        </Link>
      </section>
    )

  if (!cart.length)
    return (
      <section className="container simple-page">
        <h1 className="display simple-title">
          Your bag is <span className="serif">empty</span>
        </h1>
        <Link to="/shop" className="btn btn-primary">
          Browse drinks <Icon name="arrow" />
        </Link>
      </section>
    )

  return (
    <section className="container checkout">
      <div>
        <p className="eyebrow muted">Demo checkout</p>
        <h1 className="display simple-title">Almost there</h1>
        <form
          className="contact-form"
          onSubmit={(e) => {
            e.preventDefault()
            setDone({ n: String(Math.floor(100000 + Math.random() * 899999)), total: total + ship })
            clear()
            scrollToTop(false)
          }}
        >
          <div className="field">
            <label htmlFor="k-name">Full name</label>
            <input id="k-name" required autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="k-addr">Delivery address</label>
            <input id="k-addr" required autoComplete="street-address" />
          </div>
          <div className="checkout-row">
            <div className="field">
              <label htmlFor="k-city">City</label>
              <input id="k-city" required autoComplete="address-level2" />
            </div>
            <div className="field">
              <label htmlFor="k-pin">PIN code</label>
              <input id="k-pin" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="postal-code" />
            </div>
          </div>
          <div className="checkout-note">
            <Icon name="drop" /> No payment step: this is a demo store. Placing the order just shows a confirmation.
          </div>
          <button className="btn btn-primary" type="submit">
            Place demo order · {price(total + ship)}
          </button>
        </form>
      </div>
      <aside className="checkout-sum glass">
        <h2 className="eyebrow">Summary</h2>
        <ul>
          {cart.map((l) => {
            const p = findProduct(l.id)
            const s = p?.sizes[l.size]
            if (!p || !s) return null
            return (
              <li key={`${l.id}:${l.size}`}>
                <span>
                  {l.qty} × {p.name} <small className="muted">({s.ml} ml)</small>
                </span>
                <span>{price(s.price * l.qty)}</span>
              </li>
            )
          })}
        </ul>
        <div className="checkout-line">
          <span>Chilled delivery</span>
          <span>{ship ? price(ship) : 'Free'}</span>
        </div>
        <div className="checkout-line checkout-total">
          <span>Total</span>
          <strong className="display">{price(total + ship)}</strong>
        </div>
      </aside>
    </section>
  )
}
