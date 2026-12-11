/** LUMA wordmark: the U is a glass with a liquid level. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={`logo ${className ?? ''}`} aria-label="LUMA">
      <span className="logo-l">L</span>
      <svg className="logo-u" viewBox="0 0 40 48" aria-hidden="true">
        <defs>
          <clipPath id="logo-u-clip">
            <path d="M4 4h32l-3 36a6 6 0 0 1-6 5H13a6 6 0 0 1-6-5z" />
          </clipPath>
        </defs>
        <g clipPath="url(#logo-u-clip)">
          <rect x="0" y="0" width="40" height="48" fill="currentColor" opacity=".12" />
          <path className="logo-liquid" d="M-10 22 Q0 18 10 22 T30 22 T50 22 V60 H-10 Z" fill="var(--accent)" />
        </g>
        <path d="M4 4h32l-3 36a6 6 0 0 1-6 5H13a6 6 0 0 1-6-5z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </svg>
      <span>MA</span>
    </span>
  )
}
