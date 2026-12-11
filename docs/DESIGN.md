# DESIGN

## Direction
- Cute, soft, calm. Chunky pixels, rounded UI, pastel colors.
- 3D blob rendered into a **192×192 square** low-res target, upscaled with nearest-neighbor (CSS `image-rendering: pixelated`). Edges are pixelated, motion stays smooth.
- Face is a **separate pixel-art sprite layer** drawn over the blob (not a mesh texture). It follows the blob's position and squash/stretch. Swapped per mood.
- UI is flat pixel-styled HTML around the canvas.

## Palette
| Role | Hex |
|---|---|
| Blub body | `#8FE3C8` |
| Blub shade | `#5FBFA6` |
| Blub highlight | `#C9F7E8` |
| Cheek blush | `#FF9EB5` |
| Face ink | `#2B2A3A` |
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
| Need: energy | `#B5E24A` (lime; was `#FFD166`, now unique). TODO: judge on screen; if it clashes with the mint body, shift toward a warmer yellow-green (hex TODO) |
| Low-need warning | `#E5484D` |

- Each need color is used only for its bar. Warning is never color-only (see Components).

## Typography
| Use | Font | Fallback |
|---|---|---|
| All text | Pixelify Sans (TODO confirm license/self-host) | `monospace` |
- Sizes: title 24px, label 16px, small text **14px minimum**. Nothing smaller.

## Layout
- Single portrait column, max width 480px, centered.
- Top: header + need bars. Middle: square Blub canvas (full column width, 1:1, upscaled from 192×192). Bottom: four action buttons.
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
| |        .-~~~-.       | |
| |       ( o   o )      | |
| |       (   w   )      | |
| |        '-~~~~-'      | |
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
| |        .-~~~-.       | |
| |       ( -   - )      | |
| |       (   .   )      | |
| |        '-~~~~-'      | |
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
- Idle: slow squish (scale sine wave). Action: quick squash-and-stretch bounce.
- Tap-to-pet: small squish + happy face for ~1 s.
- Respect `prefers-reduced-motion` (reduce squish amplitude; FX appear without movement).

## Accessibility
- Real `<button>` elements with labels; keyboard focusable. Tap-to-pet also reachable by keyboard (focusable canvas, Enter/Space).
- Need bars expose `aria-valuenow`; warning state also announced in text.
- Mood available as text for screen readers.
- Min text 14px; min button height 44px; warning not color-only.
