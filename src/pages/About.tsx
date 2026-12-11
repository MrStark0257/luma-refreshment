import { useEffect, useRef } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { Link } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PRODUCTS, ZONES, productById } from '../data/catalog'
import { useTheme } from '../lib/useTheme'
import { useReveal } from '../lib/useReveal'
import { VesselArt } from '../components/VesselArt'
import { GarnishArt } from '../components/GarnishArt'
import { Icon } from '../components/Icon'

const VALUES = [
  ['Real ingredients', 'Whole fruit, whole-leaf tea, single-origin beans. If we can’t name it, it isn’t in the bottle.'],
  ['Small batches', 'Pressed, steeped and brewed in runs of a few hundred, so everything ships within days.'],
  ['Cold all the way', 'From our cold room to your door at 4°C. Freshness is a temperature.'],
  ['Kind packaging', 'Infinitely recyclable aluminium and glass. Return any LUMA bottle for a deposit.'],
]

const STEPS = [
  { t: 'Source', d: 'Mangoes from Ratnagiri, oranges from Nagpur, tea from Darjeeling. We buy direct, in season.', g: 'mango' as const, id: 'mango-lassi-glow' },
  { t: 'Press & steep', d: 'Fruit is cold-pressed the morning it lands. Teas steep for twelve hours. Coffee drips overnight.', g: 'orange' as const, id: 'sunrise-orange' },
  { t: 'Chill', d: 'Every batch drops to 4°C within the hour and stays there. No heat, no shortcuts.', g: 'ice' as const, id: 'glacier-spark' },
  { t: 'Deliver', d: 'Insulated boxes, ice packs, same-week delivery. Then the empties come back to us.', g: 'mint' as const, id: 'virgin-mojito' },
]

const STATS = [
  ['31', 'drinks across six moods'],
  ['4°C', 'from press to doorstep'],
  ['12 h', 'cold-steep for every tea'],
  ['0', 'artificial preservatives'],
]

export default function About() {
  usePageTitle('Our story')
  useTheme('#19b8c9', '#0b4f5c', '#d9f6f8')
  useReveal()
  const line = useRef<HTMLSpanElement>(null)
  const steps = useRef<HTMLOListElement>(null)

  // the process line fills as you scroll through it
  useEffect(() => {
    if (!steps.current) return
    const t = ScrollTrigger.create({
      trigger: steps.current,
      start: 'top 70%',
      end: 'bottom 60%',
      onUpdate: (s) => line.current && (line.current.style.transform = `scaleY(${s.progress})`),
    })
    return () => t.kill()
  }, [])

  return (
    <div className="about">
      <section className="container simple-page about-hero">
        <p className="eyebrow muted">Our story</p>
        <h1 className="display simple-title" data-reveal>
          We bottle <span className="serif">the feeling</span> of the first cold sip.
        </h1>
        <p className="simple-lead" data-reveal>
          LUMA started with one question: why do most drinks taste of the factory and not the fruit? So we built a small kitchen, a big cold room and
          a spectrum of drinks for every mood, from calm to charged.
        </p>
      </section>

      <div className="about-spectrum" aria-hidden>
        {ZONES.map((z) => (
          <span key={z.id} style={{ background: `linear-gradient(180deg, ${z.wash[1]}, ${z.accent})` }}>
            <b>{z.name}</b>
          </span>
        ))}
      </div>

      <section className="container about-stats">
        {STATS.map(([n, t], k) => (
          <div key={t} data-reveal style={{ '--d': `${k * 0.07}s` } as React.CSSProperties}>
            <strong className="display">{n}</strong>
            <span>{t}</span>
          </div>
        ))}
      </section>

      <section className="container about-process">
        <div className="shead" data-reveal>
          <div>
            <p className="eyebrow muted">How a LUMA is made</p>
            <h2 className="display">
              Field to <span className="serif">fridge</span>
            </h2>
          </div>
          <p className="muted">Four steps, no warehouse in between. Most drinks reach you within five days of being made.</p>
        </div>
        <ol className="about-steps" ref={steps}>
          <span className="about-line" aria-hidden>
            <span ref={line} />
          </span>
          {STEPS.map((s, k) => {
            const p = productById[s.id]
            return (
              <li key={s.t} data-reveal style={{ '--c': p.colors.liquid, '--a': p.colors.accent } as React.CSSProperties}>
                <span className="about-dot" aria-hidden />
                <div className="about-step-copy">
                  <span className="eyebrow muted">Step {k + 1}</span>
                  <h3 className="display">{s.t}</h3>
                  <p className="muted">{s.d}</p>
                </div>
                <div className="about-step-art" aria-hidden>
                  <GarnishArt kind={s.g} className="about-step-g" />
                  <VesselArt product={p} className="about-step-v" />
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="container about-values">
        {VALUES.map(([t, d], k) => (
          <div key={t} className="about-value" data-reveal style={{ '--d': `${k * 0.07}s` } as React.CSSProperties}>
            <span className="about-n display">0{k + 1}</span>
            <h3>{t}</h3>
            <p className="muted">{d}</p>
          </div>
        ))}
      </section>

      <section className="about-quote" data-reveal>
        <div className="container">
          <p className="serif">“A drink should taste like where it came from, and feel like where you’re going.”</p>
          <span className="eyebrow">The LUMA kitchen</span>
        </div>
        <div className="about-quote-row" aria-hidden>
          {PRODUCTS.filter((p) => p.featured)
            .slice(0, 6)
            .map((p) => (
              <VesselArt key={p.id} product={p} bubbles={false} />
            ))}
        </div>
      </section>

      <section className="container simple-page about-cta">
        <h2 className="display">
          Find your <span className="serif">mood</span>
        </h2>
        <div className="about-cta-row">
          <Link to="/shop" className="btn btn-primary">
            Taste the spectrum <Icon name="arrow" />
          </Link>
          <Link to="/mix-lab" className="btn btn-ghost">
            Mix your own
          </Link>
        </div>
      </section>
    </div>
  )
}
