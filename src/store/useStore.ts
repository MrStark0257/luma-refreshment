import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { productById } from '../data/catalog'
import type { Product } from '../data/types'
import { mixFromId, mixProduct } from '../data/mix'

/** Catalogue product, or a Mix Lab blend rebuilt from its id. */
export function findProduct(id: string): Product | undefined {
  if (productById[id]) return productById[id]
  const m = mixFromId(id)
  return m ? mixProduct(m) : undefined
}

export interface CartLine {
  id: string
  size: number // index into product.sizes
  qty: number
}

/** Keep only saved items that still exist, so stale data can't break a page. */
function sanitize(saved: unknown): Partial<Pick<State, 'cart' | 'liked' | 'compare' | 'recent'>> {
  if (!saved || typeof saved !== 'object') return {}
  const s = saved as Record<string, unknown>
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!productById[x]) : [])
  const cart = Array.isArray(s.cart)
    ? (s.cart as CartLine[]).filter(
        (l) =>
          l &&
          typeof l.id === 'string' &&
          Number.isInteger(l.size) &&
          Number.isInteger(l.qty) &&
          l.qty > 0 &&
          !!findProduct(l.id)?.sizes[l.size],
      ).map((l) => ({ id: l.id, size: l.size, qty: Math.min(99, l.qty) }))
    : []
  return { cart, liked: ids(s.liked), compare: ids(s.compare).slice(0, 3), recent: ids(s.recent).slice(0, 8) }
}

interface State {
  // theme
  theme: { accent: string; deep: string; liquid: string; glow: string }
  setTheme: (t: Partial<State['theme']>) => void

  // cart
  cart: CartLine[]
  cartOpen: boolean
  add: (id: string, size?: number, qty?: number, quiet?: boolean) => void
  setQty: (id: string, size: number, qty: number) => void
  remove: (id: string, size: number) => void
  clear: () => void
  openCart: (open: boolean) => void
  bump: number // increments on every add (drives badge pop)
  lastAdded: string | null // id of the drink just added (colours the fly-to-bag drop)

  // compare + wishlist
  compare: string[]
  toggleCompare: (id: string) => void
  liked: string[]
  toggleLike: (id: string) => void
  compareOpen: boolean
  openCompare: (open: boolean) => void

  // quick view + recently viewed
  quick: string | null
  setQuick: (id: string | null) => void
  recent: string[]
  pushRecent: (id: string) => void

  // toast
  toast: { id: number; text: string } | null
  say: (text: string) => void

  // 3D layer ready (hides the SVG posters)
  gl: boolean
  setGl: (v: boolean) => void

  // menu
  menuOpen: boolean
  setMenu: (open: boolean) => void

  // optional interface sounds (off by default)
  sound: boolean
  setSound: (on: boolean) => void
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      theme: { accent: '#19c2a0', deep: '#0c5c52', liquid: '#bff3e6', glow: '#8ff0d8' },
      setTheme: (t) => {
        // called from scroll handlers: only update (and restyle the page) when a colour really changes
        const cur = get().theme
        if ((Object.keys(t) as (keyof State['theme'])[]).every((k) => t[k] === cur[k])) return
        set({ theme: { ...cur, ...t } })
      },

      cart: [],
      cartOpen: false,
      bump: 0,
      lastAdded: null,
      add: (id, size = 0, qty = 1, quiet = false) => {
        const cart = get().cart.slice()
        const i = cart.findIndex((l) => l.id === id && l.size === size)
        if (i >= 0) cart[i] = { ...cart[i], qty: Math.min(99, cart[i].qty + qty) }
        else cart.push({ id, size, qty })
        set({ cart, bump: get().bump + 1, lastAdded: id })
        if (!quiet) get().say(`${findProduct(id)?.name ?? 'Item'} added to your bag`)
      },
      setQty: (id, size, qty) =>
        set({
          cart: get()
            .cart.map((l) => (l.id === id && l.size === size ? { ...l, qty: Math.max(0, Math.min(99, qty)) } : l))
            .filter((l) => l.qty > 0),
        }),
      remove: (id, size) => set({ cart: get().cart.filter((l) => !(l.id === id && l.size === size)) }),
      clear: () => set({ cart: [] }),
      openCart: (cartOpen) => set({ cartOpen }),

      compare: [],
      toggleCompare: (id) => {
        const c = get().compare
        if (c.includes(id)) set({ compare: c.filter((x) => x !== id) })
        else if (c.length >= 3) get().say('Compare up to 3 drinks at a time')
        else {
          set({ compare: [...c, id] })
          if (c.length === 0) get().say('Added to compare. Pick up to 3.')
        }
      },
      compareOpen: false,
      openCompare: (compareOpen) => set({ compareOpen }),
      quick: null,
      setQuick: (quick) => set({ quick }),
      recent: [],
      pushRecent: (id) => set({ recent: [id, ...get().recent.filter((x) => x !== id)].slice(0, 8) }),
      liked: [],
      toggleLike: (id) => {
        const l = get().liked
        set({ liked: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] })
      },

      toast: null,
      say: (text) => set({ toast: { id: Date.now(), text } }),

      gl: false,
      setGl: (gl) => set({ gl }),

      menuOpen: false,
      setMenu: (menuOpen) => set({ menuOpen }),

      sound: false,
      setSound: (sound) => set({ sound }),
    }),
    {
      name: 'luma-demo',
      version: 1,
      partialize: (s) => ({ cart: s.cart, liked: s.liked, compare: s.compare, recent: s.recent, sound: s.sound }),
      // saved data may be from an older catalogue: drop what no longer exists
      merge: (saved, current) => ({
        ...current,
        ...sanitize(saved),
        sound: !!(saved as { sound?: unknown } | null)?.sound,
      }),
      migrate: (saved) => saved as State,
    },
  ),
)

/* Derived helpers */
export const cartCount = (cart: CartLine[]) => cart.reduce((n, l) => n + l.qty, 0)
export const cartTotal = (cart: CartLine[]) =>
  cart.reduce((n, l) => n + (findProduct(l.id)?.sizes[l.size]?.price ?? 0) * l.qty, 0)

/* Theme → CSS custom properties, written by subscription (no React re-render). */
if (typeof document !== 'undefined') {
  const apply = (t: State['theme']) => {
    const r = document.documentElement.style
    r.setProperty('--accent', t.accent)
    r.setProperty('--deep', t.deep)
    r.setProperty('--liquid', t.liquid)
    r.setProperty('--glow', t.glow)
  }
  apply(useStore.getState().theme)
  useStore.subscribe((s, prev) => {
    if (s.theme !== prev.theme) apply(s.theme)
  })
}
