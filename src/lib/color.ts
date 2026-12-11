/** Relative luminance 0..1 of a #rrggbb colour. */
export function luminance(hex: string) {
  const n = hexInt(hex)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export const isLight = (hex: string) => luminance(hex) > 0.45
/** Text colour that reads on top of `hex`. */
export const inkOn = (hex: string) => (isLight(hex) ? '#0b1220' : '#ffffff')

/** Mix two #rrggbb colours, t = 0 → a, 1 → b. */
const hexInt = (h: string) => {
  let s = h.replace('#', '')
  if (s.length === 3) s = s.split('').map((c) => c + c).join('')
  return parseInt(s, 16)
}

export function mix(a: string, b: string, t: number) {
  const pa = hexInt(a)
  const pb = hexInt(b)
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t)
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)
}
