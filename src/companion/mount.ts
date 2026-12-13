/** Puts one Blub on a page, inside a shadow root, and runs it. */
import { createCare, type CareId } from "../care";
import { CAMERA, COMPANION, SAVE_INTERVAL_MS, WANDER } from "../game/config";
import { getMood } from "../game/mood";
import { createPet } from "../game/pet";
import { turnToward } from "../render/wander";
import { SAVE_VERSION, type Save } from "../storage/store";
import { createHud } from "./hud";
import css from "./companion.css?inline";
import {
  createSharedStore,
  KEYS,
  localBackend,
  memoryBackend,
  type SharedStore,
} from "./store";
import { createStroll, drag, drop, grab, step } from "./stroll";
import { createView } from "./view";

export interface MountOptions {
  /** Blub walks this element's bottom edge. Default: the window's. */
  container?: HTMLElement;
  /** Blub's height in CSS pixels. */
  size?: number;
  /** The side Blub starts on. */
  position?: "bottom-right" | "bottom-left";
  persist?: boolean;
  /** Where the pet is kept. Default: this site's localStorage. */
  store?: SharedStore;
}

export interface Companion {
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

const NONE: Companion = { destroy() {} };

export function mountBlub({
  container,
  size = COMPANION.size,
  position = "bottom-right",
  persist = true,
  store,
}: MountOptions = {}): Companion {
  // One per page: the extension and a script tag must not double up.
  if (document.querySelector(TAG)) return NONE;

  const me = Math.random().toString(36).slice(2);
  const shared =
    store ??
    createSharedStore(persist ? localBackend() : memoryBackend(), KEYS, me);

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

  let view: ReturnType<typeof createView>;
  try {
    view = createView(canvas, size);
  } catch {
    return NONE; // No WebGL: leave the page alone.
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let care: ReturnType<typeof createCare> | null = null;
  let gone = false;

  /** The floor Blub walks on, in viewport pixels. */
  const floor = () => {
    const box = container?.getBoundingClientRect();
    return box
      ? { left: box.left, width: box.width, bottom: box.bottom }
      : {
          left: 0,
          width: document.documentElement.clientWidth,
          bottom: innerHeight,
        };
  };
  let stroll = createStroll(position, { width: floor().width, size });

  // Saving. Only the tab holding the lease advances the clock and writes.
  const write = () => {
    if (!care || !shared.holds()) return;
    care.advance(Date.now());
    void shared.save(care.save);
  };
  /** This tab is being used: take over, starting from the latest save. */
  const takeOver = async () => {
    if (!care || shared.holds()) return;
    await shared.take();
    const latest = await shared.load();
    if (latest) care.adopt(latest);
  };
  const act = async (change: () => void) => {
    await takeOver();
    if (gone) return;
    change();
    write();
  };

  const hud = createHud(
    (id: CareId) =>
      void act(() => care?.press(id, Date.now(), performance.now())),
  );
  root.append(canvas, hit, hud.element);
  document.documentElement.append(host);

  // The popover.
  let closing = 0;
  const open = () => {
    clearTimeout(closing);
    hud.element.hidden = false;
  };
  const close = () => {
    clearTimeout(closing);
    hud.element.hidden = true;
  };
  const closeSoon = () => {
    clearTimeout(closing);
    closing = window.setTimeout(() => {
      if (!root.activeElement?.matches(":focus-visible")) close();
    }, COMPANION.hudHideMs);
  };
  for (const part of [hit, hud.element]) {
    part.addEventListener("pointerenter", open);
    part.addEventListener("pointerleave", closeSoon);
    part.addEventListener("focusout", closeSoon);
  }
  // Only keys typed inside the shadow root: the page's own are never touched.
  root.addEventListener("keydown", (event) => {
    if ((event as KeyboardEvent).key === "Escape") close();
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.composedPath().includes(host)) close();
    },
    { capture: true, passive: true, signal },
  );

  // Picking up and petting.
  let press: { x: number; y: number; at: number } | null = null;
  let dragged = false;
  hit.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    press = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    dragged = false;
    hit.setPointerCapture(event.pointerId);
  });
  hit.addEventListener("pointermove", (event) => {
    if (!press) return;
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    if (stroll.activity !== "held") {
      if (moved <= COMPANION.dragPx) return;
      stroll = grab(stroll);
      dragged = true;
      close();
    }
    const bounds = floor();
    stroll = drag(
      stroll,
      event.clientX - bounds.left,
      // Held by the middle.
      bounds.bottom - event.clientY - size / 2,
      event.timeStamp - press.at,
      { width: bounds.width, size, speed: 1, free: true, motion: true },
    );
    press.at = event.timeStamp;
  });
  const release = () => {
    press = null;
    if (stroll.activity === "held") stroll = drop(stroll);
  };
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);
  hit.addEventListener("click", () => {
    if (dragged) return void (dragged = false);
    open();
    void act(() => care?.stroke(Date.now(), performance.now()));
  });

  let cursorX: number | null = null;
  addEventListener("pointermove", (event) => (cursorX = event.clientX), {
    passive: true,
    signal,
  });

  // Drawing, capped at COMPANION.fps and stopped while the tab is hidden.
  let frame = 0;
  let previous = 0;
  let heading = 0;
  let shown = "";
  let since = 0;
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    const frameMs = time - previous;
    // A millisecond of slack, or a 60 Hz screen would settle at 20 fps.
    if (frameMs < 1000 / COMPANION.fps - 1 || !care) return;
    previous = time;

    const { pet } = care.save;
    const mood = getMood(pet);
    const action = care.action(performance.now());
    const motion = !still.matches;
    const bounds = floor();
    stroll = step(stroll, frameMs, Math.random, {
      width: bounds.width,
      size,
      speed: WANDER.moodSpeed[mood],
      free: !pet.sleeping && !action && hud.element.hidden === true,
      motion,
    });

    const { activity } = stroll;
    const name = action ?? (activity === "nap" ? "sleeping" : mood);
    if (name !== shown) {
      shown = name;
      since = time;
    }
    const x = bounds.left + stroll.x;
    const y = bounds.bottom - stroll.y;
    const walking = activity === "walk";
    let aim = 0;
    if (walking) aim = stroll.dir * COMPANION.walkHeading;
    else if (activity === "look" && cursorX !== null)
      aim =
        Math.max(-1, Math.min((cursorX - x) / COMPANION.lookPx, 1)) *
        COMPANION.walkHeading;
    heading = motion
      ? turnToward(heading, aim, (WANDER.turnSpeed * frameMs) / 1000)
      : 0;

    const breath = motion
      ? 0
      : Math.sin((time / COMPANION.breathMs) * Math.PI * 2) * COMPANION.breath;
    const squat = activity === "sit" ? COMPANION.sitSquat : 1;
    view.render({
      name,
      t: motion ? time - since : 0,
      heading,
      // Phase follows the distance, in world units, like the game's waddle.
      stride: walking
        ? ((stroll.walked * CAMERA.blubHeight) / size / WANDER.stride) *
          Math.PI *
          2
        : null,
      lean: motion ? stroll.swing : 0,
      raise: activity === "held" ? COMPANION.dangleRaise : 0,
      squat: squat + breath,
    });

    canvas.style.transform = `translate(${x - side / 2}px, ${y - side}px)`;
    const [wide, tall] = COMPANION.hit[name === "sleeping" ? "lying" : "up"];
    const width = size * wide;
    const height = size * tall;
    hit.style.width = `${width}px`;
    hit.style.height = `${height}px`;
    hit.style.transform = `translate(${x - width / 2}px, ${y - size * COMPANION.floorPad - height}px)`;
    hit.ariaLabel = `Blub is ${mood}. Pet Blub`;

    if (hud.element.hidden) return;
    hud.update(pet.needs, pet.sleeping, (id) =>
      care!.disabled(id, performance.now()),
    );
    const { offsetWidth, offsetHeight } = hud.element;
    const inset = COMPANION.hudInset;
    const right = document.documentElement.clientWidth - offsetWidth - inset;
    const left = Math.max(inset, Math.min(x - offsetWidth / 2, right));
    const top = Math.max(inset, y - size * COMPANION.hudAbove - offsetHeight);
    hud.element.style.transform = `translate(${left}px, ${top}px)`;
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  };

  // The game clock: renew the claim, or pick it up if its tab went away.
  let lastWrite = 0;
  const tick = async () => {
    if (!care || document.hidden) return;
    if (!(await shared.hold()) || gone) return;
    care.advance(Date.now());
    if (Date.now() - lastWrite >= SAVE_INTERVAL_MS) {
      lastWrite = Date.now();
      await shared.save(care.save);
    }
  };
  const timer = setInterval(() => void tick(), COMPANION.leaseMs / 2);

  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) write();
      else void takeOver();
      run();
    },
    { signal },
  );
  addEventListener("focus", () => void takeOver(), { signal });

  const unsubscribe = shared.subscribe((save) => care?.adopt(save));
  void (async () => {
    const saved = await shared.load();
    if (gone) return;
    const fresh: Save = {
      version: SAVE_VERSION,
      pet: createPet(Date.now()),
      settings: { gist: null },
    };
    care = createCare(saved ?? fresh);
    if (document.hasFocus()) await shared.take();
    await tick();
    run();
  })();

  return {
    destroy() {
      if (gone) return;
      write();
      gone = true;
      listeners.abort();
      unsubscribe();
      cancelAnimationFrame(frame);
      clearInterval(timer);
      clearTimeout(closing);
      view.dispose();
      host.remove();
    },
  };
}
