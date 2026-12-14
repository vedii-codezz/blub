import { describe, expect, it } from "vitest";
import { COMPANION } from "../src/game/config";
import { parsePrefs, setSite, sizeOn } from "./prefs";

describe("extension settings", () => {
  it("falls back to shown, medium, on anything odd", () => {
    for (const bad of [null, "x", { size: "toString", hiddenSites: 3 }])
      expect(parsePrefs(bad)).toEqual({
        hidden: false,
        hiddenSites: [],
        size: "m",
        silliness: "normal",
        chatty: "rarely",
        followCursor: true,
        props: true,
      });
    expect(parsePrefs({ props: false }).props).toBe(false);
    expect(parsePrefs({ followCursor: false }).followCursor).toBe(false);
    expect(parsePrefs({ chatty: "off" }).chatty).toBe("off");
    expect(parsePrefs({ silliness: "high" }).silliness).toBe("high");
  });

  it("hides per site or everywhere", () => {
    const prefs = setSite(parsePrefs({ size: "l" }), "a.test", false);
    expect(sizeOn(prefs, "a.test")).toBe(0);
    expect(sizeOn(prefs, "b.test")).toBe(COMPANION.sizes.l);
    expect(sizeOn(setSite(prefs, "a.test", true), "a.test")).toBe(
      COMPANION.sizes.l,
    );
    expect(sizeOn({ ...prefs, hidden: true }, "b.test")).toBe(0);
  });
});
