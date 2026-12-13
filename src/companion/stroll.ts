/** Where the companion walks. Pure: time and random are passed in. */
import { COMPANION } from "../game/config";

export type Activity = keyof typeof COMPANION.activities;

export interface Stroll {
  /** Centre, pixels from the left of the floor. */
  x: number;
  /** Feet above the floor, pixels. */
  y: number;
  activity: Activity | "held" | "fall";
  /** Time left in the activity, or into the hop. */
  msLeft: number;
  dir: -1 | 1;
  /** Downward speed while falling. */
  vy: number;
  swing: number;
  /** Distance walked, for the waddle phase. */
  walked: number;
}

export interface Surroundings {
  width: number;
  /** Blub's height in pixels. */
  size: number;
  /** The mood's walking multiplier. */
  speed: number;
  /** Free to wander: awake and not busy with an action. */
  free: boolean;
  /** False under reduced motion. */
  motion: boolean;
}

export const clampX = (x: number, { width, size }: Surroundings) =>
  Math.max(size / 2, Math.min(x, width - size / 2));

export function createStroll(
  side: "bottom-right" | "bottom-left",
  { width, size }: Pick<Surroundings, "width" | "size">,
): Stroll {
  const inset = COMPANION.margin + size / 2;
  return {
    x: side === "bottom-left" ? inset : width - inset,
    y: 0,
    activity: "pause",
    msLeft: COMPANION.activities.pause.ms[0],
    dir: side === "bottom-left" ? 1 : -1,
    vy: 0,
    swing: 0,
    walked: 0,
  };
}

function next(state: Stroll, rand: () => number): Stroll {
  const entries = Object.entries(COMPANION.activities) as [
    Activity,
    (typeof COMPANION.activities)[Activity],
  ][];
  let pick = rand() * entries.reduce((sum, [, a]) => sum + a.weight, 0);
  const [activity, { ms }] =
    entries.find(([, a]) => (pick -= a.weight) < 0) ?? entries[0];
  return {
    ...state,
    activity,
    msLeft: ms[0] + rand() * (ms[1] - ms[0]),
    dir:
      activity === "walk" && rand() < 0.5
        ? -1
        : activity === "walk"
          ? 1
          : state.dir,
  };
}

const rest = (state: Stroll): Stroll => ({
  ...state,
  y: 0,
  vy: 0,
  activity: "pause",
  msLeft: COMPANION.activities.pause.ms[0],
});

export function step(
  state: Stroll,
  frameMs: number,
  rand: () => number,
  around: Surroundings,
): Stroll {
  // Capped, so a resumed tab doesn't teleport Blub.
  const ms = Math.min(frameMs, COMPANION.maxFrameMs);
  const seconds = ms / 1000;
  const x = clampX(state.x, around);
  const swing = state.swing * Math.exp(-ms / COMPANION.swingEaseMs);

  if (state.activity === "held") return { ...state, x, swing };
  if (state.activity === "fall") {
    const vy = state.vy + COMPANION.gravity * around.size * seconds;
    const y = state.y - vy * seconds;
    return y > 0 && around.motion
      ? { ...state, x, y, vy, swing }
      : rest({ ...state, x, swing });
  }
  if (!around.free || !around.motion) return rest({ ...state, x, swing });

  const msLeft = state.msLeft - ms;
  if (msLeft <= 0) return next(rest({ ...state, x, swing }), rand);
  if (state.activity === "hop") {
    const [total] = COMPANION.activities.hop.ms;
    const y =
      Math.sin((1 - msLeft / total) * Math.PI) *
      COMPANION.hopHeight *
      around.size;
    return { ...state, x, y, msLeft, swing };
  }
  if (state.activity !== "walk") return { ...state, x, msLeft, swing };

  const reach = COMPANION.speed * around.size * around.speed * seconds;
  const wanted = x + state.dir * reach;
  const moved = clampX(wanted, around);
  return {
    ...state,
    x: moved,
    // Turns round at either side.
    dir: moved === wanted ? state.dir : state.dir === 1 ? -1 : 1,
    walked: state.walked + Math.abs(moved - x),
    msLeft,
    swing,
  };
}

export const grab = (state: Stroll): Stroll => ({
  ...state,
  activity: "held",
  vy: 0,
});

/** Moves a held Blub. The swing trails the sideways speed. */
export function drag(
  state: Stroll,
  x: number,
  y: number,
  frameMs: number,
  around: Surroundings,
): Stroll {
  const to = clampX(x, around);
  const speed = ((to - state.x) / Math.max(frameMs, 16)) * 1000;
  const swing = Math.max(
    -COMPANION.maxSwing,
    Math.min(speed * COMPANION.swingPerPx, COMPANION.maxSwing),
  );
  return { ...state, x: to, y: Math.max(y, 0), swing };
}

export const drop = (state: Stroll): Stroll => ({
  ...state,
  activity: "fall",
  vy: 0,
});
