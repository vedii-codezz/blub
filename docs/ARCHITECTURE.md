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
- One full-window WebGL canvas, device pixel ratio capped at 2, resized with the window. `PIXELATE` in `config.ts` (off) lowers the resolution for a chunky look.
- Smooth low-poly meshes with `MeshToonMaterial` and a shared three-step ramp; outlines are inside-out hulls. One hemisphere light, one sun with a PCF shadow map. No post-processing.
- Penguin: group (position, heading) → tilt (lie down, waddle) → body (squash, turn). Poses come from `pose.ts`, data in `config.ts`; `motion.ts` (pure) adds the waddle, blinks, breathing, flaps and squash, and `animate.ts` is the only thing that moves the body, flippers and feet, for the game and the companion alike.
- Face: a canvas-drawn decal on a sphere patch that is a child of the body mesh. Particles are camera-facing sprites.
- Wandering (`wander.ts`) is pure: time and random are passed in. Island size and props come from `config.ts`, shared with the world builder.
- `camera.ts` is pure: it picks the view from Blub's position, the aspect ratio and the share of the screen the action bar covers, and eases to a head-on view for snack catch.
- The island is domed; `groundHeight` places Blub and the props on it.
- Input: a raycast decides whether a tap hit Blub (pet), the floor mesh (walk there) or nothing. Snack pointer positions are projected onto the snack line.
- Rendering stops while the tab is hidden.
- Everything created is registered in one bin and disposed together.

## Parts
| Part | Role |
|---|---|
| Frontend UI | Stats panel, action bar, settings modal (not built) |
| Game logic | Pure functions: decay, actions, mood derivation, offline catch-up. No DOM/Three imports |
| Renderer | Three.js scene: island world, penguin, face decal, snacks, camera, wandering |
| Storage | `SaveStore` interface; `LocalStore` (MVP), `GistStore` (later) |
| Backend | None. GitHub API called directly from browser (later; see [API](API.md)) |

## Libraries & services
| Choice | Reason |
|---|---|
| TypeScript | Catch state-shape bugs in the game logic |
| Vite | Zero-config dev server and static build |
| Three.js | Required 3D render for the penguin |
| Vitest | Fast unit tests for pure game logic |
| localStorage | Simplest MVP persistence |
| GitHub Gist API (later) | Free private JSON storage without own backend |
| GitHub Pages, deployed by GitHub Actions | Free, no server needed |

No UI framework: UI is five buttons and four bars.

## Key rules
- Game logic takes `(state, now)` and returns new state; time is injected for testability.
- `simulate(pet, now, sleptMs)` runs every whole 1 s step since `lastUpdated` (at most 8 h) and carries the sleep timer, which is held in memory only. The same call covers live play, a hidden tab and catch-up on load. `tick(pet, now)` is the same starting from no time slept.
- Save on every action, on `visibilitychange` and every 10 s.
- Storage failures must not crash the game (fall back to in-memory).

## Companion
- `mount.ts` adds a `<blub-companion>` element with a shadow root (styles adopted, host styles `!important`). One per page. Only the ellipse over Blub takes pointer events.
- One small canvas (2 × Blub's height) moves over the window by CSS transform: orthographic camera, no sky, ground or shadows, 30 fps, stopped while the tab is hidden. No WebGL: nothing is mounted.
- Pure parts, time and random passed in: `behaviour.ts` (weighted pick, cooldowns, shake), `roam.ts` (position along the strip, turns, chase, drag, bounce, bounds), `act.ts` (face, heading and pose per activity).
- Reuses the game's penguin, faces, toys, blanket and `render/animate.ts` (which gained a forward tip; the penguin gained hanging feet and fore-and-aft flippers). `render/puff.ts` is the sneeze and the toys' goodbye.
- Toys and bedtime: `game/toys.ts` (pure: which toy, when, and the blanket's progress), `render/toys.ts` (meshes, built when first shown), `render/sleep.ts`, `render/ball.ts` (pure ball movement).
- Cursor: `behaviour.ts` measures its speed, `roam.ts` decides when to point, `act.ts` turns that into an eased pose over whatever Blub is doing.
- Speech: `phrases.ts` (lines and faces), `chatter.ts` (pure: when to speak, what, no recent repeats), `bubble.ts` (pure placement, and the element; `textContent` only, hidden from screen readers).
- Only the position is kept (`PlaceStore`): `localStorage` or `chrome.storage.local`, saved when Blub is dropped or the tab is hidden, read when it shows.
- Builds: `vite.widget.config.ts` → `dist-widget/` (`blub.js`, `blub.mjs`); `vite.extension.config.ts` → `dist-extension/`.

## Folder structure
```
virtual-pet/
├─ README.md
├─ AGENTS.md
├─ docs/               SPEC, DESIGN, ARCHITECTURE, DATA_MODEL, API, TASKS, media/
├─ src/
│  ├─ main.ts          bootstrap
│  ├─ care.ts          actions, petting, sleep timer
│  ├─ companion/       mount, view, roam, behaviour, chatter, phrases, bubble, act, place, script entry
│  ├─ game/
│  │  ├─ config.ts     decay rates, gains, thresholds, world and camera
│  │  ├─ pet.ts        state, actions, tick, offline catch-up
│  │  ├─ mood.ts       mood derivation (priority order in SPEC)
│  │  ├─ snack.ts      snack-catch rules (time and random passed in)
│  │  ├─ toys.ts       which toy is out, and the bedtime progress (pure)
│  │  ├─ scenery.ts    seeded places for the small scenery (pure)
│  │  └─ *.test.ts
│  ├─ render/
│  │  ├─ scene.ts      lights, per-frame update, picking
│  │  ├─ animate.ts    applies a pose and its motion to the penguin
│  │  ├─ motion.ts     springs, blink, breath, waddle, squash (pure)
│  │  ├─ camera.ts     where the camera sits (pure)
│  │  ├─ world.ts      sky, snow, and the classic island, props and clouds
│  │  ├─ cozy.ts       the cozy ground, trees, daisies and gold
│  │  ├─ cozyShapes.ts merged vertex-coloured trees and gifts
│  │  ├─ backdrop.ts   paper prints drawn on a canvas, drifting behind
│  │  ├─ materials.ts  toon paint, outlines, disposal bin
│  │  ├─ penguin.ts    penguin meshes and body texture
│  │  ├─ face.ts       face decal and particles
│  │  ├─ expressions.ts  expression table (pure)
│  │  ├─ pose.ts       body transform over time (pure)
│  │  ├─ wander.ts     where Blub walks (pure)
│  │  ├─ snackLayer.ts falling fish and shrimp
│  │  ├─ toys.ts       toy meshes
│  │  ├─ ball.ts       where the ball goes (pure)
│  │  ├─ sleep.ts      pillow and blanket
│  │  ├─ puff.ts       puff of snow
│  │  └─ *.test.ts
│  ├─ storage/
│  │  ├─ store.ts      SaveStore interface
│  │  ├─ localStore.ts
│  │  └─ localStore.test.ts
│  └─ ui/              bars, buttons, icons, snack-game controls, debug panel, styles.css
├─ extension/          content script, popup, prefs, public/ (manifest, popup.html)
├─ .github/workflows/  deploy.yml (GitHub Pages)
├─ index.html
├─ package.json
└─ vite.config.ts
```
