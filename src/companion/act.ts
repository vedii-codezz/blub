/** How each activity looks: face, pose and body movement. Pure. */
import { CAMERA, COMPANION, POSES } from "../game/config";
import type { ExpressionName } from "../render/expressions";
import type { Dir, Roam } from "./roam";

export interface Look {
  /** Face and base pose, from the game's own expressions. */
  name: ExpressionName;
  /** A different face over that pose. */
  face?: ExpressionName;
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
  /** Progress of a sneeze's snow puff, 0 to 1. */
  puff: number | null;
}

// Screen right is +x. Blub is seen side on or from the front, never behind.
const HEADINGS: Record<Dir, number> = {
  right: COMPANION.profile,
  left: -COMPANION.profile,
  front: 0,
};

/** The highest hop that stays inside the strip, in world units. */
const HOP = (COMPANION.roam.bottomStrip - 1) * CAMERA.blubHeight;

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
export function lookOf(
  state: Roam,
  size: number,
  motion: boolean,
  time: number,
): Look {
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

  if (!motion) {
    // Face changes and, during an idle moment, a slow breath. Nothing else.
    const face = {
      look: "bored",
      nap: "sleepy",
      jump: "petted",
    } as const;
    const name = activity in face ? face[activity as keyof typeof face] : null;
    return {
      ...look,
      name: name ?? look.name,
      t: 0,
      heading: 0,
      stride: null,
      squat: name ? 1 + swing(time, COMPANION.breathMs) * COMPANION.breath : 1,
    };
  }

  switch (activity) {
    case "wobble":
      return { ...look, name: "happy", lean: swing(t, 500) * 0.3 };
    case "spin":
      return { ...look, heading: part * Math.PI * 6, raise: 0.7 };
    case "hop":
      return {
        ...look,
        // The face only: the "playing" pose would bounce on top of the hop.
        face: "playing",
        hop: Math.sin(Math.min(part, 1) * Math.PI) * (HOP - POSES.content.bob),
        raise: Math.abs(swing(t, 250)),
      };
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
    case "jump":
      return {
        ...look,
        name: part < 0.45 ? "hungry" : "petted",
        hop: part < 0.6 ? Math.sin((part / 0.6) * Math.PI) * HOP : 0,
        raise: part < 0.45 ? 1 : 0.3,
      };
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
