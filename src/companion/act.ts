/** How each activity looks: face, pose and body movement. Pure. */
import { CAMERA, COMPANION, MOTION, POSES, TOYS } from "../game/config";
import type { HatStyle, ToyKind } from "../game/toys";
import type { ExpressionName } from "../render/expressions";
import { poseAt } from "../render/pose";
import { stripFloor, type Dir, type Roam, type World } from "./roam";

export interface Look {
  /** Face and base pose, from the game's own expressions. */
  name: ExpressionName;
  /** A different face over that pose. */
  face?: ExpressionName;
  /** What Blub has out, how long it has, and which hat. */
  toy?: ToyKind;
  toyT?: number;
  hat?: HatStyle;
  /** How far above the beak the puff is, in world units. */
  puffUp?: number;
  /** Reduced motion: toys are held still. */
  still?: boolean;
  /** Asleep under the blanket. */
  covered?: boolean;
  /** Time in the pose. 0 holds it still. */
  t: number;
  heading: number;
  stride: number | null;
  /** Lean sideways and tip forward, radians. */
  lean: number;
  pitch: number;
  /** Extra flipper lift, height scale, hop in world units, hanging feet. */
  raise: number;
  squat: number;
  hop: number;
  dangle: number;
  /** Flippers swinging fore and aft. */
  arms: number;
  /** Extra lift for each flipper, [screen left, screen right]. */
  pointLift?: readonly [number, number];
  /** How far the face is turned toward the cursor, radians across and up. */
  gaze?: readonly [number, number];
  /** Progress of a sneeze's snow puff, 0 to 1. */
  puff: number | null;
}

// Screen right is +x. Blub is seen side on or from the front, never behind.
const HEADINGS: Record<Dir, number> = {
  right: COMPANION.profile,
  left: -COMPANION.profile,
  front: 0,
};

/** Room to leave the ground inside the strip, in world units. */
export const HEADROOM = (COMPANION.roam.bottomStrip - 1) * CAMERA.blubHeight;
/** The highest hop: a breath's rise is left over. */
const HOP = HEADROOM - 0.03;

/** A crouch, then an arc `upMs` long: how high, 0 to 1, and how squashed. */
function leap(t: number, upMs: number) {
  const { crouch, crouchMs } = MOTION.squash;
  const air = (t - crouchMs) / upMs;
  return {
    up: air > 0 && air < 1 ? Math.sin(air * Math.PI) : 0,
    squat: t < crouchMs ? crouch : 1,
  };
}

/** Eases round the short way while turning on the spot. */
function headingOf({ dir, from, wait }: Roam) {
  const left = Math.min(wait / COMPANION.turnMs, 1);
  if (left <= 0) return HEADINGS[dir];
  const back = HEADINGS[from] - HEADINGS[dir];
  return HEADINGS[dir] + Math.atan2(Math.sin(back), Math.cos(back)) * left;
}

const swing = (t: number, periodMs: number) =>
  Math.sin((t / periodMs) * Math.PI * 2);

