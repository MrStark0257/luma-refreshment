import { memo, useId, useMemo } from 'react'
import { shotsEnabled, useShot } from '../lib/shots'
import type { Product, Vessel } from '../data/types'
import { inkOn, mix } from '../lib/color'

/* ------------------------------------------------------------------
   2D vessel illustration (SVG). viewBox 0 0 200 400.
   Opaque vessels (cans) show a printed label; clear vessels show the
   liquid, ice and bubbles behind the glass.
------------------------------------------------------------------- */

interface Shape {
  body: string
  opaque: boolean
  /** y of the liquid surface (clear vessels) */
  fill: number
  /** label band */
  label?: { x: number; y: number; w: number; h: number; r: number }
  /** extra parts drawn on top (lids, rims, straws) */
  top?: (c: Colors, id: string) => React.ReactNode
  /** x-extent used for cylinder shading */
  x0: number
  x1: number
  ice?: boolean
}

interface Colors {
  liquid: string
  accent: string
  deep: string
  label: string
}

const metal = (id: string) => `url(#${id}-metal)`

const SHAPES: Record<Vessel, Shape> = {
  can: {
    body: 'M58 58 Q58 42 72 40 L128 40 Q142 42 142 58 L148 78 L148 348 Q148 366 132 370 L68 370 Q52 366 52 348 L52 78 Z',
    opaque: true,
    fill: 60,
    x0: 52,
    x1: 148,
    top: (_c, id) => (
      <g>
        <path d="M58 58 Q58 42 72 40 L128 40 Q142 42 142 58 L148 78 L52 78 Z" fill={metal(id)} />
        <ellipse cx="100" cy="41" rx="28" ry="4" fill="#fff" opacity=".55" />
        <rect x="52" y="352" width="96" height="18" rx="9" fill={metal(id)} />
      </g>
    ),
  },
  slim: {
    body: 'M72 44 Q72 30 84 28 L116 28 Q128 30 128 44 L132 62 L132 360 Q132 376 118 378 L82 378 Q68 376 68 360 L68 62 Z',
    opaque: true,
    fill: 50,
    x0: 68,
    x1: 132,
    top: (_c, id) => (
      <g>
        <path d="M72 44 Q72 30 84 28 L116 28 Q128 30 128 44 L132 62 L68 62 Z" fill={metal(id)} />
        <ellipse cx="100" cy="29" rx="18" ry="3" fill="#fff" opacity=".55" />
        <rect x="68" y="362" width="64" height="16" rx="8" fill={metal(id)} />
      </g>
    ),
  },
  bottle: {
    body: 'M86 22 L114 22 L114 64 Q114 80 130 96 Q150 118 150 150 L150 356 Q150 378 128 378 L72 378 Q50 378 50 356 L50 150 Q50 118 70 96 Q86 80 86 64 Z',
    opaque: false,
    fill: 118,
    label: { x: 50, y: 190, w: 100, h: 120, r: 2 },
    x0: 50,
    x1: 150,
    top: (c) => (
      <g>
        <rect x="82" y="8" width="36" height="28" rx="5" fill={c.deep} />
        <rect x="82" y="30" width="36" height="5" fill="#000" opacity=".18" />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={86 + i * 5.6} y="11" width="2" height="18" fill="#fff" opacity=".18" />
        ))}
      </g>
    ),
  },
  glass: {
    body: 'M50 70 L150 70 L141 366 Q140 382 124 382 L76 382 Q60 382 59 366 Z',
    opaque: false,
    fill: 108,
    ice: true,
    x0: 50,
    x1: 150,
    top: () => <ellipse cx="100" cy="70" rx="50" ry="5" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2" />,
  },
  cup: {
    body: 'M56 120 L144 120 L133 370 Q132 384 118 384 L82 384 Q68 384 67 370 Z',
    opaque: false,
    fill: 150,
    ice: true,
    label: { x: 62, y: 250, w: 76, h: 64, r: 32 },
    x0: 56,
    x1: 144,
    top: (c) => (
      <g>
        <rect x="112" y="18" width="11" height="120" rx="5" transform="rotate(14 118 78)" fill={c.accent} />
        <rect x="112" y="18" width="4" height="120" rx="2" transform="rotate(14 118 78)" fill="#fff" opacity=".35" />
        <path d="M50 122 Q50 78 100 74 Q150 78 150 122 Z" fill="#fff" fillOpacity=".38" stroke="#fff" strokeOpacity=".9" strokeWidth="1.5" />
        <rect x="46" y="114" width="108" height="12" rx="6" fill="#fff" fillOpacity=".85" />
        <path d="M64 116 Q66 92 92 84" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".7" />
      </g>
    ),
  },
  coupe: {
    body: 'M36 120 L164 120 Q162 214 112 232 L104 236 L104 352 L96 352 L96 236 L88 232 Q38 214 36 120 Z',
    opaque: false,
    fill: 140,
    x0: 36,
    x1: 164,
    top: () => (
      <g>
        <ellipse cx="100" cy="120" rx="64" ry="7" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="2" />
        <ellipse cx="100" cy="360" rx="46" ry="9" fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="1.5" />
        <rect x="96" y="232" width="8" height="124" fill="#fff" fillOpacity=".55" />
      </g>
    ),
  },
  jar: {
    body: 'M60 92 L140 92 Q150 100 150 116 L150 360 Q150 380 130 380 L70 380 Q50 380 50 360 L50 116 Q50 100 60 92 Z',
    opaque: false,
    fill: 132,
    ice: true,
    label: { x: 66, y: 240, w: 68, h: 68, r: 34 },
    x0: 50,
    x1: 150,
    top: (c, id) => (
      <g>
        <rect x="56" y="66" width="88" height="30" rx="6" fill={metal(id)} />
        {Array.from({ length: 4 }, (_, i) => (
          <rect key={i} x="56" y={70 + i * 6} width="88" height="1.5" fill="#000" opacity=".12" />
        ))}
        <rect x="86" y="10" width="10" height="110" rx="5" transform="rotate(-10 91 70)" fill={c.accent} />
        <rect x="86" y="10" width="3.5" height="110" rx="2" transform="rotate(-10 91 70)" fill="#fff" opacity=".4" />
      </g>
    ),
  },
}

