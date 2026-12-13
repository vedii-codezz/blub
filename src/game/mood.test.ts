import { describe, expect, it } from "vitest";
import { getMood } from "./mood";
import { createPet, type Needs } from "./pet";

const mood = (needs: Partial<Needs>, sleeping = false) => {
  const pet = createPet(0);
  return getMood({ ...pet, sleeping, needs: { ...pet.needs, ...needs } });
};

describe("getMood", () => {
  it("takes the first match in priority order", () => {
    expect(mood({ hunger: 0 }, true)).toBe("sleeping");
    expect(mood({ hunger: 30, fun: 10 })).toBe("sad");
    expect(mood({ hunger: 30, cleanliness: 30 })).toBe("hungry");
    expect(mood({ cleanliness: 30, fun: 30 })).toBe("dirty");
    expect(mood({ fun: 30, energy: 30 })).toBe("bored");
    expect(mood({ energy: 30 })).toBe("sleepy");
  });

  it("splits content from happy, and treats thresholds as not below", () => {
    expect(mood({ hunger: 70 })).toBe("happy");
    expect(mood({ hunger: 69 })).toBe("content");
    expect(mood({ hunger: 40 })).toBe("content");
    expect(mood({ hunger: 20 })).toBe("hungry");
  });
});
