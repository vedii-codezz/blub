# ARCHITECTURE

## Overview
Static, client-only web app. No backend. All state lives in the browser; later optionally mirrored to a private GitHub Gist.

```
 UI (HTML/CSS)  --actions-->  Game logic (pure TS)  --state-->  Renderer (Three.js)
      ^                            |  ^
      |                            v  |
      +------ needs/mood ---- Storage adapter (localStorage | Gist later)
```

## Rendering approach
- Scene renders into a **64×64** square render target; the canvas shows it upscaled with nearest-neighbor. The target is the 64×64 WebGL drawing buffer itself, scaled by CSS.
- Penguin = low-poly unlit meshes (body with palette texture, flippers, feet), each with an inside-out outline hull. One pose per mood and action (`pose.ts`, data in `config.ts`).
- Face = **separate pixel-art sprite layer**, not a mesh texture. Each frame it follows the penguin's position, squash and tilt without being scaled, snapped to whole pixels. Sprite swaps by mood; faces are string-art in `expressions.ts`.
- Decided: face is a billboard sprite in the same scene, so it shares the penguin's 64×64 pixel grid and avoids shimmer. No 2D overlay.
- Backdrop: banded sky texture, outlined ice floe, 1 px snow points (none under reduced motion).
- Ground shadow (not built): ellipse under the penguin, scaled with squash.
- Feedback FX (food, soap bubbles, toy) are small sprites in the same pass, spawned by action events.
- Input: pointer/keyboard on the canvas triggers tap-to-pet (game logic enforces cooldown).

## Parts
| Part | Role |
|---|---|
| Frontend UI | Need bars, action buttons, settings modal |
| Game logic | Pure functions: decay, actions, mood derivation, offline catch-up. No DOM/Three imports |
| Renderer | Three.js scene: penguin meshes, face sprite layer, shadow, FX sprites, pixel render target |
| Storage | `SaveStore` interface; `LocalStore` (MVP), `GistStore` (later) |
| Backend | None. GitHub API called directly from browser (later; see [API](API.md)) |

## Libraries & services
| Choice | Reason |
|---|---|
| TypeScript | Catch state-shape bugs in the game logic |
| Vite | Zero-config dev server and static build |
| Three.js | Required 3D render for the penguin |
| Low-res 64×64 render target + nearest upscale | Pixel-art look with no extra dependency |
| Vitest | Fast unit tests for pure game logic |
| localStorage | Simplest MVP persistence |
| GitHub Gist API (later) | Free private JSON storage without own backend |
| GitHub Pages, deployed by GitHub Actions | Free, no server needed |

No UI framework: UI is four buttons and four bars.

## Key rules
- Game logic takes `(state, now)` and returns new state; time is injected for testability.
- `simulate(pet, now, sleptMs)` runs every whole 1 s step since `lastUpdated` (at most 8 h) and carries the sleep timer, which is held in memory only. The same call covers live play, a hidden tab and catch-up on load. `tick(pet, now)` is the same starting from no time slept.
- Save on every action, on `visibilitychange` and every 10 s.
- Storage failures must not crash the game (fall back to in-memory).

## Folder structure
```
virtual-pet/
├─ README.md
├─ AGENTS.md
├─ docs/               SPEC, DESIGN, ARCHITECTURE, DATA_MODEL, API, TASKS
├─ public/
│  └─ sprites/         face sprites per mood, FX sprites (food, bubbles, toy)
├─ src/
│  ├─ main.ts          bootstrap
│  ├─ game/
│  │  ├─ config.ts     decay rates, gains, thresholds
│  │  ├─ pet.ts        state, actions, tick, offline catch-up
│  │  ├─ mood.ts       mood derivation (priority order in SPEC)
│  │  ├─ snack.ts      snack-catch rules (time and random passed in)
│  │  └─ *.test.ts
│  ├─ render/
│  │  ├─ scene.ts      camera, lights, loop
│  │  ├─ penguin.ts    penguin meshes, palette texture, outline
│  │  ├─ face.ts       face sprite layer (follows penguin) + particles
│  │  ├─ expressions.ts  pixel art and expression table (pure)
│  │  ├─ pose.ts       body transform over time (pure)
│  │  ├─ sprites.ts    pixel textures, pixel-aligned sprites
│  │  ├─ backdrop.ts   sky, ice floe, snow
│  │  ├─ snackLayer.ts falling snack sprites
│  │  ├─ fx.ts         shadow + feedback sprites (not built)
│  │  └─ pixelate.ts   64×64 render target + upscale
│  ├─ storage/
│  │  ├─ store.ts      SaveStore interface
│  │  ├─ localStore.ts
│  │  ├─ localStore.test.ts
│  │  └─ gistStore.ts  (later)
│  └─ ui/              bars, buttons, snack-game controls, debug panel, modal (not built), styles.css
├─ .github/workflows/  deploy.yml (GitHub Pages)
├─ index.html
├─ package.json
└─ vite.config.ts
```
