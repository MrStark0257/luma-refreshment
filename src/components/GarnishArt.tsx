import { memo } from 'react'
import type { Garnish } from '../data/types'

/* Small hand-drawn style garnish illustrations (viewBox 0 0 100 100). */

const citrus = (rind: string, flesh: string, pith = '#fffbe8') => (
  <g>
    <circle cx="50" cy="50" r="44" fill={rind} />
    <circle cx="50" cy="50" r="38" fill={pith} />
    <circle cx="50" cy="50" r="34" fill={flesh} />
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2
      return (
        <line
          key={i}
          x1="50"
          y1="50"
          x2={50 + Math.cos(a) * 34}
          y2={50 + Math.sin(a) * 34}
          stroke={pith}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )
    })}
    <circle cx="50" cy="50" r="4" fill={pith} />
    <ellipse cx="36" cy="32" rx="10" ry="5" fill="#fff" opacity=".45" transform="rotate(-35 36 32)" />
  </g>
)

const leaf = (c: string, vein = '#ffffff') => (
  <g>
    <path d="M50 6 C 84 26, 84 70, 50 94 C 16 70, 16 26, 50 6 Z" fill={c} />
    <path d="M50 12 L50 90" stroke={vein} strokeOpacity=".5" strokeWidth="2" />
    {[26, 40, 54, 68].map((y) => (
      <g key={y} stroke={vein} strokeOpacity=".4" strokeWidth="1.6" fill="none">
        <path d={`M50 ${y} Q 60 ${y - 4} 68 ${y - 10}`} />
        <path d={`M50 ${y} Q 40 ${y - 4} 32 ${y - 10}`} />
      </g>
    ))}
  </g>
)

