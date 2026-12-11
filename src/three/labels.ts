import * as THREE from 'three'
import type { Product, Tag } from '../data/types'
import { categoryById } from '../data/catalog'
import { inkOn, luminance, mix } from '../lib/color'
import { drawIngredient, heroIngredient, supportIngredient } from './art2d'

/*
 * Labels are painted at runtime on a 2D canvas and used as textures.
 * Can labels wrap 360°: the front is centred at u = 0.5, the back sits on
 * the seam (u = 0 / 1), the two sides at u = 0.25 and 0.75.
 * Band labels (bottles, jars, smoothie cups) cover a front arc only.
 * Sleeves (coffee cups) wrap 360° in kraft paper.
 */

const DISPLAY = '"Unbounded Variable", "Unbounded", sans-serif'
const SERIF = '"Instrument Serif", Georgia, serif'
const SANS = '"Manrope Variable", "Manrope", sans-serif'

let fontsReady: Promise<void> | null = null
export function loadLabelFonts() {
  if (!fontsReady) {
    fontsReady = Promise.all([
      document.fonts.load(`800 64px ${DISPLAY}`),
      document.fonts.load(`italic 64px ${SERIF}`),
      document.fonts.load(`700 32px ${SANS}`),
    ])
      .then(() => undefined)
      .catch(() => undefined)
  }
  return fontsReady
}

const cache = new Map<string, THREE.CanvasTexture>()

const BADGE: Record<Tag, [string, string]> = {
  'zero-sugar': ['ZERO', 'SUGAR'],
  'cold-pressed': ['COLD', 'PRESSED'],
  sparkling: ['NATURALLY', 'SPARKLING'],
  caffeinated: ['NATURAL', 'CAFFEINE'],
  'high-protein': ['HIGH', 'PROTEIN'],
  vegan: ['100%', 'VEGAN'],
  'no-caffeine': ['CAFFEINE', 'FREE'],
}
const badgeFor = (p: Product) => BADGE[p.tags.find((t) => t !== 'vegan') ?? p.tags[0] ?? 'vegan']

function fitText(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, maxW: number, maxPx: number) {
  let px = maxPx
  ctx.font = font(px)
  while (ctx.measureText(text).width > maxW && px > 8) {
    px -= 2
    ctx.font = font(px)
  }
  return px
}

/** Wraps text into lines no wider than maxW; returns the lines. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = t
  }
  if (line) lines.push(line)
  return lines
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}
const seedOf = (id: string) => [...id].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 2147483646 || 1

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.05) {
  const r = rng(7)
  ctx.save()
  ctx.globalAlpha = alpha
  for (let i = 0; i < (w * h) / 220; i++) {
    ctx.fillStyle = r() > 0.5 ? '#fff' : '#000'
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5)
  }
  ctx.restore()
}

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  ctx.letterSpacing = `${spacing}px`
  ctx.fillText(text, x + spacing / 2, y)
  ctx.letterSpacing = '0px'
}

/** Small brand mark: a drop inside a ring. */
function mark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = r * 0.14
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x, y - r * 0.62)
  ctx.bezierCurveTo(x + r * 0.55, y - r * 0.05, x + r * 0.42, y + r * 0.55, x, y + r * 0.55)
  ctx.bezierCurveTo(x - r * 0.42, y + r * 0.55, x - r * 0.55, y - r * 0.05, x, y - r * 0.62)
  ctx.fill()
  ctx.restore()
}

function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed)
  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x - 10, y - 10, w + 20, h + 40)
  ctx.fillStyle = '#111111'
  let cx = x
  while (cx < x + w - 4) {
    const bw = 1.5 + Math.floor(r() * 4) * 1.5
    ctx.fillRect(cx, y, bw, h)
    cx += bw + 1.5 + Math.floor(r() * 3) * 1.5
  }
  ctx.font = `600 ${h * 0.2}px ${SANS}`
  ctx.textAlign = 'center'
  ctx.fillText(`8 901234 ${String(seed % 100000).padStart(5, '0')} 7`, x + w / 2, y + h + h * 0.24)
  ctx.restore()
}

