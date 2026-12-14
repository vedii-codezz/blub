# DESIGN

## Direction
- Cute, soft, calm. **Smooth low-poly** 3D: rounded shapes, soft toon shading, soft shadows, a thin dark outline, pastel colours.
- Blub is an original chubby penguin: dark gray head and back (3 tones), white face and belly front with a light-gray belly patch, big glossy eyes, pink cheeks, small yellow beak and feet, two flippers.
- Look reference: `docs/reference/penguin.jpeg` (owned by the project author; kept locally, gitignored, not shipped in the app).
- The body is a tapered sphere with a smooth palette texture, `MeshToonMaterial` with a three-step ramp, and an inside-out hull as outline.
- The face is a **smooth vector-style decal** on a patch of the body sphere, drawn on a canvas in code. It turns and lies down with Blub. Swapped per expression.
- Optional chunky look: `PIXELATE` in `config.ts` lowers the render resolution. Off by default.
- UI is flat HTML over a full-window canvas. Icons are small pixel-style inline SVGs.

## Palette
| Role | Hex |
|---|---|
| Outline and eyes | `#000000` |
| Back highlight | `#545454` |
| Back | `#3C3C3C` |
| Back shade and flippers | `#2A2A2A` |
| Face and front | `#FCFCFC` |
| Belly patch | `#BCBCBC` |
| Cheek blush | `#FCAEEA` |
| Beak and feet | `#FCD254` |
| Beak shade | `#C09C30` |
| UI ink (text, borders) | `#2B2A3A` |
| Page background | `#FDF3E7` |
| Sky gradient, top (blue) to bottom (lavender) | `#BDD9F7` `#C7D3F5` `#D1CEF2` `#DBC9F0` |
| Snow: island top, props, flakes, clouds | `#FFFFFF` |
| Snow shade (igloo) | `#E6EEFA` |
| Ice: island side, ice blocks, igloo seams | `#A9CBEA` |
| Water ring | `#9FD4EE` |
| Pine, light and dark | `#5E9E8A` `#4C8273` |
| Tree trunk | `#8F7A66` (same as smudge) |
| Carrot nose, scarf | `#FF8C69` `#FCAEEA` |
| Blanket (soft mint) | `#BFE3D0` |
| Pillow (cream) | `#FFF1C9` |
| Tear | `#4F9FE8` |
| Bubble rim | `#6EC6FF` |
| Smudge | `#8F7A66` |
| Food crumbs | `#FF8C69` |
| Sparkle | `#FCD254` |
| Outline hull | `#2B2A3A` (UI ink) |
| Stats panel | `#FFFFFF` at 70% |
| UI panel | `#FFFFFF` |
| UI border | `#2B2A3A` |
| Button accent | `#FFD166` |
| Need: hunger | `#FF8C69` |
| Need: fun | `#B79CFF` |
| Need: cleanliness | `#6EC6FF` |
| Need: energy | `#B5E24A` (lime; was `#FFD166`, now unique). TODO: judge on screen |
| Low-need warning | `#E5484D` |

- Each need color is used only for its bar, its own icon (when low: the warning colour) and its own action's effects (bubbles, crumbs). Warning is never color-only (see Components).

## Typography
| Use | Font | Fallback |
|---|---|---|
| All text | Pixelify Sans (TODO confirm license/self-host) | `monospace` |
- Sizes: title 24px, label 16px, small text **14px minimum**. Nothing smaller.

## Layout
- The canvas fills the window (device pixel ratio capped at 2). The camera is described under Camera.
- **Top left:** title, welcome-back line, debug panel.
- **Top right:** one translucent rounded stats panel with four rows: icon, mini bar, percent, "!" when low.
- **Bottom:** five round icon buttons in one row (Feed, Play, Clean, Sleep, Snack catch), each with the matching need's percentage under it (hunger, fun, cleanliness, energy). The fifth reads "Snack", or "Quit" during a round.
- Buttons are 48–72px across, so they fit one row down to 320px wide.
- Tapping Blub pets it; tapping the snow sends Blub there.

## Camera
- Low third-person view, near eye level: 12° above the horizon and 30° round to one side, so Blub is seen from the front and side with the backdrop behind.
- Blub fills about 40% of the screen height on a phone and 30% on desktop, at the island centre. Tall screens use a wider lens and another distance, not another angle.
- The camera trails Blub softly. On wide screens it follows only part of the way, within limits; on phones it keeps Blub centred, because Blub nearly fills the width.
- Walking towards the camera, Blub comes closer and bigger, up to a limit.
- Blub's feet always stay above the action bar. Numbers are `CAMERA` in `config.ts`.

