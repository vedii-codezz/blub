# TASKS

Each task = one sitting. MVP is M0–M5.

## M0 – Scaffold
- [x] `npm create vite` with vanilla TypeScript; commit
- [x] Add Three.js and Vitest; `npm run dev/build/test` work
- [x] Fill README setup section
- [x] Add `.gitignore` and `git init`

M0 notes:
- The M0 request said `src/core` for state and config; ARCHITECTURE.md and AGENTS.md say `src/game/`. Used `src/game/`.
- Scaffold written by hand instead of `npm create vite` (the repo already had files and `git init`).
- The low-res target is the WebGL drawing buffer itself, scaled by CSS; no separate `WebGLRenderTarget`.
- The type for the DATA_MODEL `Pet` entity is named `PetState`.
- Placeholders pulled forward from later milestones (their boxes stay unticked): `config.ts` and state (M1, only values M0 uses), face sprite (M3), bars and disabled buttons (M4), `LocalStore` with load validation and save every 10 s (M5; no offline catch-up). (Some were finished and ticked in M1.)

## M1 – Game logic (no UI)
- [x] `config.ts`: decay rates, action gains, mood thresholds (`SAD_BELOW`, `LOW_BELOW`, `HAPPY_AT`), pet constants (placeholders)
- [x] `Pet` state + `createPet(now)`
- [x] `tick(pet, now)`: decay needs by elapsed time, clamp 0–100
- [x] Actions: `feed`, `play`, `clean`, `sleep/wake`
- [x] `pat` action (tap-to-pet): Fun boost + cooldown, ignored while sleeping
- [x] Sleeping: Energy restores at `SLEEP_ENERGY_RESTORE_MULT` (3×), other needs decay at `SLEEP_DECAY_FACTOR` (0.5)
- [x] Auto-wake when Energy reaches `AUTO_WAKE_AT` (100), no sooner than `MIN_SLEEP_MS` (30 s)
- [x] `mood.ts`: derive Mood using the priority order in SPEC.md
- [x] Unit tests: tick, actions, clamping, offline cap, mood priority with live values
- [x] Unit test: tap-to-pet cooldown
- [x] Debug panel behind `?debug=1`

M1 note: the game was made playable here, so some M4 and M5 items are ticked too. Tap-to-pet followed in a second pass.

## M2 – Blub on screen
- [x] Three.js scene, camera, render loop (unlit, so no light)
- [x] Low-poly penguin mesh with 1px outline, idle waddle and flipper wiggle, still under reduced motion
- [x] 64×64 square render target + nearest-neighbor upscale (pixel look) (replaced by smooth low-poly in M9)
- [x] Flat shading: hand-made palette texture, nearest-neighbor (replaced by smooth low-poly in M9)
- [x] Ice floe floor, banded blue-to-lavender sky, falling snow (off under reduced motion) (replaced by smooth low-poly in M9)
- [x] Soft ground shadow under Blub (reacts to squash)

M2 note: Blub changed from a blob to a penguin. The pixel look built here was later replaced by smooth low-poly (M9).

## M3 – Face sprite layer
- [x] Face billboard sprite in the same scene (shares pixel grid) (replaced by smooth low-poly in M9)
- [x] Face layer follows penguin anchor position and squash/stretch
- [x] Draw face sprites: happy, content, sleeping
- [x] Draw face sprites: hungry, bored, dirty, sleepy, sad
- [x] Draw face sprite: petted
- [x] Swap face sprite by mood
- [x] Temporary "petted" override
- [x] Pose per mood, plus eating, playing and cleaning poses with reduced-motion fallbacks
- [x] Trigger the action poses from the actions (Feed, Play, Clean)