/** Circular seal badge with two lines of text. */
function seal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, ink: string, lines: [string, string]) {
  ctx.save()
  ctx.fillStyle = fill
  ctx.beginPath()
  const teeth = 22
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2
    const rr = i % 2 ? r : r * 0.93
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.6
  ctx.lineWidth = r * 0.03
  ctx.beginPath()
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  const px1 = fitText(ctx, lines[0], (s) => `800 ${s}px ${SANS}`, r * 1.25, r * 0.3)
  ctx.fillText(lines[0], x, y - r * 0.04)
  ctx.font = `800 ${Math.min(px1, fitText(ctx, lines[1], (s) => `800 ${s}px ${SANS}`, r * 1.25, r * 0.3))}px ${SANS}`
  ctx.fillText(lines[1], x, y + r * 0.3)
  ctx.restore()
}

/** Faint repeat pattern of the hero ingredient (seamless across the wrap). */
function pattern(ctx: CanvasRenderingContext2D, p: Product, w: number, h: number, size: number, alpha: number) {
  const g = heroIngredient(p.garnish)
  const cols = Math.max(4, Math.round(w / (size * 3.2)))
  const rows = Math.max(2, Math.round(h / (size * 3.2)))
  ctx.save()
  ctx.globalAlpha = alpha
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = ((i + (j % 2) * 0.5) / cols) * w
      const y = ((j + 0.5) / rows) * h
      drawIngredient(ctx, g, x, y, size, (i * 0.9 + j * 1.7) % 6.28, p.colors.label)
      if (x < size * 1.2) drawIngredient(ctx, g, x + w, y, size, (i * 0.9 + j * 1.7) % 6.28, p.colors.label)
    }
  }
  ctx.restore()
}