## Themes
`THEME` in `config.ts` is `cozy` (default) or `classic`. A theme changes scenery, falling snow, toy and bedding colours and the UI colours; never Blub, the rules or the companion's behaviour (the companion's toys and blanket do take the theme's colours). All of it is data in `THEMES` and `COZY`.

### Cozy
Powder-blue paper backdrop, pale snow, hand-drawn blue firs and gold.

| Role | Hex |
|---|---|
| Backdrop gradient, top to bottom | `#9DBAD8` `#A9C4DD` `#B8CFE4` `#CBDDEC` |
| Ground | `#D2E1F0` |
| Fir: base, middle, top, line, trunk | `#5479A5` `#6F95BE` `#93B5D7` `#3C618F` `#60789A` |
| Golden tree: gold, glint, shade | `#D49F38` `#FBE29A` `#AE7F24` |
| Stars, ornaments | `#F5C64A` `#F0BC3C` |
| Daisy petal, heart, leaf | `#FFFDF6` `#F0BC3C` `#7E9A62` |
| Gifts, ribbon | `#8FB1D4` `#FDF3DA` `#D49F38` |
| Backdrop prints: flakes, flake shade, trees, sprigs, specks | `#F4F9FD` `#6F95BE` `#DCE9F5` `#6F93BC` `#D9AE55` |
| Paper grain, light and dark | `#FFFFFF` `#5E7FA6` |
| Falling snow, sparkle flake | `#F4F8FC` `#F2C24E` |
| Toys: warm, cool, mug, kite | `#E3A857` `#6F95BE` `#4F77A6` `#F2C24E` |
| Blanket, pillow | `#8FB1D4` `#FDF3DA` |
| UI ink, panel and discs, low warning | `#22344F` `#FDF6E5` `#B4232A` |
| UI gold (border, shadow), disc border | `#C9973A` `#765619` |
| Need bars: hunger, fun, cleanliness, energy | `#F2876A` `#9C8BE0` `#5FA3DA` `#9CC653` |

Gold is decoration only, never text. Ink on the panel is 11:1, the low-need warning 5.7:1, the disc border on snow 5:1.

The tables above the themes (island, sky, mint blanket, UI) describe `classic`; Blub's own colours are the same in both.

## World
**Cozy**
- A gently domed snowfield that turns see-through towards its edge, so there is no horizon or sky line.
- Behind it a paper backdrop: gradient, grain and faint snowflakes, fir shapes, sprigs and gold specks, drawn in code. It drifts very slowly and shifts a little with the camera.
- At the back and sides: five blue firs and one golden glitter tree with stars and gold ornaments, instanced daisies that sway, small gold-ribbon gifts, and twinkling dots and stars.
- Falling snow is pale, with an occasional gold flake.

**Classic**
- A snowy island floating in the sky, gently domed so its far edge makes a curved horizon, with ice sides and a faint double water ring below.
- Three pines, an igloo, a snowman and two ice blocks; soft drifting clouds.

**Both:** trees and larger props are obstacles (`props` in the theme, used for drawing and walking); the small things lie beyond Blub's reach. One hemisphere light and one sun with soft shadows. No post-processing. Under reduced motion nothing drifts, sways, twinkles or falls.

## Key screens
| Screen | Purpose |
|---|---|
| Home | Blub on the snow + stats panel + action bar |
| Settings modal | Not built. Reset pet; later: rename, GitHub sync |
| Sleep state | Blub lies down facing the player with "z" particles, the Sleep button shows a sun ("Wake"); auto-wakes at full Energy, but not before 30 s |
| Snack catch | Same scene, camera swung round to face Blub head-on; Blub slides along a line and snacks fall from above |

## Wireframe
```
+--------------------------------------+
| Blub                  [ fish ### 80%]|
|       *        *      [ star ##  60%]|
|   *        *          [ drop ### 90%]|
|                       [ batt ##  70%]|
|      A   *   .-###-.     A  A        |
| *   AAA     (   o o )   AAAAAA       |
|  *@  |  GOLD '-___-' )   |  |    @*  |
|   .~~~~~~~~ soft snow ~~~~~~~~~.     |
| [] '                            ' [] |
|   (Feed) (Play) (Clean) (Sleep) (Snack)
|    80%    60%    90%     70%         |
+--------------------------------------+
```

