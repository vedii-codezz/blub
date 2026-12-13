import { describe, expect, it } from "vitest";
import { LOW_BELOW, SNACK } from "./config";
import { createPet } from "./pet";
import {
  canPlaySnacks,
  isOver,
  startRound,
  stepRound,
  type Round,
  type SnackInput,
} from "./snack";

const idle: SnackInput = { dir: 0, target: null };
const middle = () => 0.5;
const run = (round: Round, steps: number, input = idle) => {
  for (let i = 0; i < steps; i++) round = stepRound(round, input, middle);
  return round;
};
const withSnack = (x: number, y: number): Round => ({
  ...startRound(),
  spawnIn: SNACK.spawnMs,
  snacks: [{ x, y, kind: 0 }],
});

describe("snack round", () => {
  it("spawns at once, then on the interval, where rand says", () => {
    const right = () => 0.999;
    let round = startRound();
    const spawnedAt: number[] = [];
    for (let i = 0; i <= SNACK.spawnMs / SNACK.stepMs; i++) {
      round = stepRound(round, idle, right);
      const fresh = round.snacks.filter((s) => s.y === SNACK.spawnY);
      if (fresh.length) spawnedAt.push(i * SNACK.stepMs);
      for (const snack of fresh)
        expect(snack).toMatchObject({ x: SNACK.spawnRange, kind: 1 });
    }
    expect(spawnedAt).toEqual([0, SNACK.spawnMs]);
    expect(stepRound(startRound(), idle, () => 0).snacks).toHaveLength(2);
  });

  it("drops snacks faster as the round goes on", () => {
    const fallen = (msLeft: number) => {
      const round = { ...withSnack(SNACK.spawnRange, SNACK.spawnY), msLeft };
      return SNACK.spawnY - run(round, 1).snacks[0].y;
    };
    const perStep = SNACK.stepMs / 1000;
    expect(fallen(SNACK.durationMs)).toBeCloseTo(
      SNACK.fallSpeedStart * perStep,
    );
    expect(fallen(SNACK.durationMs / 2)).toBeCloseTo(
      ((SNACK.fallSpeedStart + SNACK.fallSpeedEnd) / 2) * perStep,
    );
  });

  it("can reach every snack it spawns", () => {
    expect(SNACK.range + SNACK.catchHalf).toBeGreaterThanOrEqual(
      SNACK.spawnRange,
    );
  });

  it("catches a snack over Blub and lets the others fall away", () => {
    const hit = run(withSnack(SNACK.catchHalf, SNACK.catchTop + 0.1), 1);
    expect(hit.caught).toBe(1);
    expect(hit.snacks).toHaveLength(0);
    const miss = run(withSnack(SNACK.catchHalf + 1, SNACK.catchTop), 1);
    expect(miss.caught).toBe(0);
    expect(miss.snacks).toHaveLength(1);
    const gone = run(withSnack(SNACK.spawnRange, SNACK.floorY + 0.1), 1);
    expect(gone.snacks).toHaveLength(0);
  });

  it("slides by arrow or pointer and stays on the floe", () => {
    expect(run(startRound(), 500, { dir: -1, target: null }).x).toBe(
      -SNACK.range,
    );
    expect(run(startRound(), 500, { dir: 0, target: 99 }).x).toBe(SNACK.range);
    expect(run(startRound(), 500, { dir: 0, target: 5 }).x).toBeCloseTo(5);
  });

  it("ends after the round length", () => {
    const steps = SNACK.durationMs / SNACK.stepMs;
    expect(isOver(run(startRound(), steps - 1))).toBe(false);
    expect(isOver(run(startRound(), steps))).toBe(true);
  });

  it("needs an awake Blub with energy that is not low", () => {
    const pet = createPet(0);
    const tired = { ...pet.needs, energy: LOW_BELOW - 1 };
    expect(canPlaySnacks(pet)).toBe(true);
    expect(canPlaySnacks({ ...pet, sleeping: true })).toBe(false);
    expect(canPlaySnacks({ ...pet, needs: tired })).toBe(false);
  });
});
