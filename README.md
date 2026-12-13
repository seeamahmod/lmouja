# Lmouja — surf school & surf camp

Marketing site for Lmouja, a surf school and surf camp in Taghazout, Morocco.

Pages: Home, Lessons, Surf camp, Coaches, Packages, Surf report (spot guide, tide table, journal) and Book.

## Stack

- Static HTML, CSS and vanilla JS. No frameworks, no third-party scripts.
- `build.mjs` assembles pages from `src/pages` and shared `src/partials` into `dist/`.
- Self-hosted fonts (Plus Jakarta Sans, Manrope), WebP images, Nucleo icon sprite.
- Scroll reveals, split-word headlines, parallax, scale-on-scroll cards, marquee, page transitions. Respects `prefers-reduced-motion`.
- Strict CSP and security headers in `vercel.json`.

## Develop

```bash
npm run dev     # build and serve dist/ on http://localhost:4321
npm run build   # build to dist/
```

## License

Released under the MIT License. Copyright (c) 2026 Seeam Ahmod. You may reuse this code, but keep the copyright notice and credit the author.