/* Simple wave path for the liquid surface */
function wave(y: number, x0: number, x1: number, amp = 3) {
  const w = x1 - x0
  let d = `M${x0 - 10} ${y}`
  const n = 6
  for (let i = 0; i < n; i++) {
    const xa = x0 - 10 + ((w + 20) / n) * (i + 0.5)
    const xb = x0 - 10 + ((w + 20) / n) * (i + 1)
    d += ` Q${xa} ${y + (i % 2 ? amp : -amp)} ${xb} ${y}`
  }
  return d + ` L${x1 + 10} 400 L${x0 - 10} 400 Z`
}

/* Deterministic pseudo-random so SSR/CSR and re-renders look the same */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export interface VesselArtProps {
  product: Pick<Product, 'id' | 'name' | 'vessel' | 'colors' | 'fizz'>
  /** 0..1 liquid level multiplier (1 = normal fill) */
  level?: number
  bubbles?: boolean
  className?: string
  style?: React.CSSProperties
  title?: string
}

function VesselArtImpl({ product, level = 1, bubbles = true, className, style, title }: VesselArtProps) {
  // a photo of the real 3D product replaces the drawing once it's ready
  const shot = useShot(product.id, level === 1 && shotsEnabled())
  const uid = useId().replace(/[:«»]/g, '')
  const id = `v${uid}`
  const shape = SHAPES[product.vessel]
  const c = product.colors

  const bubbleDots = useMemo(() => {
    if (!bubbles || product.fizz <= 0 || shape.opaque) return []
    const r = rng(product.id.length * 977 + product.id.charCodeAt(0))
    const n = Math.round(8 + product.fizz * 14)
    return Array.from({ length: n }, () => ({
      x: shape.x0 + 14 + r() * (shape.x1 - shape.x0 - 28),
      y: 360 - r() * 30,
      r: 0.8 + r() * 2.2,
      dur: 2.2 + r() * 3,
      delay: -r() * 5,
      dx: (r() - 0.5) * 8,
    }))
  }, [bubbles, product.fizz, product.id, shape])

  const surfaceY = 400 - (400 - shape.fill) * Math.max(0, Math.min(1, level))
  const deepLiquid = mix(c.liquid, c.deep, 0.35)
  const labelInk = inkOn(c.label)

  if (shot && level === 1) {
    return <img src={shot} className={`vshot ${className ?? ''}`} style={style} alt={title ?? product.name} draggable={false} width={300} height={400} />
  }

  return (
    <svg viewBox="0 0 200 400" className={className} style={style} role="img" aria-label={title ?? product.name}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={shape.body} />
        </clipPath>
        {/* cylinder shading: dark edges, soft highlight */}
        <linearGradient id={`${id}-shade`} x1={shape.x0} x2={shape.x1} y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" stopOpacity=".38" />
          <stop offset=".12" stopColor="#000" stopOpacity=".06" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".05" />
          <stop offset=".72" stopColor="#000" stopOpacity="0" />
          <stop offset=".9" stopColor="#000" stopOpacity=".22" />
          <stop offset="1" stopColor="#000" stopOpacity=".45" />
        </linearGradient>
        <linearGradient id={`${id}-liq`} x1="0" x2="0" y1={shape.fill} y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={c.liquid} />
          <stop offset="1" stopColor={deepLiquid} />
        </linearGradient>
        <linearGradient id={`${id}-can`} x1="0" x2="0" y1="60" y2="370" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={c.accent} />
          <stop offset="1" stopColor={mix(c.accent, c.deep, 0.55)} />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d8794" />
          <stop offset=".25" stopColor="#f4f6f8" />
          <stop offset=".45" stopColor="#aab3bd" />
          <stop offset=".7" stopColor="#e3e7eb" />
          <stop offset="1" stopColor="#6c7581" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx=".5" cy=".55" r=".5">
          <stop offset="0" stopColor={c.liquid} stopOpacity=".55" />
          <stop offset="1" stopColor={c.liquid} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft floor shadow */}
      <ellipse cx="100" cy="388" rx={(shape.x1 - shape.x0) * 0.52} ry="7" fill="#0b1220" opacity=".18" />

      <g clipPath={`url(#${id}-clip)`}>
        {shape.opaque ? (
          <>
            <rect x="0" y="0" width="200" height="400" fill={`url(#${id}-can)`} />
            {/* printed motif: diagonal liquid ribbon */}
            <path
              d={`M${shape.x0 - 10} 250 C ${shape.x0 + 30} 200, ${shape.x1 - 30} 300, ${shape.x1 + 10} 230 L ${shape.x1 + 10} 400 L ${shape.x0 - 10} 400 Z`}
              fill={c.liquid}
              opacity=".9"
            />
            <path
              d={`M${shape.x0 - 10} 272 C ${shape.x0 + 30} 222, ${shape.x1 - 30} 322, ${shape.x1 + 10} 252`}
              fill="none"
              stroke={c.label}
              strokeWidth="3"
              opacity=".8"
            />
            {/* bubble dots print */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={i} cx={shape.x0 + 14 + ((i * 37) % (shape.x1 - shape.x0 - 24))} cy={300 + ((i * 23) % 50)} r={2 + (i % 3)} fill={c.label} opacity=".55" />
            ))}
            <text
              x="100"
              y="116"
              textAnchor="middle"
              fontFamily="var(--font-sans)"
              fontWeight="800"
              fontSize="9"
              letterSpacing="4"
              fill={c.label}
              opacity=".9"
            >
              LUMA
            </text>
            <text
              x="100"
              y="170"
              textAnchor="middle"
              fontFamily="var(--font-display)"
              fontWeight="800"
              fontSize="26"
              fill={c.label}
              textLength={Math.min((shape.x1 - shape.x0) * 0.8, product.name.length * 15)}
              lengthAdjust="spacingAndGlyphs"
            >
              {product.name.toUpperCase().split(' ')[0]}
            </text>
            {product.name.includes(' ') && (
              <text
                x="100"
                y="196"
                textAnchor="middle"
                fontFamily="var(--font-serif)"
                fontStyle="italic"
                fontSize="20"
                fill={c.label}
              >
                {product.name.split(' ').slice(1).join(' ').toLowerCase()}
              </text>
            )}
          </>
        ) : (
          <>
            {/* glass tint */}
            <rect x="0" y="0" width="200" height="400" fill="#fff" opacity=".42" />
            <rect x="0" y="0" width="200" height="400" fill={c.liquid} opacity=".12" />
            {/* liquid */}
            <path d={wave(surfaceY, shape.x0, shape.x1, 2.5)} fill={`url(#${id}-liq)`} />
            <path d={wave(surfaceY + 1, shape.x0, shape.x1, 2.5)} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
            <ellipse cx="100" cy="300" rx="70" ry="90" fill={`url(#${id}-glow)`} />
            {/* ice cubes */}
            {shape.ice && level > 0.2 && (
              <g opacity=".85">
                <rect x="70" y={surfaceY - 6} width="30" height="28" rx="6" transform={`rotate(-14 85 ${surfaceY + 8})`} fill="#fff" fillOpacity=".5" stroke="#fff" strokeWidth="1.5" />
                <rect x="102" y={surfaceY + 2} width="26" height="24" rx="5" transform={`rotate(18 115 ${surfaceY + 14})`} fill="#fff" fillOpacity=".38" stroke="#fff" strokeWidth="1.5" />
                <rect x="84" y={surfaceY + 34} width="24" height="22" rx="5" transform={`rotate(8 96 ${surfaceY + 45})`} fill="#fff" fillOpacity=".25" stroke="#fff" strokeOpacity=".7" />
              </g>
            )}
            {/* bubbles */}
            {bubbleDots.map((b, i) => (
              <circle
                key={i}
                cx={b.x}
                cy={b.y}
                r={b.r}
                fill="#fff"
                opacity=".8"
                style={
                  {
                    animation: `rise ${b.dur}s linear ${b.delay}s infinite`,
                    '--h': `${b.y - surfaceY}px`,
                    '--dx': `${b.dx}px`,
                    '--o': 0.85,
                    transformBox: 'fill-box',
                  } as React.CSSProperties
                }
              />
            ))}
            {/* label */}
            {shape.label && (
              <g>
                <rect {...shape.label} rx={shape.label.r} fill={c.label} />
                <rect x={shape.label.x} y={shape.label.y + 6} width={shape.label.w} height="2" fill={c.accent} />
                <rect x={shape.label.x} y={shape.label.y + shape.label.h - 8} width={shape.label.w} height="2" fill={c.accent} />
                <text
                  x="100"
                  y={shape.label.y + shape.label.h * 0.34}
                  textAnchor="middle"
                  fontFamily="var(--font-sans)"
                  fontWeight="800"
                  fontSize="7"
                  letterSpacing="3"
                  fill={c.accent}
                >
                  LUMA
                </text>
                <text
                  x="100"
                  y={shape.label.y + shape.label.h * 0.62}
                  textAnchor="middle"
                  fontFamily="var(--font-display)"
                  fontWeight="800"
                  fontSize={shape.label.w > 90 ? 17 : 12}
                  fill={labelInk === '#ffffff' ? '#fff' : c.deep}
                  textLength={Math.min(shape.label.w * 0.82, product.name.split(' ')[0].length * (shape.label.w > 90 ? 12 : 9))}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {product.name.split(' ')[0].toUpperCase()}
                </text>
                {shape.label.w > 90 && product.name.includes(' ') && (
                  <text
                    x="100"
                    y={shape.label.y + shape.label.h * 0.84}
                    textAnchor="middle"
                    fontFamily="var(--font-serif)"
                    fontStyle="italic"
                    fontSize="15"
                    fill={c.deep}
                  >
                    {product.name.split(' ').slice(1).join(' ').toLowerCase()}
                  </text>
                )}
              </g>
            )}
          </>
        )}
        {/* cylinder shading over everything */}
        <rect x="0" y="0" width="200" height="400" fill={`url(#${id}-shade)`} style={{ mixBlendMode: 'soft-light' }} />
        <rect x="0" y="0" width="200" height="400" fill={`url(#${id}-shade)`} opacity=".35" />
      </g>

      {/* outline for clear vessels */}
      {!shape.opaque && <path d={shape.body} fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="2" />}
      {!shape.opaque && <path d={shape.body} fill="none" stroke="#0b1220" strokeOpacity=".1" strokeWidth="1" />}
      {shape.top?.(c, id)}
      {/* specular streak */}
      <path
        d={`M${shape.x0 + (shape.x1 - shape.x0) * 0.2} ${shape.opaque ? 92 : shape.fill + 10} L${shape.x0 + (shape.x1 - shape.x0) * 0.2} 340`}
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".45"
      />
    </svg>
  )
}

export const VesselArt = memo(VesselArtImpl)
