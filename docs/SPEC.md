# SPEC

## Decisions
- Audience: personal / portfolio.
- Neglect: Blub never dies. Zeroed needs make Blub sad/sulky; care restores it.
- Look: smooth low-poly 3D in a full-window canvas, seen from a low third-person camera (DESIGN.md). Two themes, `cozy` (default) and `classic`, set in `config.ts`; they change scenery and colours, never rules.
- Offline catch-up is capped at 8 h.

## Feature list
| Feature | MVP | Later |
|---|---|---|
| Blub 3D penguin, idle waddle bob and flipper wiggle | ✅ | |
| Blinking, breathing, flaps, squash and stretch (DESIGN.md, Animation) | ✅ | |
| Smooth low-poly island world filling the window | ✅ | |
| Smooth face decal that turns with Blub | ✅ | |
| Blub wanders on the island; tap the snow to send it somewhere | ✅ | |
| Low follow camera: trails Blub, keeps it above the action bar | ✅ | |
| Soft ground shadows | ✅ | |
| Props and falling snow; paper backdrop (`cozy`), or clouds and water ring (`classic`) | ✅ | |
| Expression and pose per mood (DESIGN.md) | ✅ | |
| Battery icon for Energy | ✅ | |
| Needs: hunger, fun, cleanliness, energy (0–100) | ✅ | |
| Slow decay over time | ✅ | |
| Actions: Feed, Play, Clean, Sleep | ✅ | |
| Action feedback animations: food drop (Feed), soap bubbles (Clean), toy (Play) | ✅ | |
| Tap-to-pet Blub: small Fun boost + happy reaction | ✅ | |
| Mood shown on face (derived from needs, priority rule below) | ✅ | |
| Stats panel and action bar, with non-color low-need marker ("!") | ✅ | |
| Save/load to localStorage | ✅ | |
| Offline catch-up (decay for time away, capped) | ✅ | |
| Reset pet | ✅ | |
| Debug panel behind `?debug=1` (set needs, speed up time; developer only) | ✅ | |
| Name/rename Blub | | ✅ |
| Mini-game: snack catch (rules below) | | ✅ |
| GitHub Gist sync (token sign-in, local fallback) | | ✅ |
| Sound effects / music | | ✅ |
| Mobile polish / PWA install | | ✅ |
| Companion: bottom-strip mascot widget, no care game (rules below) | | ✅ |
| Companion: Chrome extension | | ✅ |

## User stories
- As a player, I see Blub and its mood immediately on load.
- As a player, I can feed Blub so Hunger goes up, and I see food drop in.
- As a player, I can play with Blub so Fun goes up (costs a little Energy), and I see a toy.
- As a player, I can clean Blub so Cleanliness goes up, and I see soap bubbles.
- As a player, I can put Blub to sleep so Energy recovers; Blub looks asleep.
- As a player, I can tap Blub to pet it: small Fun boost and a happy reaction.
- As a player, I see Blub waddle around, and I can tap the snow to call it over.
- As a player, I see all four needs as bars, and low needs are flagged with "!" not just color.
- As a player, I return later and Blub has changed, but not unfairly (capped catch-up).
- As a player, my pet is still there after reload.
- As a player (later), I can sync my pet to my private GitHub Gist.
- As a player, I can play snack catch to earn Fun.

## Mood priority (MVP)
When several conditions apply, the **first match in this order wins**:

| # | Mood | Condition |
|---|---|---|
| 1 | sleeping | `sleeping` is true |
| 2 | sad | Any need < `SAD_BELOW` |
| 3 | hungry | `hunger` < `LOW_BELOW` |
| 4 | dirty | `cleanliness` < `LOW_BELOW` |
| 5 | bored | `fun` < `LOW_BELOW` |
| 6 | sleepy | `energy` < `LOW_BELOW` |
| 7 | content | No need < `LOW_BELOW`, but not all needs ≥ `HAPPY_AT` |
| 8 | happy | All needs ≥ `HAPPY_AT` |

- Rows 7 and 8 are mutually exclusive by definition, so their order never conflicts.
- Tap-to-pet "happy reaction" is a short temporary face override (~1 s), not a mood; it never changes the derived mood.
- Thresholds live in one place: `src/game/config.ts`. Current values are drafts, TODO until playtest:

| Constant | Placeholder |
|---|---|
| `SAD_BELOW` | 20 (draft) |
| `LOW_BELOW` | 30 |
| `HAPPY_AT` | 70 |

## Gameplay rules
- Tap-to-pet: Fun + 5 (`PET_FUN_GAIN`), with a 10 s cooldown (`PET_COOLDOWN_MS`) so it can't be spammed. Blocked while sleeping, and ignored while an action pose is running.
- Needs drain in fixed 1 s steps of real time. Points lost per minute awake (`DECAY_PER_MIN`):

| Hunger | Fun | Cleanliness | Energy |
|---|---|---|---|
| 0.5 | 0.4 | 0.3 | 0.25 |

- Actions (all clamped to 0–100):

| Action | Effect | Button locked for |
|---|---|---|
| Feed | Hunger +30 | 5 s (`FEED_COOLDOWN_MS`) |
| Play | Fun +25, Energy −8, Cleanliness −5 | the 2 s pose (`ACTION_MS`) |
| Clean | Cleanliness to 100 | the 2 s pose |
| Sleep / Wake | Toggles sleeping | not locked |

- Sleeping (constants in `config.ts`):

| Constant | Value | Meaning |
|---|---|---|
| `SLEEP_ENERGY_RESTORE_MULT` | 3 | Energy restores at 3× its normal decay rate (0.75/min) |
| `SLEEP_DECAY_FACTOR` | 0.5 | Other needs decay at half speed while asleep |
| `AUTO_WAKE_AT` | 100 | Blub wakes by itself at this energy, once `MIN_SLEEP_MS` has passed |
| `MIN_SLEEP_MS` | 30 s of game time | No self-waking sooner, so a Blub put to bed full or nearly full stays in bed |

