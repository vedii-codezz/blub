import type { Pose } from "../game/config";

export const createPose = () => ({
  x: 0,
  y: 0,
  roll: 0,
  turn: 0,
  scale: [1, 1] as [number, number],
  lift: [0, 0] as [number, number],
});

/**
 * Body transform at time `t`. `t = 0` is the still, reduced-motion pose. Writes
 * into `out`, so a frame needn't allocate.
 */
export function poseAt(pose: Pose, t: number, out = createPose()) {
  const angle = (t / pose.periodMs) * Math.PI * 2;
  const wave = Math.sin(angle);
  const squash = Math.sin(angle * 2) * pose.squash;
  const flap = Math.max(Math.sin(angle * pose.flapRate), 0);
  out.x = wave > 0 ? Math.sin(angle * pose.shakeRate) * pose.shake : 0;
  out.y = Math.abs(wave) * pose.bob;
  out.roll = pose.roll + wave * pose.sway;
  out.turn = pose.turn;
  // Wider as it gets shorter, so the volume holds.
  out.scale[0] = pose.scale[0] / Math.sqrt(1 - squash);
  out.scale[1] = pose.scale[1] * (1 - squash);
  out.lift[0] = pose.flippers[0] + flap * pose.wave[0];
  out.lift[1] = pose.flippers[1] + flap * pose.wave[1];
  return out;
}
