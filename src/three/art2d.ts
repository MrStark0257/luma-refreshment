import type { Garnish } from '../data/types'
import { mix } from '../lib/color'

/*
 * Flat ingredient illustrations painted on 2D canvases (labels, sleeves).
 * Every drawing is centred on (0, 0) with a radius of about 1; callers
 * translate, rotate and scale the context first.
 */

type Ctx = CanvasRenderingContext2D

const CITRUS: Partial<Record<Garnish, { rind: string; flesh: string; pith: string }>> = {
  lemon: { rind: '#f2c40c', flesh: '#ffe55c', pith: '#fff8d6' },
  lime: { rind: '#3f9e22', flesh: '#b6e65a', pith: '#effad6' },
  orange: { rind: '#ff8200', flesh: '#ffa93a', pith: '#fff1dc' },
  grapefruit: { rind: '#ff6a4a', flesh: '#ff8f86', pith: '#fff0ea' },
  yuzu: { rind: '#e6c21c', flesh: '#fff08a', pith: '#fffbe2' },
}

function citrus(ctx: Ctx, c: { rind: string; flesh: string; pith: string }) {
  ctx.fillStyle = c.rind
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = c.pith
  ctx.beginPath()
  ctx.arc(0, 0, 0.88, 0, Math.PI * 2)
  ctx.fill()
  const n = 10
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + 0.05
    const a1 = ((i + 1) / n) * Math.PI * 2 - 0.05
    ctx.fillStyle = i % 2 ? c.flesh : mix(c.flesh, c.rind, 0.18)
    ctx.beginPath()
    ctx.moveTo(Math.cos((a0 + a1) / 2) * 0.1, Math.sin((a0 + a1) / 2) * 0.1)
    ctx.arc(0, 0, 0.8, a0, a1)
    ctx.closePath()
    ctx.fill()
  }
  // juice glints
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * Math.PI * 2 + 0.3
    ctx.beginPath()
    ctx.ellipse(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.09, 0.035, a, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = c.pith
  ctx.beginPath()
  ctx.arc(0, 0, 0.1, 0, Math.PI * 2)
  ctx.fill()
}

function leaf(ctx: Ctx, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -1)
  ctx.bezierCurveTo(0.75, -0.55, 0.7, 0.45, 0, 1)
  ctx.bezierCurveTo(-0.7, 0.45, -0.75, -0.55, 0, -1)
  ctx.fill()
  ctx.strokeStyle = mix(color, '#ffffff', 0.45)
  ctx.lineWidth = 0.05
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -0.85)
  ctx.lineTo(0, 0.95)
  for (let i = 0; i < 4; i++) {
    const y = -0.5 + i * 0.35
    ctx.moveTo(0, y + 0.12)
    ctx.quadraticCurveTo(0.25, y, 0.42, y - 0.12)
    ctx.moveTo(0, y + 0.12)
    ctx.quadraticCurveTo(-0.25, y, -0.42, y - 0.12)
  }
  ctx.stroke()
}

function ball(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, mix(color, '#ffffff', 0.45))
  g.addColorStop(0.55, color)
  g.addColorStop(1, mix(color, '#000000', 0.35))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function berries(ctx: Ctx) {
  ball(ctx, -0.42, 0.25, 0.5, '#3b3fa8')
  ball(ctx, 0.45, 0.3, 0.46, '#4a3fb8')
  ball(ctx, 0.02, -0.3, 0.52, '#33369a')
  // little crowns
  ctx.strokeStyle = '#1d1f5e'
  ctx.lineWidth = 0.05
  for (const [x, y] of [
    [0.02, -0.5],
    [-0.42, 0.08],
    [0.45, 0.13],
  ]) {
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * 0.09, y + Math.sin(a) * 0.09)
    }
    ctx.stroke()
  }
}

function cherries(ctx: Ctx) {
  ctx.strokeStyle = '#4c7a20'
  ctx.lineWidth = 0.06
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0.1, -0.95)
  ctx.quadraticCurveTo(-0.3, -0.4, -0.38, 0.2)
  ctx.moveTo(0.1, -0.95)
  ctx.quadraticCurveTo(0.35, -0.3, 0.42, 0.28)
  ctx.stroke()
  ball(ctx, -0.4, 0.48, 0.42, '#c8102e')
  ball(ctx, 0.42, 0.55, 0.4, '#b00d28')
  ctx.save()
  ctx.translate(0.32, -0.82)
  ctx.rotate(0.9)
  ctx.scale(0.28, 0.28)
  leaf(ctx, '#4f9a2a')
  ctx.restore()
}

