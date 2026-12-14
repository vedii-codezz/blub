/** Turns an expression and a moment into the penguin's position and shape. */
import { PENGUIN, POSES, WANDER } from "../game/config";
import type { ExpressionName } from "./expressions";
import type { createPenguin } from "./penguin";
import { poseAt } from "./pose";

export interface Stance {
  name: ExpressionName;
  /** Time in the pose. 0 holds it still. */
  t: number;
  x: number;
  floor: number;
  z: number;
  heading: number;
  /** Waddle phase while walking, else null. */
  stride: number | null;
  hop: number;
  /** Extra lean, tip forward, flipper lift and height scale, for poses the
   * game lacks. */
  lean?: number;
  pitch?: number;
  /** Extra lift for each flipper alone, [left, right]. */
  pointLift?: readonly [number, number];
  raise?: number;
  squat?: number;
}

export function posePenguin(
  penguin: ReturnType<typeof createPenguin>,
  { name, t, x, floor, z, heading, stride, hop, ...extra }: Stance,
) {
  const { lean = 0, pitch = 0, raise = 0, squat = 1 } = extra;
  const pose = poseAt(POSES[name], t);
  let { y: lift, roll, turn } = pose;
  const sx = pose.scale[0] * (2 - squat);
  const sy = pose.scale[1] * squat;
  let [left, right] = pose.lift;
  if (stride !== null) {
    const wave = Math.sin(stride);
    roll = POSES[name].roll + wave * WANDER.sway;
    lift = Math.abs(wave) * WANDER.bob;
    turn = 0;
    left += Math.max(wave, 0) * WANDER.flipperSwing;
    right += Math.max(-wave, 0) * WANDER.flipperSwing;
  }

  const lying = Math.abs(roll) > 1;
  // Upright, squash pivots on the feet; lying, the side rests on the floor.
  const upright = lying
    ? PENGUIN.radii[0] * sx + PENGUIN.outline
    : PENGUIN.standHeight + lift + hop;
  // Tipped forward, Blub rests on its belly.
  const belly = PENGUIN.radii[2] + PENGUIN.outline;
  const height = upright + (belly - upright) * Math.abs(Math.sin(pitch));
  penguin.group.position.set(x + pose.x, floor + height, z);
  penguin.group.rotation.y = heading;
  penguin.tilt.rotation.z = roll + lean;
  penguin.tilt.rotation.x = pitch;
  const flat = lying || Math.abs(pitch) > 1;
  penguin.body.position.y = flat ? 0 : (sy - 1) * PENGUIN.standHeight;
  penguin.body.scale.set(sx, sy, 1);
  penguin.body.rotation.y = turn;
  const [pointLeft, pointRight] = extra.pointLift ?? [0, 0];
  penguin.flap(left + raise + pointLeft, right + raise + pointRight);
}