- Player can also wake Blub manually with Wake.
- Tap-to-pet is blocked while sleeping.
- Time away (closed or hidden tab) is applied with the same steps, at most 8 h. After 1 min or more away, a "Welcome back" line shows on load.

## Bedtime and toys
- Asleep, a pillow pops in under Blub's head and a mint blanket with a scalloped edge covers it up to the chin, breathing gently; the "z"s show as before. On waking the blanket slides off and the pillow shrinks away.
- While awake, idle and Happy or Content, one toy at a time turns up every 8–20 s (weights, cooldowns, never the same twice running) and leaves in a small puff: ball, newspaper with round glasses, hat (party, beanie or top), rubber duck, juggled fish, umbrella, scarf, sunglasses, kite, cocoa, snowflake. Each has its own face and pose.
- Ball: Blub runs after it and bats it about or onto its head. It stays on the island.
- Tapping a toy gets a happy reaction (and bats the ball). It changes no needs.
- None while sleeping, during an action or a snack round, or in any other mood. Reduced motion: only a still hat or sunglasses. Toys are never saved. The game has no speech bubbles.
- Companion: hat, newspaper with glasses, ball and cocoa, as tricks with a bubble line, and the blanket and pillow during a nap. Clicking Blub makes it jump as usual; the ball is not separately clickable. **Props** setting, on by default. Reduced motion: still hat or glasses only.

## Snack catch (mini-game)
Post-MVP feature, built early. Constants are in `SNACK` in `config.ts`.

- Starts from the "Snack catch" button, in the same scene. Not while Blub sleeps or Energy is below `LOW_BELOW`.
- One 30 s round. Fish and shrimp fall, one at a time or two together, every 1.5 s, speeding up from 40 to 110 snack units/s. Blub slides left and right to catch them; a snack counts only over the middle of the body, never the flippers. Missing costs nothing.
- Target: a typical player catches 8–12, a skilled one 15 or more. Checked with simulated players only; TODO playtest.
- Controls: tap or drag on the canvas, or hold the left and right arrow keys. Esc or Quit ends the round.
- Reward when the round ends or is quit: Fun +2 per catch (at most +30), Energy −8, even with no catches. Hunger is unchanged.
- During a round the four actions and tap-to-pet are off, needs keep draining, and a hidden tab pauses the round.
- No score is kept and nothing about the round is saved; closing the page mid-round gives no reward and no cost.

## Assumptions (change if wrong)
- Feed, Play and Clean are disabled while Blub sleeps.
- Decay rates, action gains, and thresholds are placeholders in `src/game/config.ts`; tune by playtest.
- Single pet per browser; one save slot.
- Desktop + mobile browsers (modern evergreen), WebGL required.
- Content = no need < `LOW_BELOW` but not all ≥ `HAPPY_AT`; happy = all ≥ `HAPPY_AT` (confirmed).

## Out of scope
- Native apps, app stores.
- Multiple pets, breeding, evolution/aging, death.
- Currency, shop, inventory, or an accessory wardrobe (the toys come and go by themselves).
- Multiplayer, social, leaderboards.
- Own backend, user accounts, database.
- Push notifications.
- Analytics/ads.
- Imported 3D models or art from other franchises.

## Companion
A mascot, not the pet: no needs, decay or pet save. The website game is unchanged.

- `mountBlub({ container?, size = 96, position = "bottom-right", silliness = "normal", persist = true })`; `blub.js` is the script-tag version.
- Lives in a strip along the bottom of the window (or `container`), 1.2 × Blub's height, 8 px above the edge. Walks only left and right, with turns and pauses, easing up to speed and braking at the end of each walk.
- Side profile when walking; front when idle or doing tricks (a spin turns all the way round). Turns on the spot (0.3 s) before setting off; one waddle step per fixed distance.
- Stays in the strip through resizing and scrolling; only a peek goes partly past a side edge. Hops stay inside the strip.
- Tricks, weighted and with cooldowns: wobble, spin, hop, belly slide, faceplant, chase the cursor (sideways, only while it is near the bottom), peek, sneeze, dance, yawn and nap, look around.
- Click: surprised jump, then a giggle. Double-click: a random trick. Drag: follows the pointer, then falls straight down into the strip and bounces; shaking it makes it dizzy.
- Silliness (low/normal/high) changes how often tricks happen.
- Following the cursor (on by default): the face shifts toward the mouse. When it moves fast, or rests near Blub, Blub sometimes stops to turn and point for 1–3 s with the flipper on that side, or both when the cursor is straight above, then carries on. Only while standing, walking or looking; 8 s cooldown; a cursor right on Blub is ignored. Off also stops the cursor chase. Touch is ignored. Reduced motion: no pointing, only the face shift.
- Speech bubbles above Blub, one at a time, 2.5–4 s. Chatty: Off / Rarely (default) / Often. Unprompted lines come 12–35 s apart (Often: 0.4 ×), starting with whatever Blub does next. Clicks, double-clicks, landing and dizziness are answered at once. None while dragged; Off means none at all; under reduced motion only clicks and double-clicks are answered. A line matches the action and is not one of the last three.
- Reduced motion: no walking or bouncing; only an occasional gentle idle in place, breathing and blinking.
- Extension (Manifest V3, permissions `storage` and `activeTab`, content script on all sites): popup to hide per site or everywhere, pick size S/M/L and silliness. Blub's place along the strip carries over between tabs. No network, no remote code, no analytics.