## M4 – UI and feedback
- [x] HTML layout and styles per DESIGN.md (full-window canvas, stats panel, action bar)
- [x] Pixel battery icon on Energy, red below 30
- [x] Four need bars bound to state, with "!" marker above the bar under 30
- [x] Red bar fill under 30
- [x] Four action buttons, ≥44px tall (Sleep toggles to Wake); row of four above ~360px, 2×2 grid below
- [ ] Judge Energy lime `#B5E24A` against the background and yellow feet on screen; adjust to warmer yellow-green if clashing, update DESIGN.md
- [x] Wire 1 s tick loop to UI and renderer
- [ ] Feed feedback: food item drop
- [x] Clean feedback: soap bubbles
- [ ] Play feedback: toy appears and bounces
- [x] Tap-to-pet on canvas (pointer + keyboard) with happy reaction
- [ ] Settings modal with Reset
- [ ] Accessibility pass: 14px min text, aria values, reduced motion, keyboard

## M5 – Saving (MVP done)
- [x] `SaveStore` interface + `LocalStore`
- [x] Validate on load; fresh pet on invalid/missing
- [x] Save on action and every ~10 s
- [x] Offline catch-up with 8 h cap
- [x] Test: save → reload → same state
- [ ] Playtest and tune decay rates, thresholds, pet gain, sleep constants
- [x] Deploy static build: GitHub Pages through GitHub Actions

## M6 – Later: polish
- [ ] Rename Blub
- [ ] Sound effects
- [ ] Mobile layout polish
- [ ] PWA manifest (optional)

## M7 – Mini-game
- [x] Concept: catch falling snacks
- [x] Spec it in SPEC.md
- [x] Pure rules in `src/game/snack.ts` and reward, with tests
- [x] Falling snack sprites; Blub slides on the floe (replaced by smooth low-poly in M9)
- [x] Button, tap/drag/arrow/Esc controls, count and timer text, reduced motion
- [ ] Playtest and tune `SNACK`

## M8 – Later: GitHub Gist sync
- [ ] TODO: decide auth method and token storage
- [ ] `GistStore` implementing `SaveStore`
- [ ] Sign-in / token input UI in Settings
- [ ] Conflict rule + fallback to LocalStore on error
- [ ] Update API.md and DATA_MODEL.md

## M9 – Blub world
- [x] Smooth low-poly Blub with a face decal; pixel pass removed (optional `PIXELATE` flag)
- [x] Full-window responsive scene, camera for desktop and phone
- [x] Low third-person follow camera on a domed island (replaced the top-down view), with tests
- [x] Island, props, clouds, water ring, instanced snow
- [x] Wandering, tap-to-walk, mood-based movement, with tests
- [x] Stats panel and round action bar
- [x] Snack catch in the same scene (rules unchanged)
- [x] Reduced motion; rendering stops in a hidden tab
- [x] Cozy winter theme (default), classic kept, with theme and placement tests
- [ ] Check frame rate on a real phone
- [ ] Playtest snack catch in the new view

## M10 – Blub companion
- [x] Widget (shadow root, transparent canvas) and Chrome extension; `build:widget`, `build:extension`
- [x] Rework into a roaming mascot: care game, popover and pet save removed from the companion
- [x] Behaviour picker with weights and cooldowns, roaming and bounds, with tests
- [x] Tricks, click, double-click, drag with bounce and dizziness, silliness level
- [x] Confined to a bottom strip: left and right only (replaced free roaming), checked frame by frame
- [x] Checked in Chromium on sample pages (hostile CSS, strict CSP, reduced motion)
- [x] Speech bubbles with lines per action, Chatty setting, with tests
- [x] Look and point at the cursor, with a "Follows cursor" setting and tests
- [x] Bedtime pillow and blanket, random toys, and a "Props" setting, with tests
- [ ] Playtest how often toys turn up, and check the frame rate with them on a phone
- [ ] Try the popup's "Show on this site" from the toolbar in real Chrome
- [ ] Check on real sites, a touch screen and a screen reader
- [ ] Watch it for a while and tune weights and speeds
- [ ] Dedicated surprised and sneeze faces
- [ ] Extension toolbar icon
- [ ] Chrome Web Store listing
- [x] Hats for Blub
- [x] Animation polish: eased waddle, blinking, breathing, flaps, squash and stretch, with tests
- [ ] Watch the animation in real time and tune it; check frame rate on a phone
