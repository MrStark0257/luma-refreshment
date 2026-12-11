import { useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { useTheme } from '../lib/useTheme'
import { useStore } from '../store/useStore'
import { Icon } from '../components/Icon'

const FAQ = [
  ['Is this a real shop?', 'No. LUMA is a demo storefront. Nothing is charged, shipped or sent anywhere; your bag and favourites live only in this browser.'],
  ['How long do the drinks keep?', 'Cold-pressed juices are best within 5 days, teas and coffees within 10, cans and sparkling water for months. Keep everything at 4°C.'],
  ['Where do you deliver?', 'In this story: Bengaluru, Mumbai, Delhi NCR and Pune, in insulated boxes with ice packs. Free over ₹999.'],
  ['Can I return the bottles?', 'Yes. Hand empties back to the courier on your next delivery and we credit ₹10 per glass bottle.'],
  ['Do you cater events?', 'We do bar set-ups for weddings, offices and launches, from 50 to 2,000 guests. Pick “Events” in the form.'],
  ['Are the drinks vegan?', 'Almost all of them. The few with dairy (lassi, iced latte) say so on the label, and oat milk swaps are free.'],
]

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="container faq" aria-label="Frequently asked questions">
      <div className="shead">
        <div>
          <p className="eyebrow muted">Good questions</p>
          <h2 className="display">
            Quick <span className="serif">answers</span>
          </h2>
        </div>
      </div>
      <div className="faq-list">
        {FAQ.map(([q, a], k) => (
          <div key={q} className={`faq-item ${open === k ? 'is-open' : ''}`}>
            <button aria-expanded={open === k} onClick={() => setOpen(open === k ? -1 : k)}>
              <span>{q}</span>
              <Icon name="plus" />
            </button>
            <div className="faq-a">
              <p className="muted">{a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Stylised map: no map service, just SVG. */
function MapCard() {
  return (
    <div className="map-card" aria-label="Studio location, Indiranagar, Bengaluru (illustration)">
      <svg viewBox="0 0 400 240" role="img" aria-hidden>
        <rect width="400" height="240" fill="#eef6f1" />
        <path d="M-10 170 C80 150 120 200 210 180 S340 120 420 140" stroke="#bfe3f0" strokeWidth="26" fill="none" />
        {[40, 110, 180, 250, 320].map((x) => (
          <path key={x} d={`M${x} -10 L${x + 30} 250`} stroke="#fff" strokeWidth="9" />
        ))}
        {[50, 120, 200].map((y) => (
          <path key={y} d={`M-10 ${y} L410 ${y - 20}`} stroke="#fff" strokeWidth="9" />
        ))}
        <path d="M-10 92 L410 72" stroke="#ffd98a" strokeWidth="12" />
        <circle cx="262" cy="60" r="30" fill="#c9ecd5" />
        <circle cx="70" cy="200" r="22" fill="#c9ecd5" />
      </svg>
      <span className="map-pin">
        <i />
      </span>
      <span className="map-label glass">
        <strong>LUMA Cold Room</strong>
        <small>12th Main, Indiranagar</small>
      </span>
    </div>
  )
}

export default function Contact() {
  usePageTitle('Contact')
  useTheme('#3fbf6a', '#0f3d1d', '#d9f7c3')
  const say = useStore((s) => s.say)
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState<Record<string, string>>({})

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const next: Record<string, string> = {}
    if (!String(f.get('name')).trim()) next.name = 'Tell us your name'
    if (!/^\S+@\S+\.\S+$/.test(String(f.get('email')))) next.email = 'Enter a valid email'
    if (String(f.get('message')).trim().length < 10) next.message = 'A few more words, please'
    setErr(next)
    if (Object.keys(next).length) return
    setSent(true)
    say('Message received (demo only, nothing was sent)')
  }

  return (
    <>
    <section className="container contact">
      <div>
        <p className="eyebrow muted">Say hello</p>
        <h1 className="display simple-title">
          Let’s <span className="serif">talk drinks</span>
        </h1>
        <p className="simple-lead">Wholesale, events, collaborations or just a flavour idea. We read everything.</p>
        <ul className="contact-list">
          <li>
            <span className="eyebrow muted">Studio</span>The Cold Room, Indiranagar, Bengaluru
          </li>
          <li>
            <span className="eyebrow muted">Hours</span>Mon–Sat · 9 am – 7 pm
          </li>
          <li>
            <span className="eyebrow muted">Email</span>hello@luma.example
          </li>
        </ul>
        <MapCard />
      </div>
      <div className="contact-card glass">
        {sent ? (
          <div className="contact-sent">
            <span className="contact-check">
              <Icon name="check" size={32} />
            </span>
            <h2 className="display">Thanks!</h2>
            <p className="muted">This is a demo site, so your message stayed in your browser.</p>
            <button className="btn btn-ghost" onClick={() => setSent(false)}>
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="contact-form">
            <div className="field">
              <label htmlFor="c-name">Name</label>
              <input id="c-name" name="name" autoComplete="name" />
              {err.name && <span className="err">{err.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-email">Email</label>
              <input id="c-email" name="email" type="email" autoComplete="email" />
              {err.email && <span className="err">{err.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic" name="topic" defaultValue="General">
                <option>General</option>
                <option>Wholesale</option>
                <option>Events</option>
                <option>Press</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-msg">Message</label>
              <textarea id="c-msg" name="message" />
              {err.message && <span className="err">{err.message}</span>}
            </div>
            <button className="btn btn-primary" type="submit">
              Send message <Icon name="arrow" />
            </button>
          </form>
        )}
      </div>
    </section>
    <Faq />
    </>
  )
}