function strawberry(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, -0.6, 0, 1)
  g.addColorStop(0, '#ff4c5b')
  g.addColorStop(1, '#c8102e')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0, 1)
  ctx.bezierCurveTo(-0.55, 0.65, -0.95, -0.1, -0.7, -0.5)
  ctx.bezierCurveTo(-0.45, -0.8, 0.45, -0.8, 0.7, -0.5)
  ctx.bezierCurveTo(0.95, -0.1, 0.55, 0.65, 0, 1)
  ctx.fill()
  ctx.fillStyle = '#ffe28a'
  for (let i = 0; i < 18; i++) {
    const row = Math.floor(i / 5)
    const x = -0.45 + (i % 5) * 0.22 + (row % 2) * 0.1
    const y = -0.35 + row * 0.32
    if (Math.abs(x) > 0.62 - row * 0.12) continue
    ctx.beginPath()
    ctx.ellipse(x, y, 0.035, 0.06, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#3f9e22'
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i / 5) * Math.PI
    ctx.moveTo(0, -0.62)
    ctx.quadraticCurveTo(Math.cos(a) * 0.3, -0.62 + Math.sin(a) * 0.1, Math.cos(a) * 0.55, -0.62 + Math.sin(a) * 0.32)
    ctx.quadraticCurveTo(Math.cos(a) * 0.2, -0.6, 0, -0.62)
  }
  ctx.fill()
}

function peach(ctx: Ctx) {
  const g = ctx.createRadialGradient(-0.3, -0.3, 0.1, 0, 0, 1)
  g.addColorStop(0, '#ffd2a8')
  g.addColorStop(0.6, '#ffa07a')
  g.addColorStop(1, '#e8604c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0.08, 0.88, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(180,60,40,0.45)'
  ctx.lineWidth = 0.05
  ctx.beginPath()
  ctx.moveTo(0.05, -0.75)
  ctx.quadraticCurveTo(0.3, 0.1, 0.1, 0.9)
  ctx.stroke()
  ctx.save()
  ctx.translate(0.35, -0.82)
  ctx.rotate(1.1)
  ctx.scale(0.3, 0.3)
  leaf(ctx, '#4f9a2a')
  ctx.restore()
}

function chunk(ctx: Ctx, color: string, kind: 'mango' | 'pineapple' | 'ginger') {
  if (kind === 'pineapple') {
    ctx.fillStyle = '#3f9e22'
    ctx.beginPath()
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * 0.08, -0.55)
      ctx.lineTo(i * 0.22, -1)
      ctx.lineTo(i * 0.08 + 0.1, -0.55)
    }
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0.2, 0.62, 0.78, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = mix(color, '#8a5a00', 0.5)
    ctx.lineWidth = 0.04
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 0.22 - 1, -1)
      ctx.lineTo(i * 0.22 + 1, 1.4)
      ctx.moveTo(i * 0.22 + 1, -1)
      ctx.lineTo(i * 0.22 - 1, 1.4)
      ctx.stroke()
    }
    ctx.restore()
    return
  }
  if (kind === 'ginger') {
    ctx.fillStyle = color
    for (const [x, y, rx, ry, a] of [
      [-0.3, 0.1, 0.5, 0.32, -0.3],
      [0.3, -0.1, 0.48, 0.3, 0.5],
      [0.1, 0.45, 0.35, 0.25, 0.2],
    ]) {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = mix(color, '#6b4a1a', 0.5)
    ctx.lineWidth = 0.035
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.arc(-0.5 + i * 0.25, 0, 0.12, -0.6, 0.6)
      ctx.stroke()
    }
    return
  }
  // mango: a cheek with a soft blush
  const g = ctx.createRadialGradient(-0.3, -0.2, 0.1, 0, 0, 1)
  g.addColorStop(0, '#ffe066')
  g.addColorStop(0.65, color)
  g.addColorStop(1, '#f2652a')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0, -0.95)
  ctx.bezierCurveTo(0.95, -0.85, 0.95, 0.85, 0.05, 0.95)
  ctx.bezierCurveTo(-0.8, 0.95, -0.85, -0.9, 0, -0.95)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.ellipse(-0.3, -0.35, 0.18, 0.08, -0.6, 0, Math.PI * 2)
  ctx.fill()
}

function slice(ctx: Ctx, rind: string, flesh: string, seeds: string) {
  ctx.fillStyle = rind
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = flesh
  ctx.beginPath()
  ctx.arc(0, 0, 0.86, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = seeds
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.1, 0.05, a, 0, Math.PI * 2)
    ctx.fill()
  }
}

