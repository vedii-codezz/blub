/**
 * Where Blub is and what it is doing, in a strip along the bottom of an area.
 * Coordinates are pixels from the area's top left. Walking is only ever left or
 * right. Pure: time and random are passed in.
 */
import { TOYS, COMPANION, MOTION } from "../game/config";
import { gear } from "../render/wander";
import {
  between,
  pickTrick,
  PROP_TRICKS,
  shaken,
  trickGap,
  type ReadyAt,
  type Shake,
  type Silliness,
  type Trick,
} from "./behaviour";
import type { HatStyle } from "../game/toys";

export type Activity =
  "idle" | "walk" | "jump" | "dizzy" | "held" | "fall" | Trick;
export type Point = readonly [number, number];
export type Dir = "left" | "right" | "front";

export interface World {
  width: number;
  height: number;
  /** Blub's height in pixels. */
  size: number;
  cursor: Point | null;
  /** How fast it is moving, px per ms, and how long since it last did. */
  cursorSpeed?: number;
  cursorStill?: number;
  /** False under reduced motion. */
  motion: boolean;
  /** False when the person turned props off. */
  props?: boolean;
  silliness: Silliness;
}

export interface Roam {
  x: number;
  /** The floor of the strip, where the feet stand. */
  y: number;
  /** Height above the floor, and downward speed. */
  h: number;
  vh: number;
  activity: Activity;
  /** Time spent in the activity, and its length. */
  t: number;
  ms: number;
  /** The x being walked to. */
  target: number | null;
  /** The way Blub faces, and faced before the current turn. */
  dir: Dir;
  from: Dir;
  /** Time left turning before moving. */
  wait: number;
  moving: boolean;
  /** Share of full speed, building up after a start. */
  pace: number;
  /** Distance walked, for the waddle phase. */
  walked: number;
  swing: number;
  shakes: readonly Shake[];
  /** Past the side edge, peeking or on the way back. */
  out: boolean;
  nextTrickAt: number;
  readyAt: ReadyAt;
  /** Set while pointing at the cursor. */
  point: { until: number } | null;
  pointReadyAt: number;
  /** The cursor was fast or resting nearby: one chance per time it starts. */
  keen: boolean;
  /** Which hat, during the hat trick. */
  hat?: HatStyle;
}

const limit = (value: number, low: number, high: number) =>
  low > high ? (low + high) / 2 : Math.max(low, Math.min(value, high));

export const stripFloor = ({ height }: World) =>
  height - COMPANION.roam.bottomMargin;

/** Keeps Blub inside; `side` is how near its centre may come to an edge. */
const clampX = (x: number, { width, size }: World, side = size / 2) =>
  limit(x, side, width - side);

/** Whether the cursor is low enough to chase. */
const cursorLow = (world: World) =>
  world.cursor !== null &&
  world.cursor[1] >= stripFloor(world) - COMPANION.chaseNear * world.size;

const picking = (world: World) => ({
  motion: world.motion,
  canChase: cursorLow(world),
  props: world.props,
});

export function createRoam(
  x: number,
  now: number,
  rand: () => number,
  world: World,
): Roam {
  return {
    x: clampX(x, world),
    y: stripFloor(world),
    h: 0,
    vh: 0,
    activity: "idle",
    t: 0,
    ms: between(COMPANION.pauseMs, rand),
    target: null,
    dir: "front",
    from: "front",
    wait: 0,
    moving: false,
    pace: 0,
    walked: 0,
    swing: 0,
    shakes: [],
    out: false,
    nextTrickAt: now + trickGap(world.silliness, rand),
    readyAt: {},
    point: null,
    pointReadyAt: 0,
    keen: false,
  };
}

/** Turns on the spot toward `dir`. */
const face = (state: Roam, dir: Dir): Roam =>
  dir === state.dir
    ? { ...state, moving: false }
    : {
        ...state,
        from: state.dir,
        dir,
        wait: COMPANION.turnMs,
        moving: false,
      };

/** Turns, then walks to `target`. */
const follow = (state: Roam, target: number): Roam =>
  target === state.x
    ? state
    : face({ ...state, target }, target > state.x ? "right" : "left");

/** Starts an activity standing still, turning back to the viewer. */
const begin = (state: Roam, activity: Activity, ms: number): Roam =>
  face(
    {
      ...state,
      activity,
      ms,
      t: 0,
      target: null,
      pace: 0,
      h: 0,
      vh: 0,
      point: null,
    },
    "front",
  );

/** Somewhere else along the strip. */
const randomX = ({ width, size }: World, rand: () => number) =>
  size / 2 + rand() * Math.max(width - size, 0);

/** Starts a trick, with somewhere to go if it travels. */
function perform(
  state: Roam,
  name: Trick,
  ms: number,
  rand: () => number,
  world: World,
): Roam {
  const { width, size } = world;
  let started = begin(state, name, ms);
  if (name === "hat") {
    const hat = TOYS.hats[Math.floor(rand() * TOYS.hats.length)];
    started = { ...started, hat };
  }
  if (!world.motion) return started;
  const left = state.x < width / 2;
  if (name === "wobble") return follow(started, randomX(world, rand));
  // Across to the far side.
  if (name === "slide") return follow(started, clampX(left ? width : 0, world));
  if (name === "peek") {
    const side = size * COMPANION.peekAt;
    return follow({ ...started, out: true }, left ? side : width - side);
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
  const trick = pickTrick({}, now, rand, picking(world));
  return trick ? perform(state, trick.name, trick.ms, rand, world) : state;
}

export const grab = (state: Roam): Roam => ({
  ...begin(state, "held", Infinity),
  wait: 0,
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
  const floor = stripFloor(world);
  const x = clampX(px, world);
  const h = limit(floor - py - world.size / 2, 0, floor - world.size);
  const speed = (x - state.x) / Math.max(frameMs, 16);
  const swing = limit(
    speed * 1000 * COMPANION.swingPerPx,
    -COMPANION.maxSwing,
    COMPANION.maxSwing,
  );
  const shakes = [...state.shakes, { t: now, speed }].slice(-40);
  return { ...state, x, h, swing, shakes, out: false };
}

/** Lets go: Blub falls straight down, dizzy afterwards if it was shaken. */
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
    // Half the strip's headroom: the drawing lifts a falling Blub as much again.
    const rebound = Math.sqrt(
      2 *
        COMPANION.gravity *
        ((COMPANION.roam.bottomStrip - 1) / 2) *
        world.size ** 2,
    );
    vh = -Math.min(vh * COMPANION.bounce, rebound);
    if (-vh < COMPANION.restSpeed * world.size) return landed();
  }
  return { ...state, h, vh };
}

