# LUMA: The Refreshment Spectrum (demo)

A frontend-only showcase site for a fictional beverage brand. No backend, database, auth, or payment: all data is static (`src/data/catalog.ts`) and the bag is stored in `localStorage`.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/ (hash routing: host anywhere)
```

## Stack

Vite · React 19 · TypeScript · Tailwind v4 (tokens) + plain CSS · zustand · GSAP + ScrollTrigger · Lenis · three.js / react-three-fiber + drei

## Structure

```
src/
  data/        catalog (6 zones, 10 categories, 31 products), Mix Lab
               options + mix encoding, types
  store/       zustand store: theme, bag, favourites, compare, toast
  lib/         smooth scroll, colour + format helpers, reveal/theme hooks
  components/  Nav, MobileMenu, CartDrawer, Footer, Toast, ProductCard,
               VesselArt (SVG vessels), GarnishArt (SVG garnish), Icon, Logo
  three/       3D layer: rig (scroll → pose), lathe profiles for 7 vessel
               shapes, canvas-painted labels, liquid/glass/bubble shaders,
               Vessel3D, SwapVessel (drain → spin → refill), HomeScene
               (fixed canvas), ProductViewer (drag to spin), Lighting,
               Burst + ingredients (3D fruit/leaves/ice), Pour (stream
               shader, filling glass, splash), MixScene (Mix Lab glass)
  pages/       Home, Shop, ProductPage, Collection, MixLab, About,
               Contact, Checkout (demo), NotFound
  styles/      global tokens, layout, components, pages
```

## Roadmap

1. ✅ Foundation: tokens, data, routing, nav, bag, footer, pages
2. ✅ 3D core: shared canvas, procedural vessels, liquid shader, scroll rig, Spectrum stage, product viewer
3. ✅ Home scroll story: preloader, ingredient burst, pour, Mix Lab
4. ✅ Shop extras: compare dock + side-by-side modal, quick view, saved filter, recently viewed
5. ✅ Supporting pages: About (process story, stats), Contact (map, FAQ), collection showcases, 404
6. ✅ Responsive + performance: overflow sweep at 375/768/1440, off-screen canvases pause, resolution adapts to frame rate
7. ✅ Polish: per-page titles, share meta, no-JS message

## 3D notes

- No model or HDR downloads: every vessel is a lathe profile (`src/three/profiles.ts`) and lighting is built from drei light-formers.
- The 3D chunk is lazy-loaded; an SVG poster shows first, and remains the fallback when WebGL isn't available.
- The liquid stays level in world space when a vessel tilts, and wobbles when it moves.
- The home canvas stops rendering and hides itself after the Spectrum stage.
- Home story order: hero → Spectrum (6 zones) → ingredient burst → pour → rest of the page. Each stage writes its progress into `RIG`; one fixed canvas reads it.
- Mix Lab blends live entirely in the URL (`#/mix-lab?m=…`) and in cart ids (`mix-…`), so they survive reloads and share links with no backend.
- The preloader shows once per browser session (sessionStorage).

## What's in the demo

| Page | Highlights |
| --- | --- |
| Home `#/` | Preloader, 3D hero slider, Spectrum stage (6 zones), ingredient burst, scroll-driven pour |
| Shop `#/shop` | Category, tag, search and sort filters; saved filter; quick view; compare up to 3 |
| Product `#/product/:id` | Drag-to-spin 3D drink, sizes, nutrition scaled by size, related + recently viewed |
| Collections `#/collections/:zone` | One page per mood with stats and showcase |
| Mix Lab `#/mix-lab` | Build a drink in 3D; share link; goes into the bag |
| About, Contact, Checkout | Story and process, map + FAQ, demo checkout (no payment) |

Everything is static: no backend, no accounts, no payments. The bag, favourites, compare list and recently viewed are saved in the browser (`localStorage`).

## Deploy

`npm run build` and upload `dist/` to any static host (Netlify, Vercel, GitHub Pages, S3). Hash routing means no server rewrites are needed.

## Browser support

Tested in Chromium at 375, 768 and 1440 px widths. Without WebGL every 3D scene falls back to its SVG illustration. Not yet tested on Safari or real phones.

## Product models and photos

- Every drink is a procedural 3D model (`src/three/`): can ends with a ring-pull, ribbed bottle caps, thick-based glasses, kraft sleeves on coffee cups, condensation drops, and labels painted at runtime (`labels.ts`, illustrations in `art2d.ts`).
- Shop cards, quick view, compare and the bag show **photos of those 3D models**, taken in the browser by a hidden studio canvas (`three/ShotStudio.tsx`) and kept in the browser cache. After changing how products look, bump `VERSION` in `src/lib/shots.ts` so the photos are retaken.
- Without WebGL, the flat SVG drawings (`components/VesselArt.tsx`) are used instead.