## Components
| Component | Style |
|---|---|
| Stats panel | Translucent white (`cozy`: cream with a gold border), rounded 14px. Per need: pixel-style icon, 72×8px bar in its colour, percent. Below 30 (`LOW_BELOW`): icon, percent and bar fill turn `#E5484D`, a bold "!" appears, and "low" is added to the value read to screen readers |
| Action button | Round disc (`classic`: `#FFD166` with ink; `cozy`: cream with a gold-brown border), 3px border, hard 4px drop shadow, pixel-style icon; pressed = shadow removed; locked = half opacity (`aria-disabled`). Label and need value are its accessible name |
| Face decal | Vector drawing per mood and action (see Expressions and poses), including a short "petted" reaction |
| Ground | 64-sided snow dome: fading edge (`cozy`), or lip, ice sides and outline (`classic`) |
| Battery icon | Energy row icon, four cells that empty with the value |
| Favicon | 16×16 pixel penguin, inline SVG in `index.html`. Original art made for this project |
| Feedback FX | Clean: soap bubbles. Feed: crumbs. Play: sparkles. Planned: food drop and toy |

## Expressions and poses
| Mood / action | Face | Pose and effects | Reduced motion |
|---|---|---|---|
| happy | Sparkly eyes, small smile | Waddle, one flipper waving, an occasional hop | Flipper held up |
| content | Calm dot eyes, small smile | Waddle, small flipper wiggle | Stands still |
| hungry | Big eyes, open beak | Tummy shakes in bursts, rumble lines | Rumble lines only |
| dirty | Dot eyes, smudges | Flippers droop, slow sway | Droop only |
| bored | Half-closed eyes | Turned away | Same (already still) |
| sleepy | Half-lidded, drooping eyes | Slight slump, slow bob | Slump only |
| sad | Teary eyes, big blush, tear | Huddled sitting, flippers tucked | Same (already still) |
| sleeping | Closed eyes | Lying on one side, slow breathing, "z" particles | Slow breathing, static "z" |
| petted (1 s after a tap) | Happy closed eyes, big blush, smile | Quick wiggle, small squash, flippers up | Flippers up, still |
| eating | Happy closed eyes, open beak | Quick pecking squash, falling crumbs | Static crumbs |
| playing | Sparkly eyes, smile | Bounce, flippers out, sparkles | Static sparkles |
| cleaning | Happy closed eyes, smile | Scrubbing sway, rising bubbles | Static bubbles |

- Mood comes from the priority order in SPEC.md. Action expressions override it for 2 s after Feed, Play or Clean.
- The "Pose and effects" column is how Blub stands. While wandering it waddles instead: see Wandering.
- On top of every pose Blub breathes and blinks, under reduced motion too: see Animation.

## Wandering
- Blub picks random spots, waddles there facing its direction of travel, pauses 1.2–4 s and turns to the player.
- It stays on the island and walks round props (`WANDER` in `config.ts`).
- Speed follows the mood: happy fastest, then content, hungry, dirty and bored, sleepy, and sad slowest.
- During an action, petting, sleep or a snack round it doesn't wander; it stops and turns to the player.

## Snack catch
- Same scene. The camera swings head-on and Blub stands on a fixed line, facing it, with a steady content face whatever the mood.
- `SNACK` distances are unchanged; one snack unit is `SNACK_UNIT` (0.059) world units, so the catch zone covers the same share of Blub's body as before.
- Snacks are original low-poly models: a gray fish and a pink shrimp.
- A catch plays the petted wiggle for 0.5 s.
- Catch count and result are announced to screen readers; the timer is plain text.
- Reduced motion: snacks fall at 0.6× speed (which makes the game easier), no snow, no wiggle, the camera cuts.

## Companion
- Blub alone on a transparent canvas, same model and faces. Height 96px by default; S/M/L are 64/96/128.
- A strip along the bottom, 1.2 × Blub's height and 8 px above the edge. Blub is never drawn from behind except mid-spin.
- Walking: side profile (turned just enough to show an eye), flippers swinging fore and aft. Idle and tricks: front.
- A 0.3 s turn on the spot before setting off. Eases up to speed and brakes on arriving; one step per 0.22 Blub-heights.
- Numbers (weights, cooldowns, speeds) are `COMPANION` in `config.ts`.

