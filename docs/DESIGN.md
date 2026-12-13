# DESIGN

## Direction
- Cute, soft, calm. Chunky pixels, rounded UI, pastel colors.
- Blub is an original chubby penguin: dark gray head and back (3 tones), white face and belly front with a light-gray belly patch, big square black eyes, pink cheeks, small yellow beak and feet, two flipper nubs. Flat shading, thick 1px black outline, about 32×32 pixels.
- Look reference: `docs/reference/penguin.jpeg` (owned by the project author; kept locally, gitignored, not shipped in the app).
- Low-poly rounded 3D body with a hand-made palette texture (nearest-neighbor), unlit, rendered into a **64×64 square** and upscaled (CSS `image-rendering: pixelated`). The outline is a slightly larger inside-out hull.
- Face is a **separate pixel-art sprite layer** drawn over the body (not part of its texture), one texel per render pixel. It follows the body's position (later squash/stretch) and stays upright. Swapped per mood.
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
| Background top | `#FDF3E7` |
| Background bottom | `#FBD9E4` |
| Floor | `#F3C8A8` |
| Ground shadow | `#2B2A3A` at ~20% opacity |
| UI panel | `#FFFFFF` |
| UI border | `#2B2A3A` |
| Button accent | `#FFD166` |
| Need: hunger | `#FF8C69` |
| Need: fun | `#B79CFF` |
| Need: cleanliness | `#6EC6FF` |
| Need: energy | `#B5E24A` (lime; was `#FFD166`, now unique). TODO: judge on screen; if it clashes with the background or the yellow feet, shift toward a warmer yellow-green (hex TODO) |
| Low-need warning | `#E5484D` |

- Each need color is used only for its bar. Warning is never color-only (see Components).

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
| Sleep state | Home dimmed, Blub eyes closed, "Wake" replaces "Sleep"; auto-wakes at full Energy |
| Mini-game (later) | TODO |

## Wireframes

**Home** (portrait column, narrow ≤360px: 2×2 buttons as shown)
```
+--------------------------+
| Blub                 [⚙] |
| Hunger [#######---]      |
| Fun    [#####-----]      |
| Clean  [########--]      |
| Energy [##--------] !    |  <- low: red + "!" marker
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
| |        .-###-.       | |
| |       / -   - \      | |
| |      <(   v   )>     | |
| |        '-___-'       | |
| |        (shadow)      | |
| +----------------------+ |
| [Feed] [Play]            |
| [Clean] [Wake]           |
+--------------------------+
```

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
| Need bar | 10 chunky segments, 2px border `#2B2A3A`, fill in its need color. Below 20: fill turns `#E5484D` **and** a "!" icon appears beside the bar (plus text value for screen readers) |
| Action button | Rounded 8px, 2px border, `#FFD166` fill, hard 3px drop shadow, min height 44px; pressed = shadow removed |
| Modal | White panel, 2px border, dimmed backdrop |
| Face sprite | Pixel-art sprite per mood: happy, content, hungry, bored, dirty, sleepy, sad, sleeping; plus a short "petted" reaction face |
| Ground shadow | Soft dark ellipse under Blub; shrinks slightly when Blub squashes/jumps, stays when idle |
| Feedback FX | Feed: food item drops onto Blub. Clean: soap bubbles. Play: toy appears and bounces. Sprites in the same pixel grid |

## Motion
- Idle: waddle (side-to-side roll with a 1–2 px bob) and a small flipper wiggle. Action: quick squash-and-stretch bounce.
- Tap-to-pet: small squash + happy face for ~1 s.
- Respect `prefers-reduced-motion` (Blub stands still; FX appear without movement).

## Accessibility
- Real `<button>` elements with labels; keyboard focusable. Tap-to-pet also reachable by keyboard (focusable canvas, Enter/Space).
- Need bars expose `aria-valuenow`; warning state also announced in text.
- Mood available as text for screen readers.
- Min text 14px; min button height 44px; warning not color-only.
