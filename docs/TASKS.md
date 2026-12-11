# TASKS

Each task = one sitting. MVP is M0–M5.

## M0 – Scaffold
- [ ] `npm create vite` with vanilla TypeScript; commit
- [ ] Add Three.js and Vitest; `npm run dev/build/test` work
- [ ] Fill README setup section
- [ ] Add `.gitignore` and `git init`

## M1 – Game logic (no UI)
- [ ] `config.ts`: decay rates, action gains, mood thresholds (`SAD_BELOW`, `LOW_BELOW`, `HAPPY_AT`), pet constants (placeholders)
- [ ] `Pet` state + `createPet(now)`
- [ ] `tick(pet, now)`: decay needs by elapsed time, clamp 0–100
- [ ] Actions: `feed`, `play`, `clean`, `sleep/wake`
- [ ] `pet` action (tap-to-pet): Fun boost + cooldown, ignored while sleeping
- [ ] Sleeping: Energy restores at `SLEEP_ENERGY_RESTORE_MULT` (3×), other needs decay at `SLEEP_DECAY_FACTOR` (0.3)
- [ ] Auto-wake when Energy reaches `AUTO_WAKE_AT` (100)
- [ ] `mood.ts`: derive Mood using the priority order in SPEC.md
- [ ] Unit tests: tick, actions, tap-to-pet cooldown, clamping, mood priority (multiple low needs)

## M2 – Blub on screen
- [ ] Three.js scene, camera, light, render loop
- [ ] Blob mesh (sphere) with idle squish
- [ ] 192×192 square render target + nearest-neighbor upscale (pixel look)
- [ ] Soft shading: 3-4 step toon ramp in palette colors
- [ ] Floor and gradient background
- [ ] Soft ground shadow under Blub (reacts to squash)

## M3 – Face sprite layer
- [ ] Face billboard sprite in the same scene (shares pixel grid)
- [ ] Face layer follows blob anchor position and squash/stretch
- [ ] Draw face sprites: happy, content, sleeping
- [ ] Draw face sprites: hungry, bored, dirty, sleepy, sad, petted
- [ ] Swap face sprite by mood; temporary "petted" override
- [ ] Squash-and-stretch reaction on actions

## M4 – UI and feedback
- [ ] HTML layout and styles per DESIGN.md (portrait column, square canvas)
- [ ] Four need bars bound to state, with "!" marker + red fill under 20
- [ ] Four action buttons, ≥44px tall (Sleep toggles to Wake); row of four above ~360px, 2×2 grid below
- [ ] Judge Energy lime `#B5E24A` against mint body on screen; adjust to warmer yellow-green if clashing, update DESIGN.md
- [ ] Wire 1 s tick loop to UI and renderer
- [ ] Feed feedback: food item drop
- [ ] Clean feedback: soap bubbles
- [ ] Play feedback: toy appears and bounces
- [ ] Tap-to-pet on canvas (pointer + keyboard) with happy reaction
- [ ] Settings modal with Reset
- [ ] Accessibility pass: 14px min text, aria values, reduced motion, keyboard

## M5 – Saving (MVP done)
- [ ] `SaveStore` interface + `LocalStore`
- [ ] Validate on load; fresh pet on invalid/missing
- [ ] Save on action and every ~10 s
- [ ] Offline catch-up with 8 h cap
- [ ] Test: save → reload → same state
- [ ] Playtest and tune decay rates, thresholds, pet gain, sleep constants
- [ ] Deploy static build (TODO host choice)

## M6 – Later: polish
- [ ] Rename Blub
- [ ] Sound effects
- [ ] Mobile layout polish
- [ ] PWA manifest (optional)

## M7 – Later: mini-game
- [ ] TODO: choose the game concept (ask user)
- [ ] Spec it in SPEC.md, then break into tasks

## M8 – Later: GitHub Gist sync
- [ ] TODO: decide auth method and token storage
- [ ] `GistStore` implementing `SaveStore`
- [ ] Sign-in / token input UI in Settings
- [ ] Conflict rule + fallback to LocalStore on error
- [ ] Update API.md and DATA_MODEL.md
