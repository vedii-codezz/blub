# Blub

**Play it:** https://vedii-codezz.github.io/blub/

A cozy virtual pet in your browser. Blub is an original chubby pixel-art penguin with an expressive face. Feed it, play with it, clean it, put it to bed.

## Overview
- **Pet:** Blub, one original penguin character (chubby, big square eyes, tiny flippers).
- **Core loop:** Feed · Play · Clean · Sleep.
- **Needs:** Hunger, Fun, Cleanliness, Energy. They decay slowly over time; mood shows on Blub's face.
- **Look:** Low-poly Three.js penguin rendered into a 64×64 square and upscaled (about 32×32 pixels of penguin), with a 1px black outline and a pixel-art face sprite layer.
- **Saving:** Browser localStorage (MVP). GitHub Gist sync is a later milestone (TODO).
- **Mini-game:** snack catch. Slide Blub to catch falling fish and shrimp.

## Target users
- Personal / portfolio project (author + anyone who visits the demo).
- Not targeting a formal audience; no accounts, no kid-specific compliance (assumption, see [SPEC](docs/SPEC.md)).

## Problem
Small, calm, low-pressure pet-care toy that runs in a tab with nothing to install. Also a showcase of a pixelated-3D look in the browser.

## Tech stack
| Area | Choice |
|---|---|
| Language | TypeScript |
| Build | Vite |
| Rendering | Three.js + pixel post-process |
| UI | Plain HTML/CSS overlay (no framework) |
| Storage | localStorage (MVP) → GitHub Gist (later) |
| Tests | Vitest |

Details: [ARCHITECTURE](docs/ARCHITECTURE.md).

## Docs
- [SPEC](docs/SPEC.md) · [DESIGN](docs/DESIGN.md) · [ARCHITECTURE](docs/ARCHITECTURE.md)
- [DATA_MODEL](docs/DATA_MODEL.md) · [API](docs/API.md) · [TASKS](docs/TASKS.md) · [AGENTS](AGENTS.md)

## Setup
Needs Node.js (developed on 26).
```
npm install
npm run dev     # dev server at http://localhost:5173/blub/
npm run build   # type-check + production build in dist/
npm run preview # serve dist/ at http://localhost:4173/blub/
npm test        # Vitest
npm run lint    # ESLint + Prettier check
```

## Deploy
A push to `main` runs lint, tests and the build, then publishes `dist/` to GitHub Pages (`.github/workflows/deploy.yml`).

Before the first run, set **Settings > Pages > Source: GitHub Actions** in the repository. The live URL works after the first successful run.

The `/blub/` path comes from `base` in `vite.config.ts`; change it if the repository is renamed.

## License
TODO.
