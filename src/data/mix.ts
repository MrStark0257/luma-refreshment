import type { Garnish, Product, Vessel } from './types'
import { mix as mixColor } from '../lib/color'

/* Everything the Mix Lab offers. Static, like the rest of the catalogue. */

export interface Base {
  id: string
  name: string
  note: string
  color: string
  fizz: number
  kcal: number
  caffeine: number
  price: number
}
export interface Flavour {
  id: Garnish
  name: string
  color: string
  kcal: number
  sugar: number
}

export const BASES: Base[] = [
  { id: 'still', name: 'Spring water', note: 'Clean, soft, calm', color: '#e9f8fb', fizz: 0, kcal: 0, caffeine: 0, price: 69 },
  { id: 'soda', name: 'Sparkling water', note: 'Fine, lively bubbles', color: '#eef9ff', fizz: 0.8, kcal: 0, caffeine: 0, price: 79 },
  { id: 'tonic', name: 'Light tonic', note: 'Bittersweet quinine', color: '#f3f6ee', fizz: 0.7, kcal: 28, caffeine: 0, price: 89 },
  { id: 'coconut', name: 'Coconut water', note: 'Tender, naturally sweet', color: '#f4f1e4', fizz: 0, kcal: 45, caffeine: 0, price: 99 },
  { id: 'green-tea', name: 'Green tea', note: 'Cold-steeped sencha', color: '#d8e9a6', fizz: 0, kcal: 2, caffeine: 25, price: 89 },
  { id: 'cold-brew', name: 'Cold brew', note: 'Slow-dripped coffee', color: '#5a3320', fizz: 0, kcal: 5, caffeine: 140, price: 119 },
]

export const FLAVOURS: Flavour[] = [
  { id: 'lemon', name: 'Lemon', color: '#ffe14d', kcal: 4, sugar: 1 },
  { id: 'lime', name: 'Lime', color: '#a6e05a', kcal: 4, sugar: 1 },
  { id: 'orange', name: 'Orange', color: '#ff9a1f', kcal: 18, sugar: 4 },
  { id: 'grapefruit', name: 'Grapefruit', color: '#ff8a80', kcal: 14, sugar: 3 },
  { id: 'yuzu', name: 'Yuzu', color: '#f8e46a', kcal: 6, sugar: 1 },
  { id: 'mango', name: 'Mango', color: '#ffb32b', kcal: 32, sugar: 7 },
  { id: 'pineapple', name: 'Pineapple', color: '#ffd84a', kcal: 24, sugar: 5 },
  { id: 'strawberry', name: 'Strawberry', color: '#ff4d6d', kcal: 12, sugar: 3 },
  { id: 'berry', name: 'Blueberry', color: '#5b4fc9', kcal: 14, sugar: 3 },
  { id: 'peach', name: 'Peach', color: '#ffad8a', kcal: 18, sugar: 4 },
  { id: 'cherry', name: 'Cherry', color: '#c8102e', kcal: 16, sugar: 4 },
  { id: 'hibiscus', name: 'Hibiscus', color: '#e8306e', kcal: 2, sugar: 0 },
  { id: 'cucumber', name: 'Cucumber', color: '#bfe8a0', kcal: 2, sugar: 0 },
  { id: 'mint', name: 'Mint', color: '#7fd99b', kcal: 1, sugar: 0 },
  { id: 'ginger', name: 'Ginger', color: '#e8c27a', kcal: 3, sugar: 0 },
]
export const flavourById = Object.fromEntries(FLAVOURS.map((f) => [f.id, f])) as Record<Garnish, Flavour>

export const SWEET = ['None', 'Light', 'Classic', 'Sweet'] as const
export const ICE = ['No ice', 'Some', 'Lots'] as const
export const GLASSES: { id: Vessel; name: string }[] = [
  { id: 'glass', name: 'Highball' },
  { id: 'coupe', name: 'Coupe' },
  { id: 'jar', name: 'Jar' },
]
export const SIZES = [
  { label: 'Regular', ml: 300, add: 0 },
  { label: 'Large', ml: 500, add: 60 },
]
export const MAX_FLAVOURS = 3

export interface Mix {
  base: number
  flavours: number[]
  sweet: number
  ice: number
  glass: number
}

export const DEFAULT_MIX: Mix = { base: 1, flavours: [1, 13], sweet: 1, ice: 1, glass: 0 }

/* ---- encode / decode for share links and cart ids ---- */
export function encodeMix(m: Mix) {
  return [m.base, m.flavours.join('.'), m.sweet, m.ice, m.glass].join('-')
}
export function decodeMix(code: string | null | undefined): Mix | null {
  if (!code) return null
  const [b, f, s, i, g] = code.split('-')
  const n = (x: string, max: number) => {
    const v = Number(x)
    return Number.isInteger(v) && v >= 0 && v < max ? v : null
  }
  const base = n(b, BASES.length)
  const sweet = n(s, SWEET.length)
  const ice = n(i, ICE.length)
  const glass = n(g, GLASSES.length)
  const flavours = (f ?? '')
    .split('.')
    .filter(Boolean)
    .map((x) => n(x, FLAVOURS.length))
    .filter((x): x is number => x !== null)
  if (base === null || sweet === null || ice === null || glass === null) return null
  return { base, flavours: [...new Set(flavours)].slice(0, MAX_FLAVOURS), sweet, ice, glass }
}

