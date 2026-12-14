/**
 * How Blub moves from one frame to the next: springs, waddle, blinking,
 * breathing, flaps and squash. Pure: time and random are passed in, and one
 * state object per Blub is changed in place.
 */
import { MOTION, PENGUIN, POSES } from "../game/config";
import type { ExpressionName } from "./expressions";
import { createPose, poseAt } from "./pose";

export interface Spring {
  x: number;
  v: number;
}
export interface SpringShape {
  /** Natural frequency, and damping: 1 never overshoots. */
  hz: number;
  damping: number;
}

/** A damped spring, in fixed small steps so any frame rate lands the same. */
export function spring(
  s: Spring,
  goal: number,
  dtMs: number,
  { hz, damping }: SpringShape,
) {
  const w = 2 * Math.PI * hz;
  for (let left = dtMs; left > 0; left -= MOTION.stepMs) {
    const dt = Math.min(left, MOTION.stepMs) / 1000;
    s.v += (w * w * (goal - s.x) - 2 * damping * w * s.v) * dt;
    s.x += s.v * dt;
  }
}

/** The share of the way to a goal covered in `dtMs`; 95% after `easeMs`. */
export const ease = (dtMs: number, easeMs: number) =>
  1 - Math.exp((-3 * dtMs) / easeMs);

const between = ([min, max]: readonly [number, number], rand: () => number) =>
  min + rand() * (max - min);

export interface Blink {
  /** When the next one starts; NaN until the first frame. */
  at: number;
  /** This one is the second of a pair. */
  second: boolean;
}

/** 0 is open, 1 half shut, 2 shut. */
export type Lid = 0 | 1 | 2;

export function blinkLid(b: Blink, now: number, rand: () => number): Lid {
  const { gapMs, ms, halfMs, doubleChance, doubleGapMs } = MOTION.blink;
  if (Number.isNaN(b.at)) b.at = now + between(gapMs, rand);
  const t = now - b.at;
  if (t < 0) return 0;
  if (t < ms) return t < halfMs || t >= ms - halfMs ? 1 : 2;
  b.second = !b.second && rand() < doubleChance;
  b.at = now + (b.second ? doubleGapMs : between(gapMs, rand));
  return 0;
}

export interface MotionInput {
  name: ExpressionName;
  /** The face on show, when it differs from the pose. */
  face?: ExpressionName;
  /** Time in the pose. 0 holds it still. */
  t: number;
  /** Waddle phase while walking, else null. */
  stride: number | null;
  /** Height off the ground, world units. */
  hop: number;
  /** Extra flipper lift, and height scale: under 1 is a crouch. */
  raise?: number;
  squat?: number;
  pointLift?: readonly [number, number];
  /** Flippers swung fore and aft, radians. */
  arms?: number;
  /** Feet hanging, 0 to 1. */
  dangle?: number;
  /** The most Blub's top may rise above standing, hop included. */
  headroom?: number;
}

export interface Motion {
  // What the renderer draws.
  x: number;
  y: number;
  roll: number;
  turn: number;
  /** Extra tip forward, radians. */
  lean: number;
  scale: [number, number, number];
  /** Flipper lift, [left, right], and swing fore and aft. */
  lift: [number, number];
  arms: number;
  /** Each foot off the floor, and forward. */
  step: [number, number];
  reach: [number, number];
  lid: Lid;

  // What it remembers.
  pose: ReturnType<typeof createPose>;
  blink: Blink;
  squash: Spring;
  flippers: [Spring, Spring];
  paddle: Spring;
  wobble: Spring;
  glance: Spring;
  /** How much of the waddle is showing, 0 to 1, and where in it. */
  gait: number;
  phase: number;
  walking: boolean;
  breath: number;
  face: ExpressionName | null;
  airborne: boolean;
  held: boolean;
  hop: number;
  flapFrom: number;
  flapSize: number;
  nextFlap: number;
  started: boolean;
}

const still = (): Spring => ({ x: 0, v: 0 });

export const createMotion = (): Motion => ({
  x: 0,
  y: 0,
  roll: 0,
  turn: 0,
  lean: 0,
  scale: [1, 1, 1],
  lift: [0, 0],
  arms: 0,
  step: [0, 0],
  reach: [0, 0],
  lid: 0,
  pose: createPose(),
  blink: { at: NaN, second: false },
  squash: { x: 1, v: 0 },
  flippers: [still(), still()],
  paddle: still(),
  wobble: still(),
  glance: still(),
  gait: 0,
  phase: 0,
  walking: false,
  breath: 0,
  face: null,
  airborne: false,
  held: false,
  hop: 0,
  flapFrom: -Infinity,
  flapSize: 0,
  nextFlap: NaN,
  started: false,
});

const limit = (k: number) =>
  Math.min(Math.max(k, MOTION.squash.min), MOTION.squash.max);

/** Height of Blub's top above its feet, for the headroom. */
const HEIGHT = PENGUIN.standHeight + PENGUIN.radii[1];

/**
 * One frame. With `moving` false (reduced motion) Blub only breathes and
 * blinks: everything else goes straight to its resting place.
 */
