import { describe, expect, it } from "vitest";
import { LOW_BELOW, POSES, SAD_BELOW } from "../game/config";
import { getMood } from "../game/mood";
import { createPet, type Needs } from "../game/pet";
import { composeFace, EXPRESSIONS, FACE_SIZE } from "./expressions";
import { poseAt } from "./pose";

const expression = (needs: Partial<Needs>, sleeping = false) => {
  const pet = createPet(0);
  const mood = getMood({ ...pet, sleeping, needs: { ...pet.needs, ...needs } });
  return { ...EXPRESSIONS[mood], pose: POSES[mood] };
};
const has = (e: ReturnType<typeof expression>, char: string) =>
  composeFace(e).join("").includes(char);

describe("mood to expression", () => {
  it("shows each mood as DESIGN.md describes it", () => {
    expect(has(expression({}), "W")).toBe(true); // sparkly eyes
    expect(expression({}).pose.wave[1]).toBeGreaterThan(0);
    expect(has(expression({ hunger: 60 }), "W")).toBe(false); // no sparkle
    expect(composeFace(expression({ hunger: 60 }))[0]).not.toContain("K");
    expect(expression({ energy: LOW_BELOW - 1 }).pose.periodMs).toBeGreaterThan(
      expression({}).pose.periodMs,
    );
    expect(has(expression({ cleanliness: LOW_BELOW - 1 }), "D")).toBe(true);
    expect(
      expression({ cleanliness: LOW_BELOW - 1 }).pose.flippers[0],
    ).toBeLessThan(0);
    expect(has(expression({ hunger: LOW_BELOW - 1 }), "g")).toBe(true);
    expect(expression({ fun: LOW_BELOW - 1 }).pose.turn).not.toBe(0);
    expect(has(expression({ fun: SAD_BELOW - 1 }), "T")).toBe(true);
    expect(expression({ fun: SAD_BELOW - 1 }).pose.scale[1]).toBeLessThan(1);
    const asleep = expression({}, true);
    expect(asleep.pose.roll).toBeCloseTo(Math.PI / 2);
    expect(asleep.fx?.art[0]).toBe("ZZZZ");
  });

  it("draws a distinct full-size face for every mood", () => {
    const moods = Object.keys(EXPRESSIONS).slice(0, 8);
    const faces = moods.map((name) =>
      composeFace(EXPRESSIONS[name as keyof typeof EXPRESSIONS]),
    );
    for (const face of faces) {
      expect(face).toHaveLength(FACE_SIZE);
      for (const line of face) expect(line).toHaveLength(FACE_SIZE);
    }
    expect(new Set(faces.map((face) => face.join())).size).toBe(8);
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