/* ---- derived values ---- */
export function mixColors(m: Mix) {
  const base = BASES[m.base]
  const fl = m.flavours.map((i) => FLAVOURS[i])
  let liquid = base.color
  // each flavour tints the base; the first one most
  // the first flavour leads; later ones only tint, so reds and greens don't turn muddy
  fl.forEach((f, k) => (liquid = mixColor(liquid, f.color, [0.66, 0.2, 0.12][k] ?? 0.1)))
  if (base.id === 'cold-brew') liquid = mixColor(liquid, base.color, 0.55)
  const accent = fl[0] ? mixColor(fl[0].color, '#000000', 0.12) : '#19c2a0'
  const deep = mixColor(liquid, '#0b1220', 0.78)
  return { liquid, accent, deep, label: mixColor(liquid, '#ffffff', 0.85) }
}

const ADJ: Record<string, string> = {
  still: 'Calm',
  soda: 'Sparkling',
  tonic: 'Bitter',
  coconut: 'Island',
  'green-tea': 'Garden',
  'cold-brew': 'Midnight',
}
export function mixName(m: Mix) {
  const fl = m.flavours.map((i) => FLAVOURS[i].name)
  const adj = ADJ[BASES[m.base].id]
  if (fl.length === 0) return `${adj} Pour`
  if (fl.length === 1) return `${adj} ${fl[0]}`
  if (fl.length === 2) return `${fl[0]} & ${fl[1]}`
  return `${fl[0]}, ${fl[1]} & ${fl[2]}`
}

export function mixStats(m: Mix, size = 0) {
  const k = SIZES[size].ml / 300
  const base = BASES[m.base]
  const fl = m.flavours.map((i) => FLAVOURS[i])
  const sugarAdd = [0, 6, 12, 20][m.sweet]
  const sugar = Math.round((fl.reduce((n, f) => n + f.sugar, 0) + sugarAdd) * k)
  const kcal = Math.round((base.kcal + fl.reduce((n, f) => n + f.kcal, 0) + sugarAdd * 4) * k)
  const caffeine = Math.round(base.caffeine * k)
  return { kcal, sugar, caffeine }
}

export function mixPrice(m: Mix, size = 0) {
  return BASES[m.base].price + m.flavours.length * 20 + SIZES[size].add
}

/** A full Product built from a mix, so the bag, cards and 3D can use it. */
export function mixProduct(m: Mix): Product {
  const code = encodeMix(m)
  const base = BASES[m.base]
  const fl = m.flavours.map((i) => FLAVOURS[i])
  const stats = mixStats(m)
  const garnish: Garnish[] = fl.length ? fl.map((f) => f.id) : ['ice']
  return {
    id: `mix-${code}`,
    name: mixName(m),
    tagline: `Your Mix Lab blend`,
    category: 'mocktails',
    vessel: GLASSES[m.glass].id,
    description: `${base.name}${fl.length ? ' with ' + fl.map((f) => f.name.toLowerCase()).join(', ') : ''}. ${SWEET[m.sweet]} sweetness, ${ICE[m.ice].toLowerCase()}.`,
    notes: [base.name, fl[0]?.name ?? 'Pure', SWEET[m.sweet] + ' sweet'],
    ingredients: [base.name, ...fl.map((f) => f.name), ...(m.sweet ? ['Cane sugar'] : [])],
    colors: mixColors(m),
    garnish,
    sizes: SIZES.map((s, i) => ({ label: s.label, ml: s.ml, price: mixPrice(m, i) })),
    nutrition: stats,
    tags: [
      'vegan',
      ...(base.fizz > 0 ? (['sparkling'] as const) : []),
      ...(stats.caffeine > 0 ? (['caffeinated'] as const) : (['no-caffeine'] as const)),
      ...(m.sweet === 0 ? (['zero-sugar'] as const) : []),
    ],
    fizz: base.fizz,
    rating: 5,
  }
}

export const isMixId = (id: string) => id.startsWith('mix-')
export const mixFromId = (id: string) => (isMixId(id) ? decodeMix(id.slice(4)) : null)

export function randomMix(): Mix {
  const r = (n: number) => Math.floor(Math.random() * n)
  const count = 1 + r(3)
  const flavours = new Set<number>()
  while (flavours.size < count) flavours.add(r(FLAVOURS.length))
  return { base: r(BASES.length), flavours: [...flavours], sweet: r(SWEET.length), ice: r(ICE.length), glass: r(GLASSES.length) }
}
