import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { usePageTitle } from '../lib/usePageTitle'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { BASES, DEFAULT_MIX, FLAVOURS, GLASSES, ICE, MAX_FLAVOURS, SIZES, SWEET, decodeMix, encodeMix, mixProduct, mixStats, randomMix, type Mix } from '../data/mix'
import { price } from '../lib/format'
import { mix as mixColor } from '../lib/color'
import { hasWebGL, isMobileView } from '../lib/webgl'
import { VesselArt } from '../components/VesselArt'
import { GarnishArt } from '../components/GarnishArt'
import { Icon } from '../components/Icon'
import { playBloop, playFizz, playPour } from '../lib/sound'

const MixScene = lazy(() => import('../three/MixScene'))

function Step({ n, title, aside, children }: { n: number; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset className="lab-step">
      <legend>
        <span className="lab-n">{String(n).padStart(2, '0')}</span>
        {title}
        {aside && <span className="lab-aside">{aside}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

function Segmented({ options, value, onChange, label }: { options: readonly string[]; value: number; onChange: (i: number) => void; label: string }) {
  return (
    <div className="lab-seg" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': value } as React.CSSProperties}>
      <span className="lab-seg-pill" aria-hidden />
      {options.map((o, i) => (
        <button key={o} role="radio" aria-checked={i === value} className={i === value ? 'is-on' : ''} onClick={() => onChange(i)}>
          {o}
        </button>
      ))}
    </div>
  )
}

export default function MixLab() {
  usePageTitle('Mix Lab')
  const [params, setParams] = useSearchParams()
  const [m, setM] = useState<Mix>(() => decodeMix(params.get('m')) ?? DEFAULT_MIX)
  const [size, setSize] = useState(0)
  const [pourKey, setPourKey] = useState(0)
  const [webgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  const [mobile] = useState(isMobileView)
  const add = useStore((s) => s.add)
  const say = useStore((s) => s.say)
  const setTheme = useStore((s) => s.setTheme)

  const product = useMemo(() => mixProduct(m), [m])
  const stats = mixStats(m, size)
  const code = encodeMix(m)
  const c = product.colors

  // keep the URL shareable
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      if (!params.get('m')) return
    }
    setParams({ m: code }, { replace: true })
  }, [code]) // eslint-disable-line react-hooks/exhaustive-deps

  // a different mix link opened while already here (e.g. from the bag)
  const urlCode = params.get('m')
  useEffect(() => {
    if (!urlCode || urlCode === code) return
    const next = decodeMix(urlCode)
    if (next) {
      setM(next)
      setPourKey((k) => k + 1)
    }
  }, [urlCode]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setTheme({ accent: c.accent, deep: c.deep, liquid: c.liquid, glow: mixColor(c.liquid, '#fff', 0.4) })
  }, [c.accent, c.deep, c.liquid, setTheme])

  const set = (patch: Partial<Mix>) => setM((x) => ({ ...x, ...patch }))
  // side effects (sound, toast) stay outside the state updater, which React may run twice
  const toggleFlavour = (i: number) => {
    if (m.flavours.includes(i)) {
      playBloop(-5)
      setM((x) => ({ ...x, flavours: x.flavours.filter((f) => f !== i) }))
      return
    }
    if (m.flavours.length >= MAX_FLAVOURS) {
      say(`Up to ${MAX_FLAVOURS} flavours. Remove one first.`)
      return
    }
    playBloop((i % 8) - 2) // each flavour drops at its own pitch
    setM((x) => (x.flavours.includes(i) || x.flavours.length >= MAX_FLAVOURS ? x : { ...x, flavours: [...x.flavours, i] }))
  }

  const share = async () => {
    const url = `${location.origin}${location.pathname}#/mix-lab?m=${code}`
    try {
      await navigator.clipboard.writeText(url)
      say('Link copied. Share your mix!')
    } catch {
      say('Copy this page address to share your mix')
    }
  }

  return (
    <div className="lab" style={{ '--c': c.liquid, '--a': c.accent, '--d': c.deep } as React.CSSProperties}>
      <div className="lab-stage">
        <div className="lab-glow" />
        <div className="lab-big display" aria-hidden>
          Mix
        </div>
        {webgl ? (
          <Suspense fallback={null}>
            <MixScene
              product={product}
              flavours={m.flavours.map((i) => FLAVOURS[i].id)}
              ice={[0, 2, 4][m.ice]}
              pourKey={pourKey}
              mobile={mobile}
              onReady={() => setReady(true)}
            />
          </Suspense>
        ) : null}
        {(!webgl || !ready) && <VesselArt product={product} className="lab-poster" />}
        <div className="lab-tag glass">
          <span className="eyebrow muted">Your mix</span>
          <strong className="display" key={product.name}>
            {product.name}
          </strong>
          <span className="lab-stats">
            <span>{stats.kcal} kcal</span>
            <span>{stats.sugar} g sugar</span>
            <span>{stats.caffeine ? `${stats.caffeine} mg caffeine` : 'No caffeine'}</span>
          </span>
        </div>
        {webgl && <span className="lab-drag eyebrow">Drag to turn</span>}
      </div>

      <div className="lab-panel">
        <header className="lab-head">
          <p className="eyebrow muted">(05) Mix Lab</p>
          <h1 className="display">
            Mix your <span className="serif">own pour.</span>
          </h1>
          <p className="muted">Pick a base, drop in up to three flavours, and we'll bottle it fresh. Every change shows up in the glass.</p>
          <button className="btn btn-ghost lab-random" onClick={() => (setM(randomMix()), setPourKey((k) => k + 1))}>
            <Icon name="sparkle" /> Surprise me
          </button>
        </header>

        <Step n={1} title="Base">
          <div className="lab-bases">
            {BASES.map((b, i) => (
              <button
                key={b.id}
                className={`lab-base ${i === m.base ? 'is-on' : ''}`}
                aria-pressed={i === m.base}
                onClick={() => {
                  if (i === m.base) return
                  if (BASES[i].fizz > 0) playFizz(0.7)
                  else playPour()
                  set({ base: i })
                  setPourKey((k) => k + 1)
                }}
                style={{ '--b': b.color } as React.CSSProperties}
              >
                <i />
                <strong>{b.name}</strong>
                <span>{b.note}</span>
              </button>
            ))}
          </div>
        </Step>

        <Step n={2} title="Flavours" aside={`${m.flavours.length}/${MAX_FLAVOURS}`}>
          <div className="lab-flavours">
            {FLAVOURS.map((f, i) => {
              const on = m.flavours.includes(i)
              return (
                <button
                  key={f.id}
                  className={`lab-fl ${on ? 'is-on' : ''}`}
                  aria-pressed={on}
                  onClick={() => toggleFlavour(i)}
                  style={{ '--f': f.color } as React.CSSProperties}
                >
                  <GarnishArt kind={f.id} className="lab-fl-art" />
                  <span>{f.name}</span>
                </button>
              )
            })}
          </div>
        </Step>

        <div className="lab-row">
          <Step n={3} title="Sweetness">
            <Segmented label="Sweetness" options={SWEET} value={m.sweet} onChange={(sweet) => set({ sweet })} />
          </Step>
          <Step n={4} title="Ice">
            <Segmented label="Ice" options={ICE} value={m.ice} onChange={(ice) => set({ ice })} />
          </Step>
        </div>
        <div className="lab-row">
          <Step n={5} title="Glass">
            <Segmented
              label="Glass"
              options={GLASSES.map((g) => g.name)}
              value={m.glass}
              onChange={(glass) => {
                set({ glass })
                setPourKey((k) => k + 1)
              }}
            />
          </Step>
          <Step n={6} title="Size">
            <Segmented label="Size" options={SIZES.map((s) => `${s.ml} ml`)} value={size} onChange={setSize} />
          </Step>
        </div>

        <div className="lab-sum glass">
          <div className="lab-sum-info">
            <strong>{product.name}</strong>
            <span className="muted">{product.description}</span>
          </div>
          <div className="lab-sum-act">
            <strong className="display lab-price">{price(product.sizes[size].price)}</strong>
            <button className="btn btn-primary" onClick={() => add(product.id, size)}>
              Add to bag <Icon name="bag" />
            </button>
            <button className="btn btn-ghost btn-round" onClick={share} aria-label="Copy a link to this mix">
              <Icon name="share" />
            </button>
          </div>
        </div>
        <p className="lab-note muted">Demo store: mixes are saved in your browser and in the share link, nowhere else.</p>
      </div>
    </div>
  )
}