const ART: Record<Garnish, React.ReactNode> = {
  lemon: citrus('#f5cf1b', '#ffe86b'),
  lime: citrus('#4aa82a', '#b9e86a', '#f2fbdc'),
  orange: citrus('#ff8a00', '#ffb347'),
  grapefruit: citrus('#ff7a5a', '#ff9a8a'),
  yuzu: citrus('#e7c51f', '#fff08a'),
  mint: (
    <g>
      <g transform="rotate(-25 50 50) translate(-6 4) scale(.82)">{leaf('#2fb36a', '#d8ffe8')}</g>
      <g transform="rotate(30 50 50) translate(14 6) scale(.7)">{leaf('#45c97e', '#d8ffe8')}</g>
    </g>
  ),
  leaf: leaf('#3fae5a', '#e4ffe9'),
  berry: (
    <g>
      <circle cx="40" cy="56" r="22" fill="#3b3fa8" />
      <circle cx="62" cy="44" r="20" fill="#4d52c4" />
      <circle cx="34" cy="48" r="5" fill="#fff" opacity=".35" />
      <circle cx="56" cy="36" r="4.5" fill="#fff" opacity=".35" />
      <path d="M60 26 l3 -6 l3 6 l6 -2 l-4 5" stroke="#1d1f63" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  ),
  strawberry: (
    <g>
      <path d="M50 92 C 20 74, 14 40, 26 30 C 36 22, 64 22, 74 30 C 86 40, 80 74, 50 92 Z" fill="#e8283c" />
      {[
        [38, 44],
        [52, 40],
        [64, 46],
        [44, 58],
        [58, 58],
        [50, 72],
        [36, 68],
        [64, 68],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2" ry="3" fill="#ffe07a" />
      ))}
      <path d="M50 30 L36 18 L46 24 L50 10 L54 24 L64 18 Z" fill="#2fa84a" />
      <ellipse cx="34" cy="42" rx="5" ry="9" fill="#fff" opacity=".3" transform="rotate(20 34 42)" />
    </g>
  ),
  mango: (
    <g>
      <path d="M30 26 C 58 6, 92 32, 86 62 C 80 90, 40 98, 22 74 C 8 56, 14 38, 30 26 Z" fill="#ffae1a" />
      <path d="M30 26 C 58 6, 92 32, 86 62" fill="none" stroke="#ff6a2a" strokeWidth="10" opacity=".5" />
      <ellipse cx="36" cy="44" rx="8" ry="14" fill="#fff" opacity=".3" transform="rotate(-30 36 44)" />
      <path d="M58 16 q8 -12 22 -10 q-6 12 -22 10" fill="#2f9e44" />
    </g>
  ),
  pineapple: (
    <g>
      <ellipse cx="50" cy="62" rx="26" ry="32" fill="#f2b705" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${28 + i * 2} ${40 + i * 14} L${72 - i * 2} ${40 + i * 14}`} stroke="#b77b00" strokeWidth="2" opacity=".6" />
      ))}
      <path d="M30 44 L70 86 M70 44 L30 86" stroke="#b77b00" strokeWidth="2" opacity=".5" />
      <path d="M50 32 L38 6 L48 22 L50 2 L54 22 L64 6 Z" fill="#2f9e44" />
    </g>
  ),
  peach: (
    <g>
      <circle cx="50" cy="54" r="38" fill="#ffb08a" />
      <circle cx="60" cy="62" r="28" fill="#ff7f6a" opacity=".55" />
      <path d="M50 18 C 44 34, 44 70, 50 90" stroke="#e5705a" strokeWidth="2.5" fill="none" opacity=".6" />
      <path d="M52 18 q12 -14 28 -8 q-10 14 -28 8" fill="#3fae5a" />
      <ellipse cx="34" cy="40" rx="8" ry="12" fill="#fff" opacity=".35" transform="rotate(-25 34 40)" />
    </g>
  ),
  cucumber: (
    <g>
      <circle cx="50" cy="50" r="42" fill="#2f8f3a" />
      <circle cx="50" cy="50" r="37" fill="#c9f0b0" />
      <circle cx="50" cy="50" r="22" fill="#e6fbd6" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return <ellipse key={i} cx={50 + Math.cos(a) * 13} cy={50 + Math.sin(a) * 13} rx="2.4" ry="4" fill="#b6e39a" transform={`rotate(${(a * 180) / Math.PI} ${50 + Math.cos(a) * 13} ${50 + Math.sin(a) * 13})`} />
      })}
    </g>
  ),
  ginger: (
    <g>
      <path d="M18 60 C 18 40, 40 38, 46 46 C 50 30, 70 26, 76 40 C 90 44, 88 66, 72 68 C 66 82, 40 84, 34 72 C 22 74, 16 68, 18 60 Z" fill="#e4b46a" />
      <path d="M30 56 q10 -4 20 2 M56 46 q8 4 12 12" stroke="#b07f37" strokeWidth="2" fill="none" />
    </g>
  ),
  coffee: (
    <g>
      <ellipse cx="50" cy="50" rx="28" ry="38" fill="#5a3320" transform="rotate(25 50 50)" />
      <path d="M40 18 C 58 38, 42 62, 60 82" stroke="#2b160c" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="40" cy="36" rx="5" ry="12" fill="#fff" opacity=".2" transform="rotate(25 40 36)" />
    </g>
  ),
  ice: (
    <g>
      <rect x="16" y="16" width="68" height="68" rx="16" fill="#e8f7ff" fillOpacity=".75" stroke="#fff" strokeWidth="3" />
      <path d="M28 30 L46 26 M30 40 L36 38" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <rect x="22" y="22" width="56" height="56" rx="12" fill="none" stroke="#bfe6f6" strokeWidth="2" />
    </g>
  ),
  hibiscus: (
    <g>
      {Array.from({ length: 5 }, (_, i) => (
        <ellipse key={i} cx="50" cy="28" rx="18" ry="24" fill="#ff3f7f" transform={`rotate(${i * 72} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="10" fill="#9b0f45" />
      <path d="M50 50 L66 26" stroke="#ffd34d" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  cherry: (
    <g>
      <path d="M40 60 C 44 30, 56 16, 72 10 M62 62 C 62 40, 66 24, 72 10" stroke="#3a7a2a" strokeWidth="3" fill="none" />
      <circle cx="38" cy="68" r="18" fill="#c8102e" />
      <circle cx="64" cy="70" r="16" fill="#a50d26" />
      <circle cx="32" cy="62" r="5" fill="#fff" opacity=".4" />
    </g>
  ),
  bolt: (
    <g>
      <path d="M58 4 L22 56 L46 56 L38 96 L80 38 L54 38 Z" fill="#d9ff3d" stroke="#0b1220" strokeWidth="4" strokeLinejoin="round" />
    </g>
  ),
  banana: (
    <g>
      <path d="M16 30 C 20 72, 60 90, 88 66 C 70 74, 36 66, 26 26 Z" fill="#ffd93d" />
      <path d="M16 30 L12 22 L22 24 Z" fill="#6b4a12" />
      <path d="M26 34 C 34 62, 60 74, 80 70" stroke="#e0b100" strokeWidth="2" fill="none" />
    </g>
  ),
}

export const GarnishArt = memo(function GarnishArt({
  kind,
  className,
  style,
}: {
  kind: Garnish
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      {ART[kind]}
    </svg>
  )
})
