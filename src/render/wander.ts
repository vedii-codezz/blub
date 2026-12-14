/** Where Blub walks. Pure: time and random are passed in. */
import { CAMERA, ISLAND, MOTION, PROPS, WANDER } from "../game/config";

export interface Point {
  x: number;
  z: number;
}

export interface Walker extends Point {
  /** Radians around the up axis. 0 faces the camera (+z). */
  heading: number;
  target: Point | null;
  pauseMs: number;
  /** Time spent on the current target. */
  walkMs: number;
  /** Share of full speed, building up after a start. */
  pace: number;
}

export const walkRadius = ISLAND.radius - WANDER.margin;

/** Height of the domed snow at a spot. */
export const groundHeight = (x: number, z: number) =>
  -ISLAND.drop * ((x * x + z * z) / ISLAND.radius ** 2);

export const createWalker = (
  [x, z]: readonly [number, number] = WANDER.start,
): Walker => ({
  x,
  z,
  heading: 0,
  target: null,
  pauseMs: WANDER.pauseMs[0],
  walkMs: 0,
  pace: 0,
});

const blocker = ({ x, z }: Point) =>
  PROPS.find((p) => Math.hypot(x - p.x, z - p.z) < p.radius + WANDER.body);

/** On the walkable disc and clear of every prop. */
export const isFree = (p: Point) =>
  Math.hypot(p.x, p.z) <= walkRadius + 1e-6 && !blocker(p);

const clampToDisc = ({ x, z }: Point): Point => {
  const k = Math.min(1, walkRadius / (Math.hypot(x, z) || 1));
  return { x: x * k, z: z * k };
};

/** The closest walkable spot: on the island, else on the rim of a prop. */
export function nearestFree(point: Point): Point {
  const clamped = clampToDisc(point);
  if (isFree(clamped)) return clamped;
  let best: Point = { x: 0, z: 0 };
  let bestGap = Infinity;
  for (const prop of PROPS) {
    const r = prop.radius + WANDER.body + 1e-3;
    for (let i = 0; i < 90; i++) {
      const angle = (i / 90) * Math.PI * 2;
      const p = {
        x: prop.x + Math.cos(angle) * r,
        z: prop.z + Math.sin(angle) * r,
      };
      const gap = Math.hypot(p.x - point.x, p.z - point.z);
      if (gap < bestGap && isFree(p)) {
        best = p;
        bestGap = gap;
      }
    }
  }
  return best;
}

const clearPath = (from: Point, to: Point) => {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.2);
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const p = {
      x: from.x + (to.x - from.x) * k,
      z: from.z + (to.z - from.z) * k,
    };
    if (!isFree(p)) return false;
  }
  return true;
};

/** A random spot Blub can walk to in a straight line, or null this time. */
export function pickTarget(from: Point, rand: () => number): Point | null {
  for (let i = 0; i < WANDER.pickTries; i++) {
    const r = walkRadius * Math.sqrt(rand());
    const angle = rand() * Math.PI * 2;
    const p = { x: r * Math.cos(angle), z: r * Math.sin(angle) };
    if (isFree(p) && clearPath(from, p)) return p;
  }
  return null;
}

export const sendTo = (walker: Walker, to: Point): Walker => ({
  ...walker,
  target: nearestFree(to),
  pauseMs: 0,
  walkMs: 0,
});

/** Turns the short way round, at most `by` radians. */
export function turnToward(from: number, to: number, by: number) {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.min(Math.max(gap, -by), by);
}

/** One frame of walking or pausing. `speed` comes from the mood. */
export function stepWalker(
  walker: Walker,
  frameMs: number,
  rand: () => number,
  speed: number,
): Walker {
  // Capped, so a resumed tab doesn't teleport Blub.
  const seconds = Math.min(frameMs, WANDER.maxFrameMs) / 1000;
  const turn = WANDER.turnSpeed * seconds;
  const { target } = walker;

  if (!target) {
    // Looks around towards the player while pausing.
    const heading = turnToward(walker.heading, 0, turn);
    const pauseMs = walker.pauseMs - seconds * 1000;
    if (pauseMs > 0) return { ...walker, heading, pauseMs, pace: 0 };
    const next = pickTarget(walker, rand);
    return { ...walker, heading, pauseMs: 0, target: next, walkMs: 0, pace: 0 };
  }

  const [min, max] = WANDER.pauseMs;
  const stop = {
    target: null,
    walkMs: 0,
    pace: 0,
    pauseMs: min + rand() * (max - min),
  };
  const dx = target.x - walker.x;
  const dz = target.z - walker.z;
  const left = Math.hypot(dx, dz);
  const pace = Math.min(
    1,
    walker.pace + (seconds * 1000) / MOTION.pace.startMs,
  );
  const reach =
    WANDER.speed * speed * seconds * gear(pace, left / CAMERA.blubHeight);
  const walkMs = walker.walkMs + seconds * 1000;
  if (left <= reach || walkMs > WANDER.giveUpMs)
    return { ...walker, ...(left <= reach ? target : {}), ...stop };

  let next = nearestFree({
    x: walker.x + (dx / left) * reach,
    z: walker.z + (dz / left) * reach,
  });
  const prop = blocker({
    x: walker.x + (dx / left) * reach,
    z: walker.z + (dz / left) * reach,
  });
  if (prop) {
    // Slide round the prop towards the target; the other way if the island's
    // edge blocks that side.
    const angle = Math.atan2(walker.z - prop.z, walker.x - prop.x);
    const side = Math.cos(angle) * dz - Math.sin(angle) * dx >= 0 ? 1 : -1;
    const slide = (way: number) =>
      nearestFree({
        x: walker.x - Math.sin(angle) * way * reach,
        z: walker.z + Math.cos(angle) * way * reach,
      });
    next = slide(side);
    if (Math.hypot(next.x - walker.x, next.z - walker.z) < reach / 2)
      next = slide(-side);
  }
  const heading = turnToward(
    walker.heading,
    Math.atan2(next.x - walker.x, next.z - walker.z),
    turn,
  );
  return { ...walker, ...next, heading, walkMs, pace };
}

/** Share of full speed: building up, and braking when nearly there. */
export function gear(pace: number, heightsLeft: number) {
  const { brake, min } = MOTION.pace;
  return Math.max(min, Math.min(pace, heightsLeft / brake));
}

/** The waddle phase after moving: it follows the distance, not the clock. */
export const strideOn = (stride: number, from: Point, to: Point) =>
  stride +
  (Math.hypot(to.x - from.x, to.z - from.z) / WANDER.stride) * Math.PI * 2;

/** Height scale just before a happy hop. */
export function hopSquat(t: number) {
  const { everyMs } = WANDER.hop;
  const { crouch, crouchMs } = MOTION.squash;
  return t % everyMs >= everyMs - crouchMs ? crouch : 1;
}

/** Height of the happy hop at time `t`. */
export function hopHeight(t: number) {
  const { everyMs, ms, height } = WANDER.hop;
  const into = t % everyMs;
  return t > everyMs && into < ms
    ? Math.sin((into / ms) * Math.PI) * height
    : 0;
}
