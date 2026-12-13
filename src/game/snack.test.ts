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
    const first = stepRound(startRound(), idle, () => 0.999);
    expect(first.snacks).toEqual([
      { x: SNACK.spawnRange, y: SNACK.spawnY, kind: 1 },
    ]);
    expect(run(startRound(), SNACK.spawnMs / SNACK.stepMs).snacks).toHaveLength(
      1,
    );
    expect(
      run(startRound(), SNACK.spawnMs / SNACK.stepMs + 1).snacks,
    ).toHaveLength(2);
    expect(stepRound(startRound(), idle, () => 0).snacks).toHaveLength(2);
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
