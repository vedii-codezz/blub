/** Turns an expression and a moment into the penguin's position and shape. */
import { PENGUIN } from "../game/config";
import type { createFace } from "./face";
import { createMotion, stepMotion, type MotionInput } from "./motion";
import type { createPenguin } from "./penguin";

export interface Stance extends MotionInput {
  x: number;
  floor: number;
  z: number;
  heading: number;
  /** Extra lean and tip forward, for poses the game lacks. */
  lean?: number;
  pitch?: number;
}

/** One per Blub. The only thing that moves the body, flippers and feet. */
export function createAnimator(
  penguin: ReturnType<typeof createPenguin>,
  face: ReturnType<typeof createFace>,
  rand: () => number = Math.random,
) {
  const motion = createMotion();
  let previous: number | null = null;

  /** `moving` false is reduced motion. */
  return (stance: Stance, now: number, moving: boolean) => {
    const dt = previous === null ? 0 : now - previous;
    previous = now;
    const m = stepMotion(motion, stance, now, dt, rand, moving);
    const { x, floor, z, heading, hop, lean = 0, dangle = 0 } = stance;
    const pitch = (stance.pitch ?? 0) + m.lean;
    const [sx, sy, sz] = m.scale;

    const lying = Math.abs(m.roll) > 1;
    // Upright, squash pivots on the feet; lying, the side rests on the floor.
    const upright = lying
      ? PENGUIN.radii[0] * sx + PENGUIN.outline
      : PENGUIN.standHeight + m.y + hop;
    // Tipped forward, Blub rests on its belly.
    const belly = PENGUIN.radii[2] + PENGUIN.outline;
    const height = upright + (belly - upright) * Math.abs(Math.sin(pitch));
    penguin.group.position.set(x + m.x, floor + height, z);
    penguin.group.rotation.y = heading;
    penguin.tilt.rotation.z = m.roll + lean;
    penguin.tilt.rotation.x = pitch;
    const flat = lying || Math.abs(pitch) > 1;
    penguin.body.position.y = flat ? 0 : (sy - 1) * PENGUIN.standHeight;
    penguin.body.scale.set(sx, sy, sz);
    penguin.body.rotation.y = m.turn;
    penguin.flap(m.lift[0], m.lift[1]);
    penguin.paddle(m.arms);
    penguin.feet(dangle, m.step, m.reach);
    face.lid(m.lid);
  };
}
