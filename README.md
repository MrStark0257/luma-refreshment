<div align="center">

# LUMA · The Refreshment Spectrum

**A premium, 3D-first showcase website for a fictional drinks brand.**

**Live site:** https://sanchitsharma217-arch.github.io/luma-refreshment/

Sodas, juices, energy drinks, sparkling and flavoured water, iced tea, lemonade,
cold coffee, smoothies and mocktails: 31 drinks, each built as a live 3D product
you can scroll through, spin, pour and mix.

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r187-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Frontend only](https://img.shields.io/badge/backend-none-2ea44f)

![The Spectrum stage: Cola Noir can in the Fizz zone](docs/screenshots/spectrum.jpg)

</div>

> **Demo project.** There is no backend, database, login or payment. Every product
> is static data, and the bag, favourites and compare list live in your browser.

---

## Highlights

- **Real 3D products, no downloaded models.** Cans, bottles, jars, cups, glasses
  and coupes are generated in code (lathe profiles), with ring-pull lids, ribbed
  caps, straws, sleeves and rim garnishes.
- **Packaging painted at runtime.** Every label (brand, flavour, badges, tasting
  notes, nutrition panel, barcode) is drawn on a canvas from the product data,
  including hand-drawn fruit and leaf illustrations.
- **A scroll story on the home page.** Hero slider, then the Spectrum (6 mood
  zones), an ingredient burst that reacts to scroll speed, and a pour scene
  where the bottle tips and fills a glass as you scroll.
- **Live liquid.** The liquid stays level when a vessel tilts, wobbles when it
  moves, and fizzy drinks get rising bubbles.
- **Mix Lab.** Pick a base and up to three flavours and watch your drink build
  in 3D. Every mix gets its own name, label, price and share link.
- **A full shop.** Category, tag and text filters, sorting, quick view, compare
  up to 3 drinks side by side, favourites, recently viewed, bag and a demo
  checkout.
- **Product photos from the 3D models.** Shop cards and lists show snapshots of
  the same 3D drinks, taken in the browser and cached, so every page matches.
- **Liquid feel everywhere.** Page changes wash over like liquid, heroes end in
  a moving wave, added drinks fly into the bag as a coloured drop, and optional
  sound (off by default).
- **Responsive and light.** Tested at phone, tablet and desktop sizes. The 3D
  chunk is lazy-loaded, canvases pause when off-screen, and resolution adapts
  to the frame rate. Without WebGL, everything falls back to SVG artwork.

## Screenshots

| The pour | The shop |
| --- | --- |
| ![Pour scene: a bottle filling a glass as you scroll](docs/screenshots/pour.jpg) | ![Shop grid with 3D product photos](docs/screenshots/shop.jpg) |

| Mix Lab |
| --- |
| ![Mix Lab: build your own drink in 3D](docs/screenshots/mix-lab.jpg) |

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/MrStark0257/luma-refreshment.git
cd luma-refreshment
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run typecheck` | Run the TypeScript checks only |

## Pages

| Page | Route | What's there |
| --- | --- | --- |
| Home | `#/` | Preloader, 3D hero slider, Spectrum, ingredient burst, pour, line-up |
| Shop | `#/shop` | Filters, search, sort, quick view, compare, favourites |
| Product | `#/product/:id` | Drag-to-spin 3D drink, sizes, nutrition, related drinks |
| Collections | `#/collections/:zone` | One page per mood: Still, Fresh, Fizz, Brew, Charge, Social |
| Mix Lab | `#/mix-lab` | Build a drink in 3D, share it, add it to the bag |
| Story | `#/about` | Brand story and process |
| Contact | `#/contact` | Map, FAQ and contact form (demo) |
| Checkout | `#/checkout` | Demo checkout, no payment taken |

The site uses hash routing, so it runs on any static host without server rules.

## Tech stack

| Area | Tools |
| --- | --- |
| App | React 19, TypeScript, React Router |
| 3D | three.js, React Three Fiber, drei, custom GLSL shaders |
| Motion | GSAP + ScrollTrigger, Lenis smooth scroll, Web Animations API |
| Styling | Tailwind CSS v4 tokens + hand-written CSS |
| State | zustand (saved to `localStorage`) |
| Sound | Web Audio API (synthesised, no audio files) |
| Build | Vite |
| Fonts | Unbounded, Manrope, Instrument Serif (self-hosted via Fontsource) |

## Project structure

```text
src/
├── data/         31 products, 10 categories, 6 zones, Mix Lab options
├── store/        bag, favourites, compare, recently viewed, theme, toasts, sound setting
├── lib/          smooth scroll, product photo cache, colour and format helpers,
│                 sound.ts (interface sounds)
├── components/   nav, cards, quick view, compare, cart drawer, Spectrum, stages,
│                 Delight.tsx (page wipe, fly-to-bag drop, cursor, sound toggle),
│                 Liquid.tsx (wave edges, rising bubbles)
├── pages/        Home, Shop, Product, Collection, Mix Lab, About, Contact, Checkout
├── three/        the 3D layer
│   ├── profiles.ts     vessel shapes (can, slim can, bottle, jar, cup, glass, coupe)
│   ├── parts.ts        can lids, ring-pulls, ribbed caps
│   ├── labels.ts       runtime-painted packaging
│   ├── art2d.ts        fruit and leaf illustrations for labels
│   ├── materials.ts    glass, liquid, metal and bubble materials
│   ├── Vessel3D.tsx    one drink, fully assembled
│   ├── HomeScene.tsx   the fixed home canvas driven by scroll
│   ├── Burst.tsx       ingredient burst
│   ├── Pour.tsx        pour stream and filling glass
│   ├── MixScene.tsx    Mix Lab glass
│   └── ShotStudio.tsx  takes product photos for cards
└── styles/       tokens, layout, components, pages,
                  delight.css (transitions, waves, bubbles, cursor, footer fill)
```

## How it works

- **One canvas for the home story.** Each scroll stage writes its progress into a
  shared `RIG` object, and a single fixed canvas reads it every frame to pose the
  drink. The canvas stops rendering once you scroll past the story.
- **Mixes need no server.** A Mix Lab drink is encoded in the URL
  (`#/mix-lab?m=…`) and in its bag id, so it survives reloads and share links.
- **Product photos.** A hidden canvas photographs each 3D drink once and keeps the
  image in the browser cache. If you change how products look, bump `VERSION` in
  `src/lib/shots.ts` so the photos are retaken.
- **Safe saved data.** What's saved in the browser is checked on load, so an old
  or broken bag item can't break a page. The page theme only updates when a
  colour actually changes, which keeps scrolling smooth.

## Design system

- **Dual-tone colour.** Each Spectrum zone pairs a deep shade of its own colour
  (used for text and buttons instead of black) with a two-hue background blend,
  e.g. Still: forest green on mint → soft lime. Zone pairs live in `DUO` in
  `components/Spectrum.tsx`; Charge keeps its dark stage.
- **Drink colours drive the page.** Every product has `liquid`, `accent` and
  `deep` colours. They tint its card, product page, quick view and the area
  below the fold, and set the page accent while it is on screen.
- **Depth.** Cards have a thin edge and a layered shadow tinted with the drink's
  colour; the "promise" strip on the home page is a dark band.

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
| Sound | **Off by default.** Toggle in the nav (desktop) or footer (all screens). Drop and fizz on add to bag; Mix Lab flavours and bases have their own sounds |

**Accessibility.** With "reduce motion" turned on in the operating system, the
page wipe, flying drop, bubbles, wave movement and headline animation are
switched off; colours and layout stay the same. Sound never plays unless the
visitor turns it on.

## Privacy

This demo is built to collect nothing.

- **No network requests.** The site makes no calls to any server, API or
  third-party service. Fonts are bundled with the site (Fontsource), and the
  contact page map is an SVG illustration, not a map service.
- **No tracking.** No analytics, advertising or tracking scripts, and no cookies.
- **Forms keep nothing.** The contact form, newsletter sign-up and checkout only
  validate what is typed and show a confirmation. Nothing is sent or saved, and
  no payment details are ever asked for.
- **What stays in your browser** (on your own device only, never sent anywhere):

  | Storage | Key | Contents |
  | --- | --- | --- |
  | `localStorage` | `luma-demo` | Bag, favourites, compare list, recently viewed drinks, sound on/off |
  | `sessionStorage` | `luma-poured` | Whether the intro animation has already played this session |
  | Cache Storage | `luma-shots-v2` | Product "photos" rendered on your device from the 3D models |

- **Clearing it.** Clearing site data for the page in the browser settings
  removes all of the above.

If you fork or deploy this project, keep it that way: do not add analytics,
embeds or remote fonts without updating this section and telling visitors.

## Deploy

Pushing to `main` deploys automatically to GitHub Pages
(`.github/workflows/deploy.yml`): the workflow runs `npm ci` and
`npm run build`, then publishes `dist/`. Turn it on under
**Settings → Pages → Source: GitHub Actions**.

To host elsewhere, run `npm run build` and upload the `dist/` folder to any
static host: Netlify, Vercel, Cloudflare Pages or S3.

## Browser support

Tested in Chromium-based browsers at 375, 768, 914, 1100, 1440 and 1920 px
widths. Without WebGL every 3D scene shows its SVG illustration instead. Not yet
tested on Safari or on real phones: with 3D, smooth scrolling and the animation
layer running together, mid-range phones are the main thing to check.

## Contributors

- [@MrStark0257](https://github.com/MrStark0257)
- [@sanchitsharma217-arch](https://github.com/sanchitsharma217-arch)

---

<div align="center">
<sub>LUMA is a fictional brand made for this demo. All products, prices and nutrition values are made up.</sub>
</div>
