/*
 * Small liquid decorations shared by several pages.
 * Both are pure CSS animation (transform only) and switch off for reduced motion.
 */

/**
 * A gently moving wave along the bottom edge of a section. `fill` should be
 * the colour of the section that comes next, so the two flow into each other.
 * The path repeats every 1440 units, so sliding it by half its width loops seamlessly.
 */
export function WaveEdge({ fill = 'var(--color-ice)', className = '' }: { fill?: string; className?: string }) {
  return (
    <div className={`wave-edge ${className}`} aria-hidden>
      <svg viewBox="0 0 2880 120" preserveAspectRatio="none">
        <path
          d="M0 60 C240 0 480 0 720 60 C960 120 1200 120 1440 60 C1680 0 1920 0 2160 60 C2400 120 2640 120 2880 60 V120 H0 Z"
          fill={fill}
        />
      </svg>
    </div>
  )
}

/* fixed pseudo-random layout, so bubbles don't jump between renders */
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return v - Math.floor(v)
}
const BUBBLES = Array.from({ length: 22 }, (_, i) => ({
  x: rnd(i, 1) * 100,
  size: 5 + rnd(i, 2) * 14,
  time: 7 + rnd(i, 3) * 9,
  delay: -rnd(i, 4) * 16,
  drift: (rnd(i, 5) - 0.5) * 60,
}))

/** Fine bubbles rising through a section (for sparkling drinks and zones). */
export function Bubbles({ count = 16, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`bubbles ${className}`} aria-hidden>
      {BUBBLES.slice(0, count).map((b, i) => (
        <i
          key={i}
          style={
            {
              '--x': `${b.x}%`,
              '--s': `${b.size}px`,
              '--t': `${b.time}s`,
              '--dl': `${b.delay}s`,
              '--dx': `${b.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
