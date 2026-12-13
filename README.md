# Blub

A cozy virtual pet in your browser. Blub is a squishy, original amoeba-blob creature with an expressive pixel-art face. Feed it, play with it, clean it, put it to bed.

## Overview
- **Pet:** Blub, one original blob character (soft, deformable, big face).
- **Core loop:** Feed · Play · Clean · Sleep.
- **Needs:** Hunger, Fun, Cleanliness, Energy. They decay slowly over time; mood shows on Blub's face.
- **Look:** Three.js 3D blob rendered into a 192×192 square at low resolution and upscaled, plus a pixel-art face sprite layer drawn over it.
- **Saving:** Browser localStorage (MVP). GitHub Gist sync is a later milestone (TODO).
- **Later:** One mini-game (post-MVP).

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
npm run dev     # dev server
npm run build   # type-check + production build in dist/
npm test        # Vitest
npm run lint    # ESLint + Prettier check
```

## License
TODO.
