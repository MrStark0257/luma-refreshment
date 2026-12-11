# LUMA: The Refreshment Spectrum (demo)

**Live site:** https://sanchitsharma217-arch.github.io/luma-refreshment/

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
  store/       zustand store: theme, bag, favourites, compare, toast,
               sound setting
  lib/         smooth scroll, colour + format helpers, reveal/theme hooks,
               sound (interface sounds synthesised with Web Audio)
  components/  Nav, MobileMenu, CartDrawer, Footer, Toast, ProductCard,
               VesselArt (SVG vessels), GarnishArt (SVG garnish), Icon, Logo,
               Delight (page wipe, fly-to-bag drop, cursor, sound toggle),
               Liquid (wave edges, rising bubbles)
  three/       3D layer: rig (scroll → pose), lathe profiles for 7 vessel
               shapes, canvas-painted labels, liquid/glass/bubble shaders,
               Vessel3D, SwapVessel (drain → spin → refill), HomeScene
               (fixed canvas), ProductViewer (drag to spin), Lighting,
               Burst + ingredients (3D fruit/leaves/ice), Pour (stream
               shader, filling glass, splash), MixScene (Mix Lab glass)
  pages/       Home, Shop, ProductPage, Collection, MixLab, About,
               Contact, Checkout (demo), NotFound
  styles/      global tokens, layout, components, pages,
               delight (transitions, waves, bubbles, cursor, footer fill)
```

## Roadmap

1. ✅ Foundation: tokens, data, routing, nav, bag, footer, pages
2. ✅ 3D core: shared canvas, procedural vessels, liquid shader, scroll rig, Spectrum stage, product viewer
3. ✅ Home scroll story: preloader, ingredient burst, pour, Mix Lab
4. ✅ Shop extras: compare dock + side-by-side modal, quick view, saved filter, recently viewed
5. ✅ Supporting pages: About (process story, stats), Contact (map, FAQ), collection showcases, 404
6. ✅ Responsive + performance: overflow sweep at 375/768/1440, off-screen canvases pause, resolution adapts to frame rate
7. ✅ Polish: per-page titles, share meta, no-JS message
8. ✅ Visual refresh: richer drink colours, dual-tone zones, deeper cards and shadows, stronger text
9. ✅ Delight layer: liquid page transitions, wave edges, fly-to-bag drop, headline weight animation, cursor companion, bubbles, living footer, optional sound
10. ✅ Hardening: saved data is checked on load (stale bag items can't break a page), theme updates only when a colour changes (smoother scrolling)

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

## Design system

- **Dual-tone colour.** Each Spectrum zone pairs a deep shade of its own colour (used for text and buttons instead of black) with a two-hue background blend, e.g. Still: forest green on mint → soft lime. Zone pairs live in `DUO` in `components/Spectrum.tsx`; Charge keeps its dark stage.
- **Drink colours drive the page.** Every product has `liquid`, `accent` and `deep` colours. They tint its card, product page, quick view and the area below the fold, and set the page accent while it is on screen.
- **Depth.** Cards have a thin edge and a layered shadow tinted with the drink's colour; the "promise" strip on the home page is a dark band.

## Interaction details

| Feature | What happens |
| --- | --- |
| Page transitions | Two liquid layers (accent, then deep) lift away with a wave edge on every page change |
| Wave edges | Coloured heroes end in a slowly moving wave that flows into the next section |
| Add to bag | A drop in the drink's colour flies from the click to the bag, which fills with that colour |
| Headlines | Large headings swell from thin to bold (variable font weight) as they appear |
| Cursor companion | Desktop mouse only: a droplet trails the cursor and reads View, Drag or + over cards, 3D drinks and add buttons. The system cursor stays visible |
| Bubbles | Rise through Fizz and Charge, and on sparkling drinks' product pages |
| Living footer | The giant LUMA fills like a glass with the colour of the last drink you viewed |
| Sound | **Off by default.** Toggle in the nav (desktop) or footer (all screens). Drop and fizz on add to bag; Mix Lab flavours and bases have their own sounds. Synthesised in the browser, no audio files |

**Accessibility.** With "reduce motion" turned on in the operating system, the page wipe, flying drop, bubbles, wave movement and headline animation are switched off; colours and layout stay the same. Sound never plays unless the visitor turns it on.

## Privacy

This demo is built to collect nothing.

- **No network requests.** The site makes no calls to any server, API or third-party service. Fonts are bundled with the site (Fontsource), and the contact page map is an SVG illustration, not a map service.
- **No tracking.** No analytics, advertising or tracking scripts, and no cookies.
- **Forms keep nothing.** The contact form, newsletter sign-up and checkout only validate what is typed and show a confirmation. Nothing is sent or saved, and no payment details are ever asked for.
- **What stays in your browser** (on your own device only, never sent anywhere):

  | Storage | Key | Contents |
  | --- | --- | --- |
  | `localStorage` | `luma-demo` | Bag, favourites, compare list, recently viewed drinks, sound on/off |
  | `sessionStorage` | `luma-poured` | Whether the intro animation has already played this session |
  | Cache Storage | `luma-shots-v2` | Product "photos" rendered on your device from the 3D models |

- **Clearing it.** Clearing site data for the page in the browser settings removes all of the above.

If you fork or deploy this project, keep it that way: do not add analytics, embeds or remote fonts without updating this section and telling visitors.

## Deploy

Pushing to `main` deploys automatically to GitHub Pages (`.github/workflows/deploy.yml`): the workflow runs `npm ci` and `npm run build`, then publishes `dist/`.

To host elsewhere, run `npm run build` and upload `dist/` to any static host (Netlify, Vercel, S3). Hash routing means no server rewrites are needed.

## Browser support

Tested in Chromium at 375, 768, 1440 and 1920 px widths. Without WebGL every 3D scene falls back to its SVG illustration. Not yet tested on Safari or real phones: with 3D, smooth scrolling and the animation layer running together, mid-range phones are the main thing to check before launch.

## Product models and photos

- Every drink is a procedural 3D model (`src/three/`): can ends with a ring-pull, ribbed bottle caps, thick-based glasses, kraft sleeves on coffee cups, condensation drops, and labels painted at runtime (`labels.ts`, illustrations in `art2d.ts`).
- Shop cards, quick view, compare and the bag show **photos of those 3D models**, taken in the browser by a hidden studio canvas (`three/ShotStudio.tsx`) and kept in the browser cache. After changing how products look, bump `VERSION` in `src/lib/shots.ts` so the photos are retaken.
- Without WebGL, the flat SVG drawings (`components/VesselArt.tsx`) are used instead.