/* =====================================================================
   CAN: full wrap
===================================================================== */
function paintCan(p: Product, aspect: number, scale: number) {
  const h = 1024
  const w = Math.round(h * aspect)
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  const col = p.colors
  const ink = col.label
  const dark = luminance(col.accent) < 0.35
  const r = rng(seedOf(p.id))
  const cx = w / 2
  const quarter = w / 4
  const hero = heroIngredient(p.garnish)
  const support = supportIngredient(p.garnish)

  // ---- field ----
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, mix(col.accent, '#ffffff', dark ? 0.06 : 0.12))
  g.addColorStop(0.55, col.accent)
  g.addColorStop(1, mix(col.accent, col.deep, 0.7))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  pattern(ctx, p, w, h * 0.6, 34, 0.08)

  // ---- liquid wave band (integer periods so it meets at the seam) ----
  const wave = (y: number, amp: number, periods: number, phase: number) => {
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * periods + phase) * amp)
    ctx.lineTo(w, h)
    ctx.closePath()
  }
  wave(h * 0.64, 30, 3, 0.4)
  const lg = ctx.createLinearGradient(0, h * 0.6, 0, h)
  lg.addColorStop(0, col.liquid)
  lg.addColorStop(1, mix(col.liquid, col.deep, 0.55))
  ctx.fillStyle = lg
  ctx.fill()
  wave(h * 0.72, 22, 4, 1.8)
  ctx.fillStyle = mix(col.liquid, col.deep, 0.3)
  ctx.globalAlpha = 0.55
  ctx.fill()
  ctx.globalAlpha = 1
  wave(h * 0.62, 30, 3, 0.4)
  ctx.strokeStyle = ink
  ctx.lineWidth = 5
  ctx.stroke()
  // bubbles in the liquid
  ctx.strokeStyle = ink
  ctx.lineWidth = 3
  for (let i = 0; i < 90; i++) {
    const x = r() * w
    const y = h * 0.72 + r() * h * 0.2
    const rad = 3 + r() * 10
    ctx.globalAlpha = 0.18 + r() * 0.3
    ctx.beginPath()
    ctx.arc(x, y, rad, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // ---- top & bottom bands ----
  ctx.fillStyle = col.deep
  ctx.fillRect(0, 0, w, 64)
  ctx.fillRect(0, h - 58, w, 58)
  ctx.fillStyle = mix(col.deep, '#ffffff', 0.75)
  ctx.font = `800 20px ${SANS}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const runner = `LUMA  ·  THE REFRESHMENT SPECTRUM  ·  ${categoryById[p.category].name.toUpperCase()}  ·  `
  ctx.letterSpacing = '6px'
  const rw = ctx.measureText(runner).width
  // whole copies only, spread evenly, so the strip never runs into itself where it wraps
  const reps = Math.max(1, Math.floor(w / rw))
  const step = w / reps
  for (let i = 0; i < reps; i++) ctx.fillText(runner, i * step + 10, 33)
  ctx.letterSpacing = '0px'
  ctx.textBaseline = 'alphabetic'

  // ================= FRONT (x = w/2) =================
  ctx.textAlign = 'center'
  mark(ctx, cx - 92, 136, 20, ink)
  ctx.fillStyle = ink
  ctx.font = `800 34px ${SANS}`
  ctx.textAlign = 'left'
  spaced(ctx, 'LUMA', cx - 62, 149, 16)
  ctx.textAlign = 'center'

  const [first, ...rest] = p.name.split(' ')
  const px = fitText(ctx, first.toUpperCase(), (s) => `800 ${s}px ${DISPLAY}`, quarter * 1.05, 170)
  const baseY = 210 + px * 0.86
  ctx.fillStyle = mix(col.deep, '#000000', 0.25)
  ctx.globalAlpha = 0.45
  ctx.fillText(first.toUpperCase(), cx + 6, baseY + 6)
  ctx.globalAlpha = 1
  ctx.fillStyle = ink
  ctx.fillText(first.toUpperCase(), cx, baseY)
  let y = baseY
  if (rest.length) {
    ctx.font = `italic ${Math.round(px * 0.62)}px ${SERIF}`
    y += px * 0.66
    ctx.fillText(rest.join(' ').toLowerCase(), cx, y)
  }
  // descriptor
  ctx.font = `700 22px ${SANS}`
  ctx.globalAlpha = 0.9
  const desc = p.tagline.toUpperCase()
  const dpx = fitText(ctx, desc, (s) => `700 ${s}px ${SANS}`, quarter * 0.95, 22)
  ctx.letterSpacing = `${Math.round(dpx * 0.18)}px`
  ctx.fillText(desc, cx, y + 54)
  ctx.letterSpacing = '0px'
  ctx.globalAlpha = 1

  // hero ingredient dipping into the wave, with a soft shadow
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.28)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 14
  drawIngredient(ctx, hero, cx + 40, h * 0.66, 128, -0.25, ink)
  ctx.restore()
  if (support !== hero) drawIngredient(ctx, support, cx + 190, h * 0.6, 54, 0.6, ink)

  // badge
  seal(ctx, cx - 160, h * 0.63, 74, col.deep, mix(col.deep, '#ffffff', 0.9), badgeFor(p))

  // volume
  ctx.fillStyle = ink
  ctx.font = `800 30px ${DISPLAY}`
  ctx.fillText(`${p.sizes[0].ml} ML`, cx, h - 92)

  // ================= SIDE A (x = w/4): story =================
  const sideA = cx - quarter
  ctx.textAlign = 'center'
  ctx.fillStyle = ink
  ctx.font = `800 26px ${SANS}`
  spaced(ctx, 'TASTING NOTES', sideA, 190, 8)
  ctx.font = `italic 46px ${SERIF}`
  p.notes.forEach((n, i) => ctx.fillText(n.toLowerCase(), sideA, 260 + i * 58))
  ctx.font = `600 22px ${SANS}`
  ctx.globalAlpha = 0.85
  wrap(ctx, p.description, quarter * 0.7).slice(0, 4).forEach((l, i) => ctx.fillText(l, sideA, 470 + i * 32))
  ctx.globalAlpha = 1

  // ================= SIDE B (x = 3w/4): ingredients =================
  const sideB = cx + quarter
  ctx.font = `800 26px ${SANS}`
  spaced(ctx, 'INGREDIENTS', sideB, 190, 8)
  ctx.font = `600 24px ${SANS}`
  wrap(ctx, p.ingredients.join(', ') + '.', quarter * 0.7)
    .slice(0, 5)
    .forEach((l, i) => ctx.fillText(l, sideB, 240 + i * 34))
  ctx.font = `700 20px ${SANS}`
  ctx.globalAlpha = 0.85
  ctx.fillText('SERVE ICE COLD · BEST AT 4°C', sideB, 450)
  ctx.fillText('SHAKE GENTLY? NEVER. IT FIZZES.', sideB, 482)
  ctx.globalAlpha = 1

  // ================= BACK (seam): nutrition + barcode =================
  for (const bx of [0, w]) {
    ctx.save()
    ctx.translate(bx, 0)
    ctx.fillStyle = mix(col.deep, '#000000', 0.1)
    ctx.globalAlpha = 0.85
    ctx.beginPath()
    ctx.roundRect(-150, 130, 300, 230, 18)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = `800 22px ${SANS}`
    ctx.fillText(`NUTRITION · PER ${p.sizes[0].ml} ML`, 0, 172)
    ctx.fillRect(-126, 188, 252, 2)
    ctx.font = `600 22px ${SANS}`
    const rows = [
      ['Energy', `${p.nutrition.kcal} kcal`],
      ['Sugars', `${p.nutrition.sugar} g`],
      ['Caffeine', `${p.nutrition.caffeine} mg`],
      ['Fat', '0 g'],
    ]
    rows.forEach(([k, v], i) => {
      ctx.textAlign = 'left'
      ctx.fillText(k, -126, 226 + i * 34)
      ctx.textAlign = 'right'
      ctx.fillText(v, 126, 226 + i * 34)
    })
    barcode(ctx, -86, 410, 172, 80, seedOf(p.id))
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.font = `700 18px ${SANS}`
    ctx.fillText('LUMA REFRESHMENT CO. · BENGALURU', 0, 580)
    ctx.fillText('RECYCLE ME · 100% ALUMINIUM', 0, 608)
    ctx.restore()
  }

  grain(ctx, w, h, 0.05)
  return c
}

/* =====================================================================
   BAND: front-arc paper label (bottles, jars, smoothie cups)
===================================================================== */
function paintBand(p: Product, aspect: number, scale: number) {
  const h = 512
  const w = Math.round(h * aspect)
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  const col = p.colors
  const paper = col.label
  const ink = inkOn(paper) === '#ffffff' ? '#ffffff' : col.deep
  const hero = heroIngredient(p.garnish)
  const support = supportIngredient(p.garnish)
  // accent dark enough to read on the paper
  const acc = Math.abs(luminance(col.accent) - luminance(paper)) < 0.35 ? mix(col.accent, col.deep, 0.6) : col.accent

  // paper
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, w, h)
  const tint = ctx.createRadialGradient(w / 2, h * 1.15, 10, w / 2, h * 1.15, h)
  tint.addColorStop(0, mix(col.liquid, paper, 0.35))
  tint.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.globalAlpha = 0.55
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, w, h)
  ctx.globalAlpha = 1

  // frames
  ctx.strokeStyle = col.accent
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.roundRect(16, 16, w - 32, h - 32, 22)
  ctx.stroke()
  ctx.lineWidth = 1.5
  ctx.globalAlpha = 0.7
  ctx.beginPath()
  ctx.roundRect(30, 30, w - 60, h - 60, 14)
  ctx.stroke()
  ctx.globalAlpha = 1

  // flanking illustrations
  const ir = Math.min(h * 0.17, w * 0.1)
  const ix = 30 + ir * 1.35
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.18)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 6
  drawIngredient(ctx, hero, ix, h * 0.5, ir, -0.3, col.accent)
  drawIngredient(ctx, support, w - ix, h * 0.5, ir * 0.92, 0.5, col.accent)
  ctx.restore()

  // brand row
  const cx = w / 2
  ctx.textAlign = 'center'
  ctx.fillStyle = acc
  mark(ctx, cx, 74, 16, acc)
  ctx.font = `800 22px ${SANS}`
  spaced(ctx, 'LUMA', cx, 124, 12)
  ctx.fillRect(cx - 120, 116, 52, 2)
  ctx.fillRect(cx + 68, 116, 52, 2)

  // name
  const inner = w - ix * 2 - ir * 2.2
  const [first, ...rest] = p.name.split(' ')
  ctx.fillStyle = ink
  const px = fitText(ctx, first.toUpperCase(), (s) => `800 ${s}px ${DISPLAY}`, inner, 104)
  const ny = 140 + px * 0.86
  ctx.fillText(first.toUpperCase(), cx, ny)
  let y = ny
  if (rest.length) {
    ctx.fillStyle = acc
    const spx = fitText(ctx, rest.join(' ').toLowerCase(), (s) => `italic ${s}px ${SERIF}`, inner, Math.round(px * 0.72))
    y += spx * 0.95
    ctx.fillText(rest.join(' ').toLowerCase(), cx, y)
  }
  // descriptor
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.8
  const desc = p.tagline.toUpperCase()
  const dpx = fitText(ctx, desc, (s) => `700 ${s}px ${SANS}`, inner, 17)
  ctx.letterSpacing = `${Math.round(dpx * 0.15)}px`
  ctx.fillText(desc, cx, y + 40)
  ctx.letterSpacing = '0px'
  ctx.globalAlpha = 1

  // footer row
  ctx.fillStyle = col.accent
  ctx.fillRect(48, h - 98, w - 96, 1.5)
  ctx.fillStyle = ink
  ctx.font = `800 18px ${SANS}`
  ctx.textAlign = 'left'
  ctx.fillText(`${p.sizes[0].ml} ML`, 52, h - 62)
  ctx.textAlign = 'right'
  ctx.fillText(badgeFor(p).join(' '), w - 52, h - 62)
  ctx.textAlign = 'center'
  ctx.globalAlpha = 0.7
  ctx.font = `700 15px ${SANS}`
  ctx.fillText(categoryById[p.category].name.toUpperCase(), cx, h - 62)
  ctx.globalAlpha = 1

  grain(ctx, w, h, 0.035)
  return c
}

/* =====================================================================
   SLEEVE: kraft paper wrap for coffee cups
===================================================================== */
function paintSleeve(p: Product, aspect: number, scale: number) {
  const h = 300
  const w = Math.round(h * aspect)
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  const col = p.colors
  const kraft = '#c69c6d'
  const ink = '#3a2416'
  const r = rng(seedOf(p.id))

  ctx.fillStyle = kraft
  ctx.fillRect(0, 0, w, h)
  // fibres
  ctx.strokeStyle = 'rgba(90,55,25,0.12)'
  ctx.lineWidth = 1
  for (let i = 0; i < 900; i++) {
    const x = r() * w
    const y = r() * h
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 6 + r() * 14, y + (r() - 0.5) * 3)
    ctx.stroke()
  }
  // corrugation shading
  for (let x = 0; x < w; x += 9) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    ctx.fillRect(x, 0, 3, h)
  }
  // rules
  ctx.fillStyle = ink
  ctx.fillRect(0, 16, w, 3)
  ctx.fillRect(0, h - 19, w, 3)
  // repeat beans
  ctx.globalAlpha = 0.16
  const n = Math.max(6, Math.round(w / 110))
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * w
    drawIngredient(ctx, 'coffee', x, i % 2 ? 70 : h - 70, 22, i * 0.8)
  }
  ctx.globalAlpha = 1

  // front
  const cx = w / 2
  ctx.textAlign = 'center'
  ctx.fillStyle = col.accent
  ctx.beginPath()
  ctx.roundRect(cx - 230, 62, 460, h - 124, 26)
  ctx.fill()
  const on = inkOn(col.accent)
  mark(ctx, cx, 102, 16, on)
  ctx.fillStyle = on
  ctx.font = `800 54px ${DISPLAY}`
  const px = fitText(ctx, p.name.toUpperCase(), (s) => `800 ${s}px ${DISPLAY}`, 400, 50)
  ctx.fillText(p.name.toUpperCase(), cx, 140 + px * 0.86)
  ctx.font = `italic 30px ${SERIF}`
  ctx.fillText(p.tagline.toLowerCase(), cx, 140 + px * 0.86 + 40)

  // back
  for (const bx of [0, w]) {
    ctx.fillStyle = ink
    ctx.font = `800 26px ${SANS}`
    ctx.textAlign = 'center'
    spaced(ctx, 'LUMA COLD BAR', bx, h / 2 - 8, 8)
    ctx.font = `italic 30px ${SERIF}`
    ctx.fillText('brewed cold, served colder', bx, h / 2 + 34)
  }
  // sides
  for (const sx of [w / 4, (3 * w) / 4]) {
    drawIngredient(ctx, heroIngredient(p.garnish), sx, h / 2, 46, 0.4)
  }
  return c
}

/** Get (and cache) a label texture for a product. */
export function labelTexture(p: Product, kind: 'can' | 'band' | 'sleeve', aspect = 2, mobile = false) {
  const key = `${p.id}:${kind}:${aspect.toFixed(2)}:${mobile ? 'm' : 'd'}`
  let t = cache.get(key)
  if (!t) {
    const canvas =
      kind === 'can'
        ? paintCan(p, aspect, mobile ? 0.55 : 1)
        : kind === 'sleeve'
          ? paintSleeve(p, aspect, mobile ? 0.6 : 1)
          : paintBand(p, aspect, mobile ? 0.7 : 1.4)
    t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    t.wrapS = THREE.RepeatWrapping
    cache.set(key, t)
  }
  return t
}
