# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Faro Central** (formerly Pregón; storage keys and repo still say `pregon`) — a classifieds site for the Valle Sagrado (Urubamba, Cusco, Peru). UI text, code comments and identifiers are in Spanish; keep new user-facing text in Spanish. It is currently a **front-end-only demo**: no server or database, all data lives in the browser's `localStorage`, seeded with fake data.

Business model baked into the code: each ad costs S/ 5 for 7 days (`AD_DAYS`), featuring ("destacar") costs S/ 3 more. All ads are free during the launch promo (`PROMO_END` in `src/lib/config.ts`). Categories with `free: true` (`personas` = missing people, `mascotas` = lost pets) are always free — "ayuda social"; use `isSocial` / `isFreeNow` from `format.ts` for pricing decisions. The `'social'` pseudo-category in search filters matches both, and `AyudaSocial.tsx` is a modal (mounted in `Layout.astro`) that lists them, auto-opening once per session. Advertisers never self-publish — they submit a request (`/anunciate`) and the owner reviews, charges (Yape/Plin/cash) and publishes from `/admin`.

## Commands

```bash
npm install
npm run dev       # http://localhost:4321 (also defined as "pregon-dev" in .claude/launch.json)
npm run build     # static site → dist/
npm run preview   # serve the build
npx tsc --noEmit  # type check .ts/.tsx (`npm run check` / astro check refuses TypeScript 7); there are no tests or linter
```

Node 20+ locally; Netlify builds with Node 22 (`netlify.toml`, publishes `dist/`).

## Architecture

- **Astro 7 static site + React 19 islands.** Each page in `src/pages/*.astro` is a thin shell that mounts one React component with `client:only="react"` (plus a fallback slot). There is no SSR of app content — everything renders client-side because all data comes from `localStorage`. `Layout.astro` provides header/footer/mobile nav and mounts `HeaderActions` and `Toaster` islands.
- **Routing uses query strings, not dynamic routes**: ad detail is `/anuncio?id=PG-00412`; search filters are serialized into the URL (`src/lib/search.ts` `filtersFromUrl`/`filtersToQuery`). Redirects `/publicar → /anunciate` and `/panel → /admin` live in `astro.config.mjs`. Build internal links with `url()` from `src/lib/format.ts` (respects `BASE_URL`).
- **Single global store** — `src/lib/store.ts`:
  - One `State` object persisted as JSON under `localStorage` key `pregon:v3` (with a `v: 3` version check; bump the key/version if the shape changes incompatibly — mismatches reset to seed data).
  - `setState(fn)` is immutable-update style, persists first and only commits/notifies if the write succeeds (quota errors surface a toast — photos are stored as compressed data URLs, so space is a real limit).
  - React reads via `useStore(selector)` (`useSyncExternalStore`). Selectors must return existing slices of state, not freshly built arrays/objects, or they'll cause infinite re-renders. Cross-tab sync works through the `storage` event.
  - Domain actions (`patchAd`, `renewAd`, `boostAd`, `addRequest`, `trackView`, favourites, alerts…) are exported from here. The README's roadmap is to swap this module for a real backend **keeping its interface**, so put data access here rather than in components.
- **Domain types and seed data** — `src/lib/data.ts` (categories, districts, `Ad`/`AdRequest`/`Report` types, prices, seed generators). Ad "live" status (active / expiring / expired…) is derived from timestamps in `format.ts` (`liveStatus`, `isPublic`), not stored.
- **Admin** — `src/components/admin/`. Login is a client-side check against `DEMO_ADMIN` in `src/lib/config.ts` with a `sessionStorage` flag (insecure by design for the demo). `src/lib/sim.ts` runs a fake-activity simulation (views, WhatsApp clicks, new requests) while the panel is open, toggled by `settings.simulate`.
- **Maps** — Leaflet + OpenStreetMap in `MapView.tsx`; must stay client-only.
- **Styling** — hand-written CSS in `src/styles/global.css`, neo-brutalist look (thick borders, hard shadows); navy/yellow palette via CSS vars (`--night`, `--ink`, `--blue`, `--y`, `--y2`) — use the vars, not hex literals. The logo is `src/components/LogoMark.astro` (lighthouse in a hexagon) and `public/favicon.svg`, fonts Archivo + Space Mono via Fontsource. No CSS framework.
- TypeScript uses Astro's `strict` preset.