/** `size` is Blub's height in pixels, for the waddle phase. */
export function lookOf(state: Roam, size: number, motion: boolean): Look {
  const { activity, t, moving } = state;
  const part = state.ms > 0 && state.ms < Infinity ? t / state.ms : 0;
  // Phase follows the distance covered: one step per `stepLength`.
  const phase = (state.walked / (size * COMPANION.stepLength)) * Math.PI;
  const look: Look = {
    name: "content",
    t,
    heading: headingOf(state),
    stride: moving ? phase : null,
    lean: 0,
    pitch: 0,
    raise: 0,
    squat: 1,
    hop: 0,
    dangle: 0,
    arms: moving ? Math.sin(phase) * COMPANION.armSwing : 0,
    puff: null,
  };
  if (activity === "idle") look.name = "happy";
  /** The toy trick's pose, face and prop; at its end, a puff instead. */
  const playing = (toy: ToyKind): Look => {
    const { pose, face } = TOYS.kinds[toy];
    const left = state.ms - t;
    return motion && left < TOYS.puffMs
      ? {
          ...look,
          puff: 1 - left / TOYS.puffMs,
          puffUp: toy === "hat" ? 1.1 : 0,
        }
      : { ...look, name: pose, face, toy, toyT: t, hat: state.hat };
  };

  if (!motion) {
    // Only the face changes; the animator still breathes and blinks.
    const face = {
      look: "bored",
      nap: "sleepy",
      jump: "petted",
    } as const;
    const name = activity in face ? face[activity as keyof typeof face] : null;
    const worn =
      activity === "hat"
        ? playing("hat")
        : activity === "read"
          ? playing("newspaper")
          : look;
    return {
      ...worn,
      still: true,
      name: name ?? worn.name,
      t: 0,
      heading: 0,
      stride: null,
      squat: 1,
    };
  }

  switch (activity) {
    case "hat":
      return playing("hat");
    case "read":
      return playing("newspaper");
    case "ball":
      return playing("ball");
    case "cocoa":
      return playing("cocoa");
    case "wobble":
      return { ...look, name: "happy", lean: swing(t, 500) * 0.3 };
    case "spin":
      return { ...look, heading: part * Math.PI * 6, raise: 0.7 };
    case "hop": {
      // Ends on the ground, with time to settle.
      const { up, squat } = leap(t, state.ms - MOTION.squash.crouchMs * 2);
      return {
        ...look,
        // The face only: the "playing" pose would bounce on top of the hop.
        face: "playing",
        hop: up * (HOP - POSES.content.bob),
        squat,
        raise: Math.abs(swing(t, 250)),
      };
    }
    case "slide":
      // Head first along the leg, once turned to it.
      return state.wait > 0
        ? look
        : {
            ...look,
            name: "petted",
            stride: null,
            arms: 0,
            pitch: 1,
            raise: 0.6,
            hop: 0.15,
          };
    case "faceplant": {
      const down = Math.min(part / 0.15, 1) - Math.max((part - 0.7) / 0.3, 0);
      return {
        ...look,
        name: part < 0.7 ? "sad" : "content",
        pitch: down * 1.35,
      };
    }
    case "chase":
      return { ...look, name: "playing" };
    case "peek": {
      if (state.target !== null) return look;
      // Lean into the screen, bobbing out and back.
      const inward = state.x < size ? 1 : -1;
      const out = 0.5 + swing(t, 2600) / 2;
      return { ...look, heading: inward * 0.5, lean: -inward * out * 0.45 };
    }
    case "sneeze": {
      // Wind up, then let go.
      if (part < 0.6) return { ...look, name: "sleepy", squat: 1 + part * 0.2 };
      const after = (part - 0.6) / 0.4;
      return {
        ...look,
        name: "hungry",
        squat: 0.82 + after * 0.18,
        pitch: (1 - after) * 0.35,
        puff: after,
      };
    }
    case "dance":
      return {
        ...look,
        face: "playing",
        heading: swing(t, 1400) * 0.8,
        lean: swing(t, 700) * 0.35,
        hop: Math.abs(swing(t, 700)) * (HOP - POSES.content.bob) * 0.5,
      };
    case "nap":
      return t < COMPANION.yawnMs
        ? { ...look, name: "sleepy", squat: 1.08, raise: 0.6 }
        : { ...look, name: "sleeping" };
    case "look":
      return { ...look, name: "bored", heading: swing(t, state.ms) * 1.1 };
    case "jump": {
      const { up, squat } = leap(t, state.ms * 0.6);
      return {
        ...look,
        name: part < 0.45 ? "hungry" : "petted",
        hop: up * HOP,
        squat,
        raise: part < 0.45 ? 1 : 0.3,
      };
    }
    case "dizzy":
      return {
        ...look,
        name: "playing",
        heading: swing(t, 1100) * 0.6,
        lean: swing(t, 800) * 0.3,
      };
    case "held":
    case "fall":
      return {
        ...look,
        heading: 0,
        stride: null,
        lean: state.swing,
        raise: COMPANION.dangleRaise,
        dangle: 1,
        // Room under the feet for them to hang, none left on landing.
        hop: Math.min((state.h / size) * CAMERA.blubHeight, 0.3),
      };
    default:
      return look;
  }
}

/** Where the cursor pulls Blub's pose. All zero is at rest. */
export interface Aim {
  /** How much of a point, 0 to 1. */
  amount: number;
  turn: number;
  left: number;
  right: number;
  gazeX: number;
  gazeY: number;
}

export const REST: Aim = {
  amount: 0,
  turn: 0,
  left: 0,
  right: 0,
  gazeX: 0,
  gazeY: 0,
};

const unit = (v: number) => Math.max(-1, Math.min(v, 1));

export function aimAt(state: Roam, world: World): Aim {
  const { cursor, size } = world;
  if (!cursor || state.activity === "held") return REST;
  const { aboveBand, turn, raise, raiseUp, gazeRange } = COMPANION.point;
  const across = cursor[0] - state.x;
  const up = stripFloor(world) - size / 2 - cursor[1];
  const gaze = {
    gazeX: unit(across / (gazeRange * size)),
    gazeY: unit(up / (gazeRange * size)),
  };
  if (!state.point) return { ...REST, ...gaze };
  if (Math.abs(across) < aboveBand * size)
    return { ...gaze, amount: 1, turn: 0, left: raiseUp, right: raiseUp };
  const side = Math.sign(across);
  return {
    ...gaze,
    amount: 1,
    turn: side * turn,
    left: side < 0 ? raise : 0,
    right: side > 0 ? raise : 0,
  };
}

/** Moves toward `goal`, nearly all the way in `easeMs`. */
export function easeAim(from: Aim, goal: Aim, frameMs: number): Aim {
  const k = 1 - Math.exp((-3 * frameMs) / COMPANION.point.easeMs);
  const at = (key: keyof Aim) => from[key] + (goal[key] - from[key]) * k;
  return {
    amount: at("amount"),
    turn: at("turn"),
    left: at("left"),
    right: at("right"),
    gazeX: at("gazeX"),
    gazeY: at("gazeY"),
  };
}

/** Lays the cursor's pull over what Blub is already doing. */
export function withAim(look: Look, aim: Aim): Look {
  const [across, up] = COMPANION.point.gaze;
  // The pose's own flippers fade out, so only the pointing one is up.
  const { lift } = poseAt(POSES[look.name], look.t);
  const rest = 1 - aim.amount;
  return {
    ...look,
    heading: look.heading * rest + aim.turn,
    pointLift: [
      aim.left - aim.amount * lift[0],
      aim.right - aim.amount * lift[1],
    ],
    gaze: [aim.gazeX * across, aim.gazeY * up],
  };
}