function bean(ctx: Ctx) {
  const g = ctx.createRadialGradient(-0.25, -0.3, 0.1, 0, 0, 1)
  g.addColorStop(0, '#8a5a36')
  g.addColorStop(1, '#3a2214')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(0, 0, 0.62, 0.92, 0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#22130a'
  ctx.lineWidth = 0.09
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-0.18, -0.72)
  ctx.bezierCurveTo(0.25, -0.25, -0.25, 0.25, 0.18, 0.72)
  ctx.stroke()
}

function flower(ctx: Ctx, color: string) {
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.rotate((i / 5) * Math.PI * 2)
    const g = ctx.createLinearGradient(0, 0, 0, -1)
    g.addColorStop(0, mix(color, '#5a0020', 0.4))
    g.addColorStop(1, color)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(0.55, -0.3, 0.5, -1, 0, -1)
    ctx.bezierCurveTo(-0.5, -1, -0.55, -0.3, 0, 0)
    ctx.fill()
    ctx.restore()
  }
  ctx.strokeStyle = '#ffe28a'
  ctx.lineWidth = 0.05
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0.25, -0.45)
  ctx.stroke()
  ctx.fillStyle = '#ffe28a'
  ctx.beginPath()
  ctx.arc(0.25, -0.45, 0.07, 0, Math.PI * 2)
  ctx.fill()
}

function bolt(ctx: Ctx, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0.2, -1)
  ctx.lineTo(-0.55, 0.15)
  ctx.lineTo(-0.05, 0.15)
  ctx.lineTo(-0.25, 1)
  ctx.lineTo(0.6, -0.2)
  ctx.lineTo(0.08, -0.2)
  ctx.closePath()
  ctx.fill()
}

function ice(ctx: Ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 0.06
  ctx.beginPath()
  ctx.roundRect(-0.7, -0.7, 1.4, 1.4, 0.25)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.ellipse(-0.3, -0.35, 0.2, 0.07, -0.7, 0, Math.PI * 2)
  ctx.fill()
}

function banana(ctx: Ctx) {
  ctx.fillStyle = '#f6d64a'
  ctx.beginPath()
  ctx.moveTo(-0.9, -0.5)
  ctx.quadraticCurveTo(-0.6, 0.9, 0.85, 0.55)
  ctx.quadraticCurveTo(0.9, 0.35, 0.7, 0.35)
  ctx.quadraticCurveTo(-0.35, 0.5, -0.7, -0.6)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#6b4a1a'
  ctx.lineWidth = 0.08
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-0.9, -0.5)
  ctx.lineTo(-0.8, -0.65)
  ctx.stroke()
}

/** Paint one ingredient centred at (x, y) with radius r. */
export function drawIngredient(ctx: Ctx, g: Garnish, x: number, y: number, r: number, rot = 0, accent = '#ffffff') {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(r, r)
  const c = CITRUS[g]
  if (c) citrus(ctx, c)
  else if (g === 'mint') leaf(ctx, '#2fb36a')
  else if (g === 'leaf') leaf(ctx, '#43a85a')
  else if (g === 'berry') berries(ctx)
  else if (g === 'cherry') cherries(ctx)
  else if (g === 'strawberry') strawberry(ctx)
  else if (g === 'peach') peach(ctx)
  else if (g === 'mango') chunk(ctx, '#ffad1a', 'mango')
  else if (g === 'pineapple') chunk(ctx, '#ffd23a', 'pineapple')
  else if (g === 'ginger') chunk(ctx, '#e2b56c', 'ginger')
  else if (g === 'cucumber') slice(ctx, '#2a8a35', '#c9efae', '#e8fbd8')
  else if (g === 'banana') banana(ctx)
  else if (g === 'coffee') bean(ctx)
  else if (g === 'hibiscus') flower(ctx, '#e0245e')
  else if (g === 'bolt') bolt(ctx, accent)
  else if (g === 'ice') ice(ctx)
  ctx.restore()
}

/** The ingredient that best represents a drink (first non-ice garnish). */
export function heroIngredient(garnish: Garnish[]): Garnish {
  return garnish.find((g) => g !== 'ice') ?? 'ice'
}

/** A second, different ingredient for supporting art. */
export function supportIngredient(garnish: Garnish[]): Garnish {
  const hero = heroIngredient(garnish)
  return garnish.find((g) => g !== 'ice' && g !== hero) ?? hero
}
