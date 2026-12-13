# AGENTS.md

## Project
Blub: browser virtual pet. Original chubby pixel-art penguin character (look: `docs/DESIGN.md`). Pixelated 3D look via Three.js. See [README](README.md) and `docs/`.

## Source of truth
- Features/scope: `docs/SPEC.md`. Don't build out-of-scope items.
- Visuals: `docs/DESIGN.md`. Data shape: `docs/DATA_MODEL.md`. Structure: `docs/ARCHITECTURE.md`.
- Work from `docs/TASKS.md`; tick boxes when done.
- If code and docs disagree, update the doc in the same change.

## Commands
| Command | Purpose |
|---|---|
| `npm install` | Install deps |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Serve the build locally |
| `npm test` | Vitest |
| `npm run lint` | ESLint + Prettier check |

## Conventions
- TypeScript strict. No `any` without a comment.
- Game logic in `src/game/` stays pure: no DOM, no Three.js, no `Date.now()` (take `now` as a param).
- Needs are 0–100, 100 = best; always clamp.
- Tunable numbers live in `src/game/config.ts`, not inline.
- Use the shared names: Needs (`hunger`, `fun`, `cleanliness`, `energy`), actions (Feed, Play, Clean, Sleep), Moods from DATA_MODEL.
- Colors come from the DESIGN.md palette; no new hex values without updating it.
- Dispose Three.js geometries/materials/textures you create.
- Small files, small functions, no new dependency for a few lines of code.

## Rules for AI-assisted work
- Smallest change that fully solves the task. No unrequested features, abstractions, or config.
- Blub stays original. Don't copy or imitate existing mascots, characters, or assets.
- No unlicensed art, fonts, or audio. Record the license of any asset added.
- Don't invent facts: mark unknowns `TODO` or list as assumptions.
- Add a test for new game logic (decay, actions, mood, save validation).
- Never store GitHub tokens in code, logs, or commits. Token handling is TODO until decided (M8).
- Storage errors must degrade to in-memory play, never crash.
- Ask before: adding a backend, adding a framework, changing the save schema without a migration.
- Commit only when asked.
