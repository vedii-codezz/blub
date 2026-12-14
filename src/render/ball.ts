/** Where the ball goes while Blub plays with it. Pure. */
import { TOYS } from "../game/config";
import { nearestFree, type Point } from "./wander";

export interface Ball extends Point {
  /** Height above the snow. */
  y: number;
  from: Point & { y: number };
  to: Point & { y: number };
  /** Time into the current flight. */
  t: number;
}

export const createBall = (blub: Point): Ball => {
  const at = { ...spot(blub, 0.25), y: 0 };
  return { ...at, from: at, to: at, t: TOYS.ball.flightMs };
};

/** A landing spot near Blub, on the island and away from the camera's edge. */
function spot(blub: Point, turn: number): Point {
  const { batDistance, maxZ } = TOYS.ball;
  const angle = turn * Math.PI * 2;
  const free = nearestFree({
    x: blub.x + Math.cos(angle) * batDistance,
    z: blub.z + Math.sin(angle) * batDistance,
  });
  // A scenery rim can push it forward again: then come in toward the middle.
  return free.z > maxZ
    ? nearestFree({ x: 0, z: Math.min(blub.z, maxZ) })
    : free;
}

/** Sends it off: up onto Blub's head, or across the snow. */
export function bat(ball: Ball, blub: Point, rand: () => number): Ball {
  const onHead = ball.y === 0 && rand() < TOYS.ball.headChance;
  const to = onHead
    ? { x: blub.x, z: blub.z, y: TOYS.ball.head }
    : { ...spot(blub, rand()), y: 0 };
  return { ...ball, from: { x: ball.x, z: ball.z, y: ball.y }, to, t: 0 };
}

export function stepBall(
  ball: Ball,
  blub: Point,
  frameMs: number,
  rand: () => number,
): Ball {
  const { flightMs, peak, reach } = TOYS.ball;
  if (ball.t >= flightMs) {
    const close = Math.hypot(ball.x - blub.x, ball.z - blub.z) <= reach;
    return close ? bat(ball, blub, rand) : ball;
  }
  const t = Math.min(ball.t + frameMs, flightMs);
  const k = t / flightMs;
  const mix = (a: number, b: number) => a + (b - a) * k;
  return {
    ...ball,
    t,
    x: mix(ball.from.x, ball.to.x),
    z: mix(ball.from.z, ball.to.z),
    y:
      k === 1
        ? ball.to.y
        : mix(ball.from.y, ball.to.y) + Math.sin(k * Math.PI) * peak,
  };
}
