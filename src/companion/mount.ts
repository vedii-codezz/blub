/** Puts one Blub on a page, inside a shadow root, and lets it roam. */
import { COMPANION } from "../game/config";
import { aimAt, easeAim, lookOf, REST, withAim } from "./act";
import { track, type Silliness, type Track } from "./behaviour";
import { createBubble } from "./bubble";
import {
  chat,
  createChatter,
  setLevel,
  type ChatEvent,
  type Chatty,
} from "./chatter";
import css from "./companion.css?inline";
import { localPlace, type PlaceStore } from "./place";
import {
  createRoam,
  drag,
  drop,
  grab,
  jump,
  step,
  surprise,
  type Point,
  type Roam,
  type World,
} from "./roam";
import { createView } from "./view";

export interface MountOptions {
  /** Blub roams inside this element's box. Default: the whole window. */
  container?: HTMLElement;
  /** Blub's height in CSS pixels. */
  size?: number;
  /** The corner Blub starts in, the first time. */
  position?: "bottom-right" | "bottom-left";
  silliness?: Silliness;
  /** How often it says things. */
  chatty?: Chatty;
  /** Turn to and point at the mouse cursor. */
  follow?: boolean;
  /** Hats, a ball and other things to play with. */
  props?: boolean;
  /** Remember where Blub was. */
  persist?: boolean;
  /** Where that is kept. Default: this site's localStorage. */
  store?: PlaceStore;
}

export interface Companion {
  setSilliness(level: Silliness): void;
  setChatty(level: Chatty): void;
  setFollow(on: boolean): void;
  setProps(on: boolean): void;
  destroy(): void;
}

const TAG = "blub-companion";
/** Page styles can reach the host, so these outrank anything it sets. */
const HOST_STYLE = [
  "all: initial",
  "display: block",
  "position: fixed",
  "top: 0",
  "left: 0",
  "width: 0",
  "height: 0",
  "overflow: visible",
  "transform: none",
  "filter: none",
  "opacity: 1",
  "visibility: visible",
  "z-index: 2147483647",
  "pointer-events: none",
]
  .map((rule) => `${rule} !important`)
  .join(";");

const NONE: Companion = {
  setSilliness() {},
  setChatty() {},
  setFollow() {},
  setProps() {},
  destroy() {},
};