export function stepMotion(
  m: Motion,
  input: MotionInput,
  now: number,
  dtMs: number,
  rand: () => number,
  moving: boolean,
) {
  const {
    name,
    face = name,
    stride,
    hop,
    raise = 0,
    squat = 1,
    arms = 0,
    dangle = 0,
    headroom = Infinity,
  } = input;
  const dt = Math.min(Math.max(dtMs, 0), MOTION.maxFrameMs);
  const pose = poseAt(POSES[name], moving ? input.t : 0, m.pose);
  const asleep = face === "sleeping";
  const changed = m.face !== null && face !== m.face;
  m.face = face;

  // Waddle: eases in and out, and wobbles to rest.
  const walking = moving && stride !== null;
  if (walking) m.phase = stride;
  const { gait } = MOTION;
  m.gait += ((walking ? 1 : 0) - m.gait) * ease(dt, gait.easeMs);
  if (m.walking && !walking) m.wobble.v += gait.settle;
  m.walking = walking;

  // Take-off, landing and being picked up or petted.
  const { squash } = MOTION;
  const airborne = moving && hop > squash.air;
  const held = dangle > 0.5;
  if (moving && m.started) {
    if (airborne && !m.airborne) m.squash.v += squash.takeoff;
    if (!airborne && m.airborne) {
      m.squash.v += squash.land;
      for (const flipper of m.flippers) flipper.v -= MOTION.flap.landKick;
    }
    if (held && !m.held) m.squash.v += squash.pickUp;
    if (changed && !asleep) {
      if (face === "petted") m.squash.v += squash.pet;
      // A tilt and a glance to one side, with a little puff.
      const side = rand() < 0.5 ? -1 : 1;
      m.wobble.v += side * MOTION.react.tilt;
      m.glance.v -= side * MOTION.react.glance;
      m.squash.v -= MOTION.react.puff;
    }
  }
  m.airborne = airborne;
  m.held = held;

  // Flaps: now and then, and a burst on cheering up.
  const { flap } = MOTION;
  if (Number.isNaN(m.nextFlap)) m.nextFlap = now + between(flap.gapMs, rand);
  if (moving && !asleep) {
    const glad = flap.excited.includes(face);
    if (changed && glad) {
      m.flapFrom = now;
      m.flapSize = flap.big;
    } else if (now >= m.nextFlap) {
      m.flapFrom = now;
      m.flapSize = glad ? flap.big : flap.small;
      m.nextFlap = now + between(flap.gapMs, rand);
    }
  }
  const since = now - m.flapFrom;
  const beat =
    moving && since < flap.ms
      ? Math.abs(Math.sin((since / flap.ms) * Math.PI * 2)) * m.flapSize
      : 0;
  // Flippers trail the body: up as it falls, down as it rises.
  const climb = dt ? (hop - m.hop) / (dt / 1000) : 0;
  m.hop = hop;
  const air = airborne ? Math.min(hop / flap.hopFull, 1) * flap.hop : 0;
  const trail = moving
    ? Math.min(Math.max(-climb * flap.drag, -flap.hop), flap.hop)
    : 0;

  const wave = Math.sin(m.phase);
  const g = m.gait;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    // A flipper goes up as the opposite foot does.
    const goal =
      pose.lift[i] +
      raise +
      (input.pointLift?.[i] ?? 0) +
      Math.max(-side * wave, 0) * gait.flipper * g +
      beat +
      air +
      trail;
    const flipper = m.flippers[i];
    if (moving && m.started) spring(flipper, goal, dt, flap.spring);
    else {
      flipper.x = goal;
      flipper.v = 0;
    }
    m.lift[i] = flipper.x;
    // Feet follow the body a little late.
    const own = m.phase - gait.footDelay;
    m.step[i] = Math.max(side * Math.sin(own), 0) * gait.footLift * g;
    m.reach[i] = -side * Math.cos(own) * gait.footReach * g;
  }

  if (moving && m.started) {
    spring(m.squash, limit(squat), dt, squash.spring);
    spring(m.paddle, arms, dt, flap.spring);
    spring(m.wobble, 0, dt, MOTION.react.spring);
    spring(m.glance, 0, dt, MOTION.react.spring);
  } else {
    m.squash.x = moving ? limit(squat) : 1;
    m.paddle.x = moving ? arms : 0;
    m.squash.v = m.paddle.v = m.wobble.x = m.wobble.v = 0;
    m.glance.x = m.glance.v = 0;
  }
  m.arms = m.paddle.x;

  m.x = pose.x;
  m.y = pose.y * (1 - g) + Math.abs(wave) * gait.bob * g;
  m.roll =
    POSES[name].roll +
    (pose.roll - POSES[name].roll) * (1 - g) +
    wave * gait.roll * g +
    m.wobble.x;
  m.turn = pose.turn * (1 - g) + m.glance.x;
  m.lean = gait.lean * g;

  // Breathing, on its own clock so changing its pace never jumps.
  const breath = MOTION.breath[asleep ? "asleep" : "idle"];
  m.breath = (m.breath + dt / breath.periodMs) % 1;
  const chest = Math.sin(m.breath * Math.PI * 2) * breath.amount;

  // Squash keeps the volume: what height loses, width and depth gain.
  let k = limit(m.squash.x);
  const swell = 1 + chest * breath.rise;
  const most = (1 + (headroom - hop - m.y) / HEIGHT) / swell;
  if (k > 1) k = Math.max(1, Math.min(k, most));
  const wide = 1 / Math.sqrt(k);
  m.scale[0] = pose.scale[0] * wide * (1 + chest);
  m.scale[1] = pose.scale[1] * k * swell;
  m.scale[2] = wide * (1 + chest);

  m.lid = blinkLid(m.blink, now, rand);
  m.started = true;
  return m;
}
