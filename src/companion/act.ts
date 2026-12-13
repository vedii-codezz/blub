/** How each activity looks: face, pose and body movement. Pure. */
import { CAMERA, COMPANION, WANDER } from "../game/config";
import type { ExpressionName } from "../render/expressions";
import type { Roam } from "./roam";

export interface Look {
  /** Face and base pose, from the game's own expressions. */
  name: ExpressionName;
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
  /** Progress of a sneeze's snow puff, 0 to 1. */
  puff: number | null;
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
  const { activity, t, vx, vy } = state;
  const part = state.ms > 0 && state.ms < Infinity ? t / state.ms : 0;
  const moving = vx !== 0 || vy !== 0;
  const look: Look = {
    name: "content",
    t,
    // Screen right is +x and down the screen is towards the viewer.
    heading: moving
      ? Math.atan2(vx, vy + Math.abs(vx) * COMPANION.faceBias)
      : 0,
    // World units walked, over the game's stride length.
    stride: moving
      ? ((state.walked * CAMERA.blubHeight) / size / WANDER.stride) *
        Math.PI *
        2
      : null,
    lean: 0,
    pitch: 0,
    raise: 0,
    squat: 1,
    hop: 0,
    dangle: 0,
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
    case "flap":
      return {
        ...look,
        name: "playing",
        hop: Math.abs(swing(t, 700)) * 0.5,
        raise: Math.abs(swing(t, 250)),
      };
    case "slide":
      // Head first, turned a little to the viewer so the face shows.
      return {
        ...look,
        name: "petted",
        heading: vx < 0 ? -0.9 : 0.9,
        stride: null,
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
      if (moving || state.target) return look;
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
        name: "playing",
        heading: swing(t, 1400) * 0.8,
        lean: swing(t, 700) * 0.35,
        hop: Math.abs(swing(t, 700)) * 0.2,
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
        hop: part < 0.6 ? Math.sin((part / 0.6) * Math.PI) * 0.7 : 0,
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
        // Room under the feet for them to hang.
        hop: 0.3,
      };
    default:
      return look;
  }
}
