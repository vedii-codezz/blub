/**
 * Where Blub is and what it is doing, anywhere in a rectangle. Coordinates are
 * pixels from the rectangle's top left; `y` is the ground under the feet, and
 * stands in for depth. Pure: time and random are passed in.
 */
import { COMPANION } from "../game/config";
import {
  between,
  pickTrick,
  shaken,
  trickGap,
  weighted,
  type ReadyAt,
  type Shake,
  type Silliness,
  type Trick,
} from "./behaviour";

export type Activity =
  "idle" | "walk" | "jump" | "dizzy" | "held" | "fall" | Trick;
export type Point = readonly [number, number];

export interface World {
  width: number;
  height: number;
  /** Blub's height in pixels at the bottom. */
  size: number;
  cursor: Point | null;
  /** False under reduced motion. */
  motion: boolean;
  silliness: Silliness;
}

export interface Roam {
  x: number;
  y: number;
  /** Height above the ground, and downward speed. */
  h: number;
  vh: number;
  activity: Activity;
  /** Time spent in the activity, and its length. */
  t: number;
  ms: number;
  target: Point | null;
  /** The last step taken, for the facing direction. */
  vx: number;
  vy: number;
  /** Distance walked, for the waddle phase. */
  walked: number;
  swing: number;
  shakes: readonly Shake[];
  /** Past the side edge, peeking or on the way back. */
  out: boolean;
  nextTrickAt: number;
  readyAt: ReadyAt;
}

const limit = (value: number, low: number, high: number) =>
  low > high ? (low + high) / 2 : Math.max(low, Math.min(value, high));

/** Keeps the whole of Blub inside; `side` is how near x may come to an edge. */
export function clampPoint(
  [x, y]: Point,
  { width, height, size }: World,
  side = size / 2,
): Point {
  return [limit(x, side, width - side), limit(y, size, height)];
}

/** Smaller further up the screen. */
export function depthAt(y: number, { height, size }: World) {
  const share = limit((y - size) / Math.max(height - size, 1), 0, 1);
  return COMPANION.depthTop + (1 - COMPANION.depthTop) * share;
}

export function createRoam(
  [x, y]: Point,
  now: number,
  rand: () => number,
  world: World,
): Roam {
  const [cx, cy] = clampPoint([x, y], world);
  return {
    x: cx,
    y: cy,
    h: 0,
    vh: 0,
    activity: "idle",
    t: 0,
    ms: between(COMPANION.pauseMs, rand),
    target: null,
    vx: 0,
    vy: 0,
    walked: 0,
    swing: 0,
    shakes: [],
    out: false,
    nextTrickAt: now + trickGap(world.silliness, rand),
    readyAt: {},
  };
}

const begin = (
  state: Roam,
  activity: Activity,
  ms: number,
  target: Point | null = null,
): Roam => ({
  ...state,
  activity,
  ms,
  t: 0,
  target,
  vx: 0,
  vy: 0,
  h: 0,
  vh: 0,
});

function randomTarget(world: World, rand: () => number): Point {
  const zone = weighted(COMPANION.zones, rand)!;
  const { width, height, size } = world;
  return clampPoint(
    [
      size / 2 + between(zone.x, rand) * (width - size),
      size + between(zone.y, rand) * (height - size),
    ],
    world,
  );
}

/** Starts a trick, with somewhere to go if it travels. */
function perform(
  state: Roam,
  name: Trick,
  ms: number,
  rand: () => number,
  world: World,
): Roam {
  const { width, size } = world;
  const started = begin(state, name, ms);
  if (!world.motion) return started;
  if (name === "wobble")
    return { ...started, target: randomTarget(world, rand) };
  if (name === "slide") {
    // Across to the far side.
    const x = state.x < width / 2 ? width - size / 2 : size / 2;
    return { ...started, target: clampPoint([x, state.y], world) };
  }
  if (name === "peek") {
    const side = size * COMPANION.peekAt;
    const x = state.x < width / 2 ? side : width - side;
    return { ...started, out: true, target: [x, state.y] };
  }
  return started;
}

/** A click: a surprised jump, then a giggle. Never stacks. */
export const jump = (state: Roam): Roam =>
  state.activity === "jump" || state.activity === "held"
    ? state
    : begin(state, "jump", COMPANION.jumpMs);

/** A double click: any trick now, cooling down or not. */
export function surprise(
  state: Roam,
  now: number,
  rand: () => number,
  world: World,
): Roam {
  const trick = pickTrick({}, now, rand, {
    motion: world.motion,
    hasCursor: world.cursor !== null,
  });
  return trick ? perform(state, trick.name, trick.ms, rand, world) : state;
}

export const grab = (state: Roam): Roam => ({
  ...begin(state, "held", Infinity),
  shakes: [],
});

