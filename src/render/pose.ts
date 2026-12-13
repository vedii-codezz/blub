import type { Pose } from "../game/config";

/** Body transform at time `t`. `t = 0` is the still, reduced-motion pose. */
export function poseAt(pose: Pose, t: number) {
  const angle = (t / pose.periodMs) * Math.PI * 2;
  const wave = Math.sin(angle);
  const squash = Math.sin(angle * 2) * pose.squash;
  const flap = Math.max(Math.sin(angle * pose.flapRate), 0);
  return {
    x: wave > 0 ? Math.sin(angle * pose.shakeRate) * pose.shake : 0,
    y: Math.abs(wave) * pose.bob,
    roll: pose.roll + wave * pose.sway,
    turn: pose.turn,
    scale: [pose.scale[0] * (1 + squash), pose.scale[1] * (1 - squash)],
    lift: [
      pose.flippers[0] + flap * pose.wave[0],
      pose.flippers[1] + flap * pose.wave[1],
    ],
  };
}
