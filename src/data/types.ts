export type ZoneId = 'still' | 'fresh' | 'fizz' | 'brew' | 'charge' | 'social'

export type CategoryId =
  | 'soft-drinks'
  | 'sparkling-water'
  | 'flavoured-water'
  | 'fruit-juices'
  | 'lemonade'
  | 'smoothies'
  | 'iced-tea'
  | 'cold-coffee'
  | 'energy-drinks'
  | 'mocktails'

/** Silhouette used by the 2D art and (later) the 3D lathe profiles. */
export type Vessel = 'can' | 'slim' | 'bottle' | 'glass' | 'cup' | 'coupe' | 'jar'

export interface Zone {
  id: ZoneId
  index: string
  name: string
  mood: string
  line: string
  accent: string
  deep: string
  liquid: string
  glow: string
  /** soft page wash used as section background */
  wash: [string, string]
}

export interface Category {
  id: CategoryId
  name: string
  short: string
  zone: ZoneId
  vessel: Vessel
  blurb: string
}

export interface Size {
  label: string
  ml: number
  price: number
}

export interface Product {
  id: string
  name: string
  tagline: string
  category: CategoryId
  vessel: Vessel
  description: string
  notes: [string, string, string]
  ingredients: string[]
  colors: {
    liquid: string
    accent: string
    deep: string
    label: string
  }
  /** pieces that float around the product (emoji-free names; art is drawn) */
  garnish: Garnish[]
  sizes: Size[]
  nutrition: { kcal: number; sugar: number; caffeine: number }
  tags: Tag[]
  fizz: number // 0..1 how carbonated (drives bubbles)
  rating: number
  featured?: boolean
  isNew?: boolean
}

export type Tag = 'zero-sugar' | 'vegan' | 'caffeinated' | 'sparkling' | 'cold-pressed' | 'high-protein' | 'no-caffeine'

export type Garnish =
  | 'lemon'
  | 'lime'
  | 'orange'
  | 'grapefruit'
  | 'mint'
  | 'berry'
  | 'strawberry'
  | 'mango'
  | 'pineapple'
  | 'peach'
  | 'cucumber'
  | 'ginger'
  | 'coffee'
  | 'ice'
  | 'leaf'
  | 'hibiscus'
  | 'cherry'
  | 'bolt'
  | 'banana'
  | 'yuzu'