const PACE: Partial<Record<Activity, number>> = {
  slide: COMPANION.slideSpeed,
  chase: COMPANION.chaseSpeed,
};

const CALM: readonly Activity[] = ["idle", "walk", "look"];

/** Starts, keeps or ends a point. Blub stands still while it lasts. */
function pointing(
  state: Roam,
  now: number,
  rand: () => number,
  world: World,
): Roam {
  const { cursor, size, motion } = world;
  const { chance, durationMs, cooldownMs, minDistance } = COMPANION.point;
  const { fastPxPerMs, dwellMs, near } = COMPANION.point;
  const away = cursor
    ? Math.hypot(
        cursor[0] - state.x,
        cursor[1] - (stripFloor(world) - size / 2),
      )
    : 0;
  // A cursor on top of Blub doesn't use up the chance.
  const keen =
    cursor !== null &&
    away >= minDistance * size &&
    ((world.cursorSpeed ?? 0) > fastPxPerMs ||
      ((world.cursorStill ?? 0) >= dwellMs && away < near * size));
  const calm = motion && cursor && !state.out && CALM.includes(state.activity);
  if (state.point)
    return {
      ...state,
      keen,
      point: calm && now < state.point.until ? state.point : null,
    };
  if (
    !calm ||
    !keen ||
    state.keen ||
    now < state.pointReadyAt ||
    rand() >= chance
  )
    return { ...state, keen };
  const until = now + between(durationMs, rand);
  return {
    ...state,
    keen,
    moving: false,
    point: { until },
    pointReadyAt: until + cooldownMs,
  };
}

/** Turns, or takes one step toward the target. */
function advance(state: Roam, world: World, ms: number): Roam {
  if (state.wait > 0 || state.target === null)
    return {
      ...state,
      wait: Math.max(state.wait - ms, 0),
      moving: false,
      pace: 0,
    };
  const left = state.target - state.x;
  const pace = Math.min(1, state.pace + ms / MOTION.pace.startMs);
  const full =
    (COMPANION.speed * (PACE[state.activity] ?? 1) * world.size * ms) / 1000;
  const reach = full * gear(pace, Math.abs(left) / world.size);
  const walked = state.walked + Math.min(Math.abs(left), reach);
  if (Math.abs(left) > reach)
    return {
      ...state,
      x: state.x + Math.sign(left) * reach,
      walked,
      pace,
      moving: true,
    };
  const arrived = { ...state, x: state.target, walked, pace: 0, target: null };
  return { ...face(arrived, "front"), moving: true };
}

export function step(
  state: Roam,
  now: number,
  frameMs: number,
  rand: () => number,
  world: World,
): Roam {
  // Capped, so a resumed tab doesn't teleport Blub.
  const ms = Math.min(frameMs, COMPANION.maxFrameMs);
  const swing = state.swing * Math.exp(-ms / COMPANION.swingEaseMs);
  const posed = pointing(state, now, rand, world);
  // The activity waits while Blub points.
  let next: Roam = { ...posed, t: state.t + (posed.point ? 0 : ms), swing };

  // Props switched off mid-trick: put it away.
  if (world.props === false && PROP_TRICKS.includes(next.activity))
    next = begin(next, "idle", COMPANION.pauseMs[0]);

  // Held Blub follows the pointer instead.
  if (next.activity === "held") next = { ...next, out: false };
  else if (next.activity === "fall") next = fall(next, ms / 1000, world);
  else if (posed.point) next = { ...next, moving: false, pace: 0 };
  else if (!world.motion) {
    if (next.activity === "walk")
      next = begin(next, "idle", COMPANION.pauseMs[0]);
    else next = { ...next, target: null, moving: false };
  } else {
    if (next.activity === "chase") {
      if (!cursorLow(world)) next = { ...next, target: null, t: next.ms };
      else if (next.target === null) {
        const gap = world.cursor![0] - next.x;
        const short = world.size * COMPANION.chaseStop;
        if (Math.abs(gap) > short)
          next = follow(
            next,
            clampX(world.cursor![0] - Math.sign(gap) * short, world),
          );
      }
    }
    next = advance(next, world, ms);
  }

  // The strip and its sides, whatever the window has done since.
  const side = next.out ? world.size * COMPANION.peekAt : world.size / 2;
  const x = clampX(next.x, world, side);
  const inside = x === clampX(x, world);
  next = {
    ...next,
    x,
    y: stripFloor(world),
    out: next.out && (next.activity === "peek" || !inside),
    target:
      next.target === null || next.target === clampX(next.target, world, side)
        ? next.target
        : null,
  };

  if (next.activity === "held" || next.activity === "fall" || next.point)
    return next;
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
    const trick = pickTrick(next.readyAt, now, rand, picking(world));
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
  return follow(
    { ...next, activity: "walk", ms: Infinity, t: 0 },
    randomX(world, rand),
  );
}
