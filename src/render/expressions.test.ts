import { describe, expect, it } from "vitest";
import { LOW_BELOW, POSES, SAD_BELOW } from "../game/config";
import { getMood } from "../game/mood";
import { createPet, type Needs } from "../game/pet";
import { EXPRESSIONS } from "./expressions";
import { poseAt } from "./pose";

const expression = (needs: Partial<Needs>, sleeping = false) => {
  const pet = createPet(0);
  const mood = getMood({ ...pet, sleeping, needs: { ...pet.needs, ...needs } });
  return { ...EXPRESSIONS[mood], pose: POSES[mood] };
};
describe("mood to expression", () => {
  it("shows each mood as DESIGN.md describes it", () => {
    expect(expression({}).eyes).toBe("sparkly");
    expect(expression({}).pose.wave[1]).toBeGreaterThan(0);
    expect(expression({ hunger: 60 }).eyes).toBe("dot");
    expect(expression({ energy: LOW_BELOW - 1 }).pose.periodMs).toBeGreaterThan(
      expression({}).pose.periodMs,
    );
    expect(expression({ cleanliness: LOW_BELOW - 1 }).extras).toContain(
      "smudge",
    );
    expect(
      expression({ cleanliness: LOW_BELOW - 1 }).pose.flippers[0],
    ).toBeLessThan(0);
    expect(expression({ hunger: LOW_BELOW - 1 }).extras).toContain("rumble");
    expect(expression({ fun: LOW_BELOW - 1 }).pose.turn).not.toBe(0);
    expect(expression({ fun: SAD_BELOW - 1 }).extras).toContain("tear");
    expect(expression({ fun: SAD_BELOW - 1 }).pose.scale[1]).toBeLessThan(1);
    const asleep = expression({}, true);
    expect(asleep.pose.roll).toBeCloseTo(Math.PI / 2);
    expect(asleep.fx?.kind).toBe("zed");
  });

  it("gives every mood a distinct face", () => {
    const moods = Object.values(EXPRESSIONS).slice(0, 8);
    expect(new Set(moods.map((face) => JSON.stringify(face))).size).toBe(8);
  });

  it("holds the base pose when motion is off", () => {
    for (const pose of Object.values(POSES)) {
      const still = poseAt(pose, 0);
      expect(still).toMatchObject({ x: 0, y: 0, roll: pose.roll });
      expect(still.scale).toEqual(pose.scale);
      expect(still.lift).toEqual(pose.flippers);
    }
  });
});