**Pointing:** a half turn toward the cursor (so the face stays visible), the flipper on that side lifted, happy face; straight above lifts both a little. Eases in and out in about 0.2 s. The painted face slides a few degrees toward the cursor at other times.

**Speech bubble:** white, 2px UI-ink border and text, 14px corners, soft shadow (UI ink at 25%), 600 14px system font, at most 220px wide. A tail points at Blub; it leans to one side and mirrors or flips to stay on screen; fades in and out (no fade under reduced motion). While Blub stands or walks, a line may bring its own face.

| Action | Face | Movement |
|---|---|---|
| walk, peek | content | waddle; peek leans in from the edge |
| idle, wobble | happy | wobble sways more |
| spin | content | three turns |
| hop, dance, chase | playing (sparkles) | one small hop; sways; runs after the cursor |
| belly slide | petted | tipped forward, fast |
| faceplant | sad, then content | face down, gets up |
| sneeze | sleepy, then hungry (open mouth) | dip and a snow puff |
| yawn, nap | sleepy, then sleeping ("z") | stretch, lies down |
| look around | bored | turns side to side |
| click | hungry (surprise), then petted | jump, giggle |
| hat | happy | stands in a party hat, beanie or top hat |
| read | content | glasses and newspaper, a page flip and nods |
| ball | happy | a ball bounces from side to side over its head |
| cocoa | petted | holds a steaming mug |
| dizzy | playing (sparkles) | sways |
| held, falling | content | feet dangle, flippers up, falls straight, small bounce |

Surprise and sneeze borrow the hungry face, so its belly rumble marks show briefly.

## Bedtime and toys
Smooth low-poly, toon shaded, built from a few shared shapes; only the bigger parts are outlined. Toy, blanket and pillow colours come from the theme (see Themes). The blanket has a scalloped top edge under the chin; the pillow sits under the head.

## Feedback text
- "Welcome back! You were away …" under the title, 16px, announced to screen readers, hidden after 8 s.
- A locked button is dimmed (`aria-disabled`, so it keeps keyboard focus).

## Motion
- Standing still: gentle roll with a small bob and flipper wiggle. Walking: waddle. Action: see the table above.
- Snow falls; the backdrop or clouds drift slowly; daisies sway and gold twinkles.
- Tap-to-pet (click, tap, Enter or Space on the canvas): happy wiggle for 1 s.
- Respect `prefers-reduced-motion`: no wandering, hops, snow, drift, sway or twinkle; every expression holds a still pose, apart from slow breathing and blinking; a tap on the snow moves Blub there at once.

## Animation
One animator (`render/motion.ts`) moves Blub in the game and on the companion. Numbers are `MOTION` in `config.ts`.

- **Waddle:** follows the distance walked. Body rolls and bobs, a slight forward lean, feet lift and plant a little behind the body, the flipper opposite a lifted foot goes up. Eases in and out; a small wobble on stopping. Walking speed builds up and brakes; a new trick or a toy can still stop Blub at once.
- **Blink:** every 2–6 s, about 130 ms, sometimes twice. Closed and joyful eyes don't blink.
- **Breathing:** 1.4% swell; 2.8% and slower asleep, with a small head rise.
- **Flippers:** trail the body on springs; small flaps now and then, bigger ones on cheering up, lifted through hops, flicked down on landing.
- **Squash and stretch:** crouch before a hop or jump, stretch at take-off, squash and overshoot on landing, a squash when petted or clicked, a stretch when picked up. Height stays within 0.8–1.12 with width and depth making up the volume, and stretch never leaves the companion's strip by itself.
- **On a new face:** a small head tilt, glance and body squash. There is no cheek puff.
- **Reduced motion:** breathing and blinking only. **Frame rate:** springs give the same motion at any rate; the companion stays capped at 30 fps.

## Accessibility
- Real `<button>` elements with labels; keyboard focusable. Tap-to-pet also reachable by keyboard (focusable canvas, Enter/Space).
- Need bars expose `aria-valuenow`; warning state also announced in text.
- Mood available as text for screen readers.
- Min text 14px; min button size 44px; warning not color-only.
- Keyboard focus rings on the canvas and buttons. Walking to a spot is pointer only (it has no gameplay effect).
