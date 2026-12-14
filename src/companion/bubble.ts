/** The speech bubble: where it goes, and the element. */
import { COMPANION } from "../game/config";

export interface Anchor {
  /** Blub's centre, and the top of its head and its feet, in the viewport. */
  x: number;
  head: number;
  feet: number;
  /** The bubble's size. */
  w: number;
  h: number;
  viewW: number;
  viewH: number;
}

const limit = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(value, high));

/** Beside the head, mirrored or flipped so it stays inside the viewport. */
export function placeBubble({ x, head, feet, w, h, viewW, viewH }: Anchor) {
  const { inset, tailGap, tailEdge, lean } = COMPANION.bubble;
  // Leans right, or left when there is no room.
  const right = x - w * lean;
  const wanted = right + w > viewW - inset ? x - w * (1 - lean) : right;
  const left = limit(wanted, inset, viewW - inset - w);
  const below = head - tailGap - h < inset;
  const top = below ? feet + tailGap : head - tailGap - h;
  return {
    left,
    top: limit(top, inset, viewH - inset - h),
    tail: limit(x - left, tailEdge, w - tailEdge),
    below,
  };
}

export function createBubble() {
  const { font, maxWidth, inset, fadeMs } = COMPANION.bubble;
  const element = document.createElement("div");
  element.className = "bubble";
  // Chatter on every page would be noise in a screen reader.
  element.ariaHidden = "true";
  element.style.font = font;
  element.style.maxWidth = `min(${maxWidth}px, calc(100vw - ${2 * inset}px))`;
  element.style.setProperty("--fade", `${fadeMs}ms`);
  let shown: string | null = null;
  let w = 0;
  let h = 0;

  return {
    element,
    update(text: string | null, at: Omit<Anchor, "w" | "h">) {
      if (text !== shown) {
        shown = text;
        // Fading out keeps the old words.
        if (text !== null) {
          element.textContent = text;
          w = element.offsetWidth;
          h = element.offsetHeight;
        }
        element.classList.toggle("show", text !== null);
      }
      if (!w) return;
      const { left, top, tail, below } = placeBubble({ ...at, w, h });
      element.style.transform = `translate(${left}px, ${top}px)`;
      element.style.setProperty("--tail", `${tail}px`);
      element.classList.toggle("below", below);
    },
  };
}