export function mountBlub({
  container,
  size = COMPANION.size,
  position = "bottom-right",
  silliness = "normal",
  chatty = "rarely",
  follow = true,
  props = true,
  persist = true,
  store = localPlace,
}: MountOptions = {}): Companion {
  // One per page: the extension and a script tag must not double up.
  if (document.querySelector(TAG)) return NONE;

  const host = document.createElement(TAG);
  host.style.cssText = HOST_STYLE;
  const root = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  const canvas = document.createElement("canvas");
  const side = size * COMPANION.canvas;
  canvas.style.width = canvas.style.height = `${side}px`;
  const hit = document.createElement("button");
  hit.type = "button";
  hit.className = "hit";
  hit.ariaLabel = "Blub the penguin. Press to make it jump";

  let view: ReturnType<typeof createView>;
  try {
    view = createView(canvas, size);
  } catch {
    return NONE; // No WebGL: leave the page alone.
  }
  const bubble = createBubble();
  root.append(canvas, hit, bubble.element);
  document.documentElement.append(host);

  const listeners = new AbortController();
  const { signal } = listeners;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /** The area Blub roams, in viewport pixels. */
  const area = () =>
    container?.getBoundingClientRect() ?? {
      left: 0,
      top: 0,
      width: document.documentElement.clientWidth,
      height: innerHeight,
    };
  let cursor: Point | null = null;
  let moves: Track | null = null;
  let following = follow;
  let toys = props;
  let aim = REST;
  let level = silliness;
  const world = (): World => {
    const box = area();
    return {
      width: box.width,
      height: box.height,
      size,
      // Not following: no cursor at all, so no chasing either.
      cursor:
        following && cursor
          ? [cursor[0] - box.left, cursor[1] - box.top]
          : null,
      // A speed is only news for a moment.
      cursorSpeed:
        moves && performance.now() - moves.movedAt < COMPANION.point.pauseMs
          ? moves.speed
          : 0,
      cursorStill: moves ? performance.now() - moves.movedAt : 0,
      motion: !still.matches,
      silliness: level,
      props: toys,
    };
  };

  const at = (x: number): Roam =>
    createRoam(x, performance.now(), Math.random, world());
  const inset = COMPANION.margin + size / 2;
  let roam = at(position === "bottom-left" ? inset : area().width - inset);

  let talk = chatty;
  let chatter = createChatter(performance.now(), Math.random, talk);
  const hear = (event?: ChatEvent) => {
    chatter = chat(chatter, roam, performance.now(), Math.random, {
      level: talk,
      motion: !still.matches,
      event,
    });
  };

  // Only the place is kept, so another tab or page can carry on from it.
  const remember = () => {
    const share = roam.x / Math.max(area().width, 1);
    if (persist) void store.save({ x: Math.max(0, Math.min(share, 1)) });
  };
  const recall = async () => {
    if (!persist) return;
    const place = await store.load();
    if (!place || roam.activity === "held") return;
    roam = at(place.x * area().width);
  };

  // Picking up, clicking and double clicking.
  let press: { x: number; y: number; at: number } | null = null;
  let dragged = false;
  hit.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    // Keeps the page's focus and selection where they were.
    event.preventDefault();
    press = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    dragged = false;
    hit.setPointerCapture(event.pointerId);
  });
  hit.addEventListener("pointermove", (event) => {
    if (!press) return;
    if (roam.activity !== "held") {
      const moved = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y,
      );
      if (moved <= COMPANION.dragPx) return;
      roam = grab(roam);
      hear();
      dragged = true;
    }
    const box = area();
    roam = drag(
      roam,
      [event.clientX - box.left, event.clientY - box.top],
      performance.now(),
      event.timeStamp - press.at,
      world(),
    );
    press.at = event.timeStamp;
  });
  const release = () => {
    press = null;
    if (roam.activity !== "held") return;
    roam = drop(roam, performance.now());
    remember();
  };
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);
  hit.addEventListener("click", () => {
    if (dragged) return void (dragged = false);
    const next = jump(roam);
    // Already jumping: no new jump, so nothing new to say.
    if (next === roam) return;
    roam = next;
    hear("click");
  });
  hit.addEventListener("dblclick", () => {
    roam = surprise(roam, performance.now(), Math.random, world());
    hear("trick");
  });

  addEventListener(
    "pointermove",
    (event) => {
      // A finger isn't a cursor.
      if (event.pointerType === "touch") return;
      cursor = [event.clientX, event.clientY];
      moves = track(moves, cursor, performance.now());
    },
    { passive: true, signal },
  );
  const lost = () => {
    cursor = null;
    moves = null;
  };
  addEventListener(
    "pointerout",
    (event) => event.relatedTarget === null && lost(),
    { passive: true, signal },
  );
  addEventListener("blur", lost, { signal });

  // Drawing, capped at COMPANION.fps and stopped while the tab is hidden.
  let frame = 0;
  let previous = 0;
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    const frameMs = time - previous;
    // A millisecond of slack, or a 60 Hz screen would settle at 20 fps.
    if (frameMs < 1000 / COMPANION.fps - 1) return;
    previous = time;

    const now = performance.now();
    const around = world();
    roam = step(roam, now, frameMs, Math.random, around);
    const base = lookOf(roam, size, around.motion);
    aim = easeAim(aim, aimAt(roam, around), frameMs);
    const look = withAim(base, aim);
    hear();
    const { said } = chatter;
    // A line's own face only while standing or walking: tricks have theirs.
    if (roam.point) look.face = "happy";
    else if (roam.activity === "idle" || roam.activity === "walk") {
      look.face = said?.face;
      // The idle pose waves; only a happy line should.
      if (said?.face && said.face !== "happy") look.name = "content";
    }
    look.covered = toys && look.name === "sleeping";
    view.render(look, now);

    const box = area();
    const x = box.left + roam.x;
    const feet = box.top + roam.y - roam.h;
    const top = feet + size * COMPANION.floorPad - side;
    canvas.style.transform = `translate(${x - side / 2}px, ${top}px)`;
    const flat = look.name === "sleeping" || Math.abs(look.pitch) > 1;
    const [wide, tall] = COMPANION.hit[flat ? "lying" : "up"];
    const width = size * wide;
    const height = size * tall;
    hit.style.width = `${width}px`;
    hit.style.height = `${height}px`;
    hit.style.transform = `translate(${x - width / 2}px, ${feet - height}px)`;

    const viewW = document.documentElement.clientWidth;
    const onScreen =
      x >= 0 && x <= viewW && feet >= 0 && feet - size <= innerHeight;
    bubble.update(onScreen ? (said?.text ?? null) : null, {
      x,
      head: feet - size * COMPANION.roam.bottomStrip,
      feet,
      viewW,
      viewH: innerHeight,
    });
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  };

  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) remember();
      else void recall();
      run();
    },
    { signal },
  );

  let gone = false;
  void recall().then(() => !gone && run());

  return {
    setSilliness(next) {
      level = next;
    },
    setFollow(on) {
      following = on;
    },
    setProps(on) {
      toys = on;
    },
    setChatty(next) {
      if (next === talk) return;
      talk = next;
      chatter = setLevel(chatter, performance.now(), Math.random, talk);
    },
    destroy() {
      if (gone) return;
      remember();
      gone = true;
      listeners.abort();
      cancelAnimationFrame(frame);
      view.dispose();
      host.remove();
    },
  };
}
