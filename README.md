# NOCTIS

Minimal single-page scrollytelling website for **NOCTIS**, a fictional electric car brand. Built with plain HTML, CSS, and vanilla JavaScript only — no frameworks, no build tools, no npm packages.

## Run Locally

Serve the folder from any local HTTP server (for example VS Code Live Server, or Python):

```bash
python -m http.server 8765
```

Then open `http://localhost:8765/`.

## Files

- `index.html` — Semantic page structure, preloader, navigation, hero, statement, dismantle, lineup accordion, reserve modal, and footer.
- `styles.css` — Design tokens, flat styling (no gradients, blurs, or shadows), sticky canvas stages, responsive portrait layout, and `prefers-reduced-motion` fallback.
- `main.js` — Single `requestAnimationFrame` canvas scrollytelling engine, staged frame preloader, headlight cursor, film grain, scroll-driven overlays, and lineup accordion.
- `config.js` — Single source of truth for section heights, chapter ranges, frame counts/paths, dismantle callout coordinates, and lineup specs.
- `assets/frames/` — Optimized WebP sequences:
  - `hero/` (479 frames, 1280×720) & `hero-mobile/` (479 frames, 960×540)
  - `dismantle/` (192 frames, 1280×720) & `dismantle-mobile/` (192 frames, 960×540)

## Lineup Images

Lineup models currently use `assets/frames/dismantle/frame_0001.webp` as placeholder. Drop right-facing 1600px WebP studio shots into `assets/cars/` (`gt-e.webp`, `s.webp`, `x.webp`, `r.webp`, `one.webp`), update each model's `image` path in `config.js`, and set `closedObjectPosition` to `'82% 56%'`.
