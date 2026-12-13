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
  type ReadyAt,
  type Shake,
  type Silliness,
  type Trick,
} from "./behaviour";
import {
  chaseLeg,
  clampPoint,
  dirTo,
  limit,
  legs,
  planTrip,
  type Dir,
  type Point,
} from "./path";

export { clampPoint, type Point };

export type Activity =
  "idle" | "walk" | "jump" | "dizzy" | "held" | "fall" | Trick;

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
  /** Corners still to reach. Empty when going nowhere. */
  route: readonly Point[];
  /** The way Blub faces, and faced before the current turn. */
  dir: Dir;
  from: Dir;
  /** Time left standing (a corner's rest, then the turn) before moving. */
  wait: number;
  moving: boolean;
  /** Distance walked, for the waddle phase. */
  walked: number;
  swing: number;
  shakes: readonly Shake[];
  /** Past the side edge, peeking or on the way back. */
  out: boolean;
  nextTrickAt: number;
  readyAt: ReadyAt;
}

/** Smaller further up the screen. */
export function depthAt(y: number, { height, size }: World) {
  const share = (y - size) / Math.max(height - size, 1);
  return (
    COMPANION.depthTop +
    (1 - COMPANION.depthTop) * Math.max(0, Math.min(share, 1))
  );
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
    route: [],
    dir: "down",
    from: "down",
    wait: 0,
    moving: false,
    walked: 0,
    swing: 0,
    shakes: [],
    out: false,
    nextTrickAt: now + trickGap(world.silliness, rand),
    readyAt: {},
  };
}

/** Turns on the spot toward `dir`, after `rest`. */
const face = (state: Roam, dir: Dir, rest = 0): Roam =>
  dir === state.dir
    ? { ...state, from: dir, wait: rest, moving: false }
    : {
        ...state,
        from: state.dir,
        dir,
        wait: rest + COMPANION.turnMs,
        moving: false,
      };

/** Sets off along `route`, turning to the first leg. */
const follow = (state: Roam, route: readonly Point[], rest = 0): Roam =>
  route.length
    ? face({ ...state, route }, dirTo([state.x, state.y], route[0]), rest)
    : { ...state, route, moving: false, wait: 0 };

/** Starts an activity standing still, turning back to the viewer. */
const begin = (state: Roam, activity: Activity, ms: number): Roam =>
  face({ ...state, activity, ms, t: 0, route: [], h: 0, vh: 0 }, "down");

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
  const here: Point = [state.x, state.y];
  if (name === "wobble")
    return follow(started, planTrip(here, world, rand, state.out));
  if (name === "slide") {
    // Across to the far side.
    const x = state.x < width / 2 ? width - size / 2 : size / 2;
    return follow(started, legs(here, [x, state.y], true));
  }
  if (name === "peek") {
    const side = size * COMPANION.peekAt;
    const x = state.x < width / 2 ? side : width - side;
    return follow({ ...started, out: true }, legs(here, [x, state.y], true));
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

/** One step along the current leg: only ever one of x and y. */
function advance(state: Roam, pace: number, world: World, ms: number): Roam {
  const [corner, ...rest] = state.route;
  if (!corner) return { ...state, moving: false };
  if (state.wait > 0) return { ...state, wait: state.wait - ms, moving: false };
  const axis = state.dir === "left" || state.dir === "right" ? 0 : 1;
  const here = [state.x, state.y];
  const left = corner[axis] - here[axis];
  const reach = (COMPANION.speed * pace * world.size * ms) / 1000;
  here[axis] =
    Math.abs(left) <= reach
      ? corner[axis]
      : here[axis] + Math.sign(left) * reach;
  const moved: Roam = {
    ...state,
    x: here[0],
    y: here[1],
    moving: true,
    walked: state.walked + Math.min(Math.abs(left), reach),
  };
  return Math.abs(left) > reach
    ? moved
    : follow({ ...moved, moving: true }, rest, COMPANION.cornerMs);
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
  else if (!world.motion) {
    if (next.activity === "walk")
      next = begin(next, "idle", COMPANION.pauseMs[0]);
    else next = { ...next, route: [], moving: false };
  } else {
    if (next.activity === "chase" && world.cursor && !next.route.length) {
      const goal = clampPoint(
        [world.cursor[0], world.cursor[1] + world.size / 2],
        world,
      );
      const here: Point = [next.x, next.y];
      const far =
        Math.hypot(goal[0] - next.x, goal[1] - next.y) >
        world.size * COMPANION.chaseStop;
      const leg = chaseLeg(here, goal, world.size * COMPANION.chaseSlack);
      if (far && leg) next = follow(next, [leg]);
    }
    next = next.route.length
      ? advance(next, PACE[next.activity] ?? 1, world, ms)
      : { ...next, wait: Math.max(next.wait - ms, 0), moving: false };
  }

  // Keep in bounds, whatever the window has done since. A frame that pulls
  // Blub back in does so on one axis and walks no further.
  const side = next.out ? world.size * COMPANION.peekAt : world.size / 2;
  if (next.activity !== "held") {
    const [x, y] = clampPoint([state.x, state.y], world, side);
    if (x !== state.x || y !== state.y)
      next = {
        ...next,
        x,
        y: x === state.x ? y : state.y,
        route: [],
        moving: false,
      };
  }
  // A route that no longer fits is dropped rather than bent.
  const fits = next.route.every((p) => {
    const [px, py] = clampPoint(p, world, side);
    return px === p[0] && py === p[1];
  });
  const inside =
    next.x >= world.size / 2 && next.x <= world.width - world.size / 2;
  next = {
    ...next,
    out: next.out && (next.activity === "peek" || !inside),
    route: fits ? next.route : [],
  };

  if (next.activity === "held" || next.activity === "fall") return next;
  const arrived =
    !next.route.length &&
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
  const trip = planTrip([next.x, next.y], world, rand, next.out);
  return follow({ ...next, activity: "walk", ms: Infinity, t: 0 }, trip);
}
