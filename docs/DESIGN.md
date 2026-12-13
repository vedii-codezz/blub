# DESIGN

## Direction
- Cute, soft, calm. Chunky pixels, rounded UI, pastel colors.
- Blub is an original chubby penguin: dark gray head and back (3 tones), white face and belly front with a light-gray belly patch, big square black eyes, pink cheeks, small yellow beak and feet, two flipper nubs. Flat shading, thick 1px black outline, about 32×32 pixels.
- Look reference: `docs/reference/penguin.jpeg` (owned by the project author; kept locally, gitignored, not shipped in the app).
- Low-poly rounded 3D body with a hand-made palette texture (nearest-neighbor), unlit, rendered into a **64×64 square** and upscaled (CSS `image-rendering: pixelated`). The outline is a slightly larger inside-out hull.
- Face is a **separate pixel-art sprite layer** drawn over the body (not part of its texture), one texel per render pixel. It follows the body's position, squash and tilt but is never scaled, snaps to whole pixels, and stays upright (a quarter turn when Blub lies down). Swapped per expression.
- UI is flat pixel-styled HTML around the canvas.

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
| Sky bands, top (blue) to bottom (lavender) | `#BDD9F7` `#C7D3F5` `#D1CEF2` `#DBC9F0` |
| Snow: floe top and flakes | `#FFFFFF` |
| Floe ice side | `#A9CBEA` |
| Tear | `#4F9FE8` |
| Bubble rim | `#6EC6FF` |
| Smudge | `#8F7A66` |
| Food crumbs | `#FF8C69` |
| Sparkle | `#FCD254` |
| Ground shadow | `#2B2A3A` at ~20% opacity |
| UI panel | `#FFFFFF` |
| UI border | `#2B2A3A` |
| Button accent | `#FFD166` |
| Need: hunger | `#FF8C69` |
| Need: fun | `#B79CFF` |
| Need: cleanliness | `#6EC6FF` |
| Need: energy | `#B5E24A` (lime; was `#FFD166`, now unique). TODO: judge on screen; if it clashes with the background or the yellow feet, shift toward a warmer yellow-green (hex TODO) |
| Low-need warning | `#E5484D` |

- Each need color is used only for its bar, its own icon (battery) and its own action's effects (bubbles, crumbs). Warning is never color-only (see Components).

## Typography
| Use | Font | Fallback |
|---|---|---|
| All text | Pixelify Sans (TODO confirm license/self-host) | `monospace` |
- Sizes: title 24px, label 16px, small text **14px minimum**. Nothing smaller.

## Layout
- Single portrait column, max width 480px, centered.
- Top: header + need bars. Middle: square Blub canvas (full column width, 1:1, upscaled from 64×64). Bottom: four action buttons.
- Action buttons: one row of four above ~360px wide; 2×2 grid at or below that.
- Tap targets: buttons and the settings icon at least **44px tall** (and 44px wide).
- Blub canvas is also a tap target (tap-to-pet).

## Key screens
| Screen | Purpose |
|---|---|
| Home | Blub + needs + actions (the whole MVP) |
| Settings modal | Reset pet; later: rename, GitHub sync |
| Sleep state | Home dimmed, Blub eyes closed, "Wake" replaces "Sleep"; auto-wakes at full Energy, but not before 30 s |
| Snack catch | Home with falling snacks on the canvas; the fifth button reads "Quit" |

## Wireframes

**Home** (portrait column, narrow ≤360px: 2×2 buttons as shown)
```
+--------------------------+
| Blub                 [⚙] |
| Hunger [#######---]      |
| Fun    [#####-----]      |
| Clean  [########--]      |
|                  !       |  <- low: "!" above the bar
| Energy [##--------]      |
| +----------------------+ |
| |                      | |
| |        .-###-.       | |
| |       / ■   ■ \      | |
| |      <(   v   )>     | |
| |        '-___-'       | |
| |        (shadow)      | |
| |      square 1:1      | |
| +----------------------+ |
| [Feed] [Play]            |
| [Clean] [Sleep]          |
+--------------------------+
```
Wider than ~360px: one row of four, `[Feed] [Play] [Clean] [Sleep]` (each ≥44px tall).

**Sleeping**
```
+--------------------------+
| Blub                 [⚙] |
| (bars dimmed)            |
| +----------------------+ |
| |            z Z       | |
| |                      | |
| |       .------.       | |
| |      ( - <    )=     | |
| |       '------'       | |
| |        (shadow)      | |
| +----------------------+ |
| [Feed] [Play]            |
| [Clean] [Wake]           |
+--------------------------+
```

