import { describe, expect, it } from "vitest";
import { TOYS } from "../game/config";
import { bat, createBall, stepBall } from "./ball";
import { walkRadius } from "./wander";

const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("the ball", () => {
  it("stays on the island and clear of the action bar", () => {
    const rand = seeded(9);
    let blub = { x: 0, z: 1 };
    let ball = createBall(blub);
    for (let i = 0; i < 3000; i++) {
      // Blub right behind it every time it lands.
      if (ball.t >= TOYS.ball.flightMs) blub = { x: ball.x, z: ball.z };
      ball = stepBall(ball, blub, 50, rand);
      expect(Math.hypot(ball.x, ball.z)).toBeLessThanOrEqual(walkRadius + 1e-6);
      expect(ball.z).toBeLessThanOrEqual(TOYS.ball.maxZ + 1e-6);
      expect(ball.y).toBeGreaterThanOrEqual(0);
    }
  });

  it("is batted only when Blub reaches it", () => {
    const ball = createBall({ x: 0, z: 0 });
    const far = stepBall(ball, { x: -3, z: 0 }, 50, seeded());
    expect(far).toBe(ball);
    const near = stepBall(ball, { x: ball.x, z: ball.z }, 50, seeded());
    expect(near.t).toBe(0);
  });

  it("can bounce up onto the head", () => {
    const up = bat(createBall({ x: 0, z: 0 }), { x: 0, z: 0 }, () => 0);
    expect(up.to).toEqual({ x: 0, z: 0, y: TOYS.ball.head });
  });
});