/** Moves a held Blub so that the pointer has it by the middle. */
export function drag(
  state: Roam,
  [px, py]: Point,
  now: number,
  frameMs: number,
  world: World,
): Roam {
  const h = world.size * COMPANION.lift;
  const [x, y] = clampPoint([px, py + h + world.size / 2], world);
  const speed = (x - state.x) / Math.max(frameMs, 16);
  const swing = limit(
    speed * 1000 * COMPANION.swingPerPx,
    -COMPANION.maxSwing,
    COMPANION.maxSwing,
  );
  const shakes = [...state.shakes, { t: now, speed }].slice(-40);
  return { ...state, x, y, h, swing, shakes, out: false };
}

/** Lets go: Blub lands where it was dropped, dizzy if it was shaken. */
export const drop = (state: Roam, now: number): Roam => ({
  ...state,
  activity: "fall",
  vh: 0,
  t: 0,
  shakes: shaken(state.shakes, now) ? state.shakes : [],
});

function fall(state: Roam, seconds: number, world: World): Roam {
  const landed = () =>
    state.shakes.length
      ? begin({ ...state, shakes: [] }, "dizzy", COMPANION.dizzyMs)
      : begin(state, "idle", COMPANION.pauseMs[0]);
  if (!world.motion) return landed();
  let vh = state.vh + COMPANION.gravity * world.size * seconds;
  let h = state.h - vh * seconds;
  if (h <= 0) {
    h = 0;
    vh = -vh * COMPANION.bounce;
    if (-vh < COMPANION.restSpeed * world.size) return landed();
  }
  return { ...state, h, vh };
}

/** One step toward the target, or `state` with `target: null` on arrival. */
function advance(state: Roam, pace: number, world: World, seconds: number) {
  if (!state.target) return { ...state, vx: 0, vy: 0 };
  const dx = state.target[0] - state.x;
  const dy = state.target[1] - state.y;
  const left = Math.hypot(dx, dy);
  const reach =
    COMPANION.speed * pace * world.size * depthAt(state.y, world) * seconds;
  const share = left <= reach ? 1 : reach / left;
  const vx = dx * share;
  const vy = dy * share;
  return {
    ...state,
    x: state.x + vx,
    y: state.y + vy,
    vx,
    vy,
    walked: state.walked + Math.hypot(vx, vy),
    target: share === 1 ? null : state.target,
  };
}

const PACE: Partial<Record<Activity, number>> = {
  slide: COMPANION.slideSpeed,
  chase: COMPANION.chaseSpeed,
};

export function step(
  state: Roam,
  now: number,
  frameMs: number,
  rand: () => number,
  world: World,
): Roam {
  // Capped, so a resumed tab doesn't teleport Blub.
  const ms = Math.min(frameMs, COMPANION.maxFrameMs);
  const seconds = ms / 1000;
  const swing = state.swing * Math.exp(-ms / COMPANION.swingEaseMs);
  let next: Roam = { ...state, t: state.t + ms, swing };

  // Held Blub follows the pointer instead.
  if (next.activity === "held") next = { ...next, out: false };
  else if (next.activity === "fall") next = fall(next, seconds, world);
  else if (!world.motion && next.activity === "walk")
    next = begin(next, "idle", COMPANION.pauseMs[0]);
  else if (world.motion) {
    if (next.activity === "chase" && world.cursor) {
      const [x, y] = clampPoint(
        [world.cursor[0], world.cursor[1] + world.size / 2],
        world,
      );
      const near =
        Math.hypot(x - next.x, y - next.y) < world.size * COMPANION.chaseStop;
      next = { ...next, target: near ? null : [x, y] };
    }
    next = advance(next, PACE[next.activity] ?? 1, world, seconds);
  }

  // Keep in bounds, whatever the window has done since.
  const side = next.out ? world.size * COMPANION.peekAt : world.size / 2;
  const [x, y] = clampPoint([next.x, next.y], world, side);
  const inside = x >= world.size / 2 && x <= world.width - world.size / 2;
  next = {
    ...next,
    x,
    y,
    out: next.out && (next.activity === "peek" || !inside),
    target:
      next.target &&
      clampPoint(
        next.target,
        world,
        next.activity === "peek" ? side : undefined,
      ),
  };

  if (next.activity === "held" || next.activity === "fall") return next;
  const arrived =
    next.target === null &&
    (next.activity === "walk" || next.activity === "slide");
  if (next.t < next.ms && !arrived) return next;

  // What now?
  const idle = () => begin(next, "idle", between(COMPANION.pauseMs, rand));
  if (next.activity !== "idle") {
    const gap = trickGap(world.silliness, rand);
    return next.activity === "walk"
      ? idle()
      : { ...idle(), nextTrickAt: now + gap };
  }
  if (now >= next.nextTrickAt) {
    const trick = pickTrick(next.readyAt, now, rand, {
      motion: world.motion,
      hasCursor: world.cursor !== null,
    });
    if (trick)
      return perform(
        { ...next, readyAt: trick.readyAt },
        trick.name,
        trick.ms,
        rand,
        world,
      );
  }
  if (!world.motion) return idle();
  const target = randomTarget(world, rand);
  return begin(next, "walk", Infinity, target);
}