**Snack catch**
```
+--------------------------+
| Blub                     |
| (four bars)              |
| +----------------------+ |
| |   ><>        @       | |
| |          ><>         | |
| |        .-###-.       | |
| |  <--  (  ■ ■  )  --> | |
| |        '-___-'       | |
| +----------------------+ |
| [Feed] [Play] (dimmed)   |
| [Clean] [Sleep]          |
| [         Quit         ] |
| Snacks: 3         21 s   |
+--------------------------+
```
The "Snack catch" button sits below the four actions, full width, at least 44px tall.

**Settings**
```
+----------------------+
| Settings         [x] |
| [Reset Blub]         |
| GitHub sync: TODO    |
+----------------------+
```

## Components
| Component | Style |
|---|---|
| Need bar | 10 chunky segments, 2px border `#2B2A3A`, fill in its need color. Below 30 (`LOW_BELOW`): a bold `#E5484D` "!" above the right end of the bar, and "low" in the value read to screen readers. Planned: fill turns `#E5484D` at the same threshold |
| Action button | Rounded 8px, 2px border, `#FFD166` fill, hard 3px drop shadow, min height 44px; pressed = shadow removed |
| Modal | White panel, 2px border, dimmed backdrop |
| Face sprite | Pixel-art sprite per mood and action (see Expressions and poses), including a short "petted" reaction |
| Ice floe | Small flat 9-sided floe with snow top, ice side and black outline, under Blub |
| Battery icon | Pixel battery beside the Energy label, four cells. Below 30 (`LOW_BELOW`, same as the "!") the whole icon is `#E5484D` |
| Favicon | 16×16 pixel penguin, inline SVG in `index.html`. Original art made for this project |
| Ground shadow | Soft dark ellipse under Blub; shrinks slightly when Blub squashes/jumps, stays when idle |
| Feedback FX | Feed: food item drops onto Blub. Clean: soap bubbles. Play: toy appears and bounces. Sprites in the same pixel grid |

## Expressions and poses
| Mood / action | Face | Pose and effects | Reduced motion |
|---|---|---|---|
| happy | Sparkly eyes, small smile | Waddle, one flipper waving | Flipper held up |
| content | Calm dot eyes, small smile | Waddle, small flipper wiggle | Stands still |
| hungry | Big eyes, open beak | Tummy shakes in bursts, rumble lines | Rumble lines only |
| dirty | Dot eyes, smudges | Flippers droop, slow sway | Droop only |
| bored | Half-closed eyes | Turned away | Same (already still) |
| sleepy | Heavy eyelids | Slight slump, slow bob | Slump only |
| sad | Teary eyes, big blush, tear | Huddled sitting, flippers tucked | Same (already still) |
| sleeping | Closed eyes | Lying on one side, slow breathing, "z" particles | Still, static "z" |
| petted (1 s after a tap) | Happy closed eyes, big blush, smile | Quick wiggle, small squash, flippers up | Flippers up, still |
| eating | Happy closed eyes, open beak | Quick pecking squash, falling crumbs | Static crumbs |
| playing | Sparkly eyes, smile | Bounce, flippers out, sparkles | Static sparkles |
| cleaning | Happy closed eyes, smile | Scrubbing sway, rising bubbles | Static bubbles |

- Mood comes from the priority order in SPEC.md. Action expressions override it for 2 s after Feed, Play or Clean.

## Snack catch
- Same 64×64 canvas. Blub slides up to 12 px either way on the floe, with a steady content face whatever the mood.
- Snacks are original 10×6 pixel art: a fish (outline and belly gray) and a shrimp (outline and cheek pink).
- A catch plays the petted wiggle for 0.5 s.
- Catch count and result are announced to screen readers; the timer is plain text.
- Reduced motion: snacks fall at 0.6× speed (which makes the game easier), no snow, no wiggle.

## Feedback text
- "Welcome back! You were away …" under the title, 16px, announced to screen readers, hidden after 8 s.
- A locked button is dimmed (`aria-disabled`, so it keeps keyboard focus).

## Motion
- Idle: waddle (side-to-side roll with a 1–2 px bob) and a small flipper wiggle. Action: see the table above.
- A few 1 px snowflakes fall slowly behind Blub.
- Tap-to-pet (click, tap, Enter or Space on the canvas): happy wiggle for 1 s.
- Respect `prefers-reduced-motion` (every expression holds a still pose; effects appear without movement; no falling snow).

## Accessibility
- Real `<button>` elements with labels; keyboard focusable. Tap-to-pet also reachable by keyboard (focusable canvas, Enter/Space).
- Need bars expose `aria-valuenow`; warning state also announced in text.
- Mood available as text for screen readers.
- Min text 14px; min button height 44px; warning not color-only.
