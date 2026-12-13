import { describe, expect, it } from "vitest";
import { parsePlace } from "./place";

describe("saved place", () => {
  it("accepts shares of the area and nothing else", () => {
    expect(parsePlace({ x: 0.5, y: 1 })).toEqual({ x: 0.5, y: 1 });
    for (const bad of [null, {}, { x: 2, y: 0 }, { x: "0", y: 0 }])
      expect(parsePlace(bad)).toBeNull();
  });
});
