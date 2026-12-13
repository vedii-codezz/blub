import { describe, expect, it } from "vitest";
import { parsePlace } from "./place";

describe("saved place", () => {
  it("accepts a share of the width and nothing else", () => {
    // Older saves also had a height, which is ignored now.
    expect(parsePlace({ x: 0.5, y: 0.2 })).toEqual({ x: 0.5 });
    for (const bad of [null, {}, { x: 2 }, { x: "0" }])
      expect(parsePlace(bad)).toBeNull();
  });
});
