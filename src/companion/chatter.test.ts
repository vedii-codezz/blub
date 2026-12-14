import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { placeBubble } from "./bubble";
import {
  chat,
  createChatter,
  pickLine,
  setLevel,
  type Chatter,
  type Chatty,
} from "./chatter";
import { PHRASES, type Group, type Line } from "./phrases";
import { createRoam, type Roam, type World } from "./roam";

const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const world: World = {
  width: 900,
  height: 600,
  size: 96,
  cursor: null,
  motion: true,
  silliness: "normal",
};
const blub = (activity: Roam["activity"], target: number | null = null) => ({
  ...createRoam(450, 0, seeded(), world),
  activity,
  target,
});
const texts = (group: Group) =>
  (PHRASES[group] as readonly Line[]).map((l) =>
    typeof l === "string" ? l : l[0],
  );
const groups = Object.keys(PHRASES) as Group[];

const on = { level: "rarely" as Chatty, motion: true };
/** A chatter whose next line is due at 1000, having watched Blub stand. */
const due = (): Chatter => ({
  ...chat(createChatter(0, seeded(), "rarely"), blub("idle"), 0, seeded(), on),
  nextAt: 1000,
});

describe("lines", () => {
  it("come from the group for the action", () => {
    const rand = seeded(5);
    for (const group of groups)
      for (let i = 0; i < 50; i++)
        expect(texts(group)).toContain(pickLine(group, [], rand).text);
  });

  it("never repeat any of the last three", () => {
    const rand = seeded(8);
    const said: string[] = [];
    for (let i = 0; i < 1000; i++) {
      const group = i % 3 ? "hop" : "slide";
      const { text } = pickLine(group, said.slice(-3), rand);
      expect(said.slice(-3)).not.toContain(text);
      said.push(text);
    }
    const [a, b, c, ...rest] = texts("hop");
    for (let i = 0; i < 20; i++)
      expect(rest).toContain(pickLine("hop", [a, b, c], rand).text);
  });

  it("are short, and there are enough of them", () => {
    for (const group of groups) {
      expect(texts(group).length).toBeGreaterThan(3);
      for (const t of texts(group)) expect(t.length).toBeLessThanOrEqual(40);
    }
  });
});

describe("timing", () => {
  it("waits for the gap, then for Blub to start something", () => {
    const early = chat(due(), blub("walk"), 999, seeded(), on);
    expect(early.said).toBeNull();
    // Still walking: nothing new has started.
    expect(chat(early, blub("walk"), 1000, seeded(), on).said).toBeNull();
    const said = chat(early, blub("hop"), 1000, seeded(), on).said!;
    expect(texts("hop")).toContain(said.text);
  });

  it("shows for a few seconds, then waits a whole gap", () => {
    const spoken = chat(due(), blub("walk"), 1000, seeded(), on);
    const [from, to] = COMPANION.bubble.showMs;
    expect(spoken.until - 1000).toBeGreaterThanOrEqual(from);
    expect(spoken.until - 1000).toBeLessThanOrEqual(to);
    expect(spoken.nextAt - spoken.until).toBeGreaterThanOrEqual(
      COMPANION.bubble.minGapMs,
    );
    const at = (now: number) => chat(spoken, blub("walk"), now, seeded(), on);
    expect(at(spoken.until - 1).said).toBe(spoken.said);
    expect(at(spoken.until).said).toBeNull();
  });

  it("drops a line that a new trick makes untrue", () => {
    const spoken = chat(due(), blub("walk"), 1000, seeded(), on);
    expect(chat(spoken, blub("spin"), 1100, seeded(), on).said).toBeNull();
    expect(chat(spoken, blub("idle"), 1100, seeded(), on).said).toBe(
      spoken.said,
    );
  });

  it("speaks for a peek only at the edge", () => {
    const going = chat(due(), blub("peek", 10), 1000, seeded(), on);
    expect(going.said).toBeNull();
    const there = chat(going, blub("peek"), 2000, seeded(), on);
    expect(texts("peek")).toContain(there.said!.text);
  });

  it("comes sooner when chatty", () => {
    const next = (level: Chatty) => createChatter(0, seeded(3), level).nextAt;
    expect(next("often")).toBeLessThan(next("rarely"));
    expect(next("rarely")).toBeGreaterThanOrEqual(COMPANION.bubble.minGapMs);
    expect(next("rarely")).toBeLessThanOrEqual(COMPANION.bubble.maxGapMs);
  });

  it("answers clicks and landings at once", () => {
    const early = due();
    const clicked = chat(early, blub("jump"), 1, seeded(), {
      ...on,
      event: "click",
    });
    expect(texts("click")).toContain(clicked.said!.text);
    for (const [after, group] of [
      ["idle", "dropped"],
      ["dizzy", "dizzy"],
    ] as const) {
      const falling = chat(early, blub("fall"), 1, seeded(), on);
      const landed = chat(falling, blub(after), 2, seeded(), on);
      expect(texts(group)).toContain(landed.said!.text);
    }
  });

  it("has a line for a double click", () => {
    const tricked = chat(due(), blub("spin"), 1, seeded(), {
      ...on,
      event: "trick",
    });
    expect(texts("trick")).toContain(tricked.said!.text);
    // It outlasts the trick it was said for.
    expect(chat(tricked, blub("spin"), 2, seeded(), on).said).toBe(
      tricked.said,
    );
  });

  it("says nothing while held", () => {
    const spoken = chat(due(), blub("walk"), 1000, seeded(), on);
    expect(chat(spoken, blub("held"), 1100, seeded(), on).said).toBeNull();
  });

  it("says nothing at all when off", () => {
    let c = setLevel(due(), 0, seeded(), "off");
    const off = { level: "off" as Chatty, motion: true };
    for (const activity of ["walk", "hop", "fall", "idle"] as const)
      c = chat(c, blub(activity), 1e6, seeded(), off);
    expect(c.said).toBeNull();
    expect(
      chat(c, blub("jump"), 1e6, seeded(), { ...off, event: "click" }).said,
    ).toBeNull();
  });

  it("only answers clicks under reduced motion", () => {
    const still = { level: "often" as Chatty, motion: false };
    const c = chat(due(), blub("nap"), 1e6, seeded(), still);
    expect(c.said).toBeNull();
    const clicked = chat(c, blub("jump"), 1e6, seeded(), {
      ...still,
      event: "click",
    });
    expect(clicked.said).not.toBeNull();
  });
});

describe("placement", () => {
  const at = (x: number, viewW = 900, head = 400) => ({
    ...placeBubble({
      x,
      head,
      feet: head + 115,
      w: 200,
      h: 50,
      viewW,
      viewH: 600,
    }),
    x,
  });

  it("stays inside, with the tail toward Blub", () => {
    for (const p of [at(0), at(48), at(450), at(852), at(900), at(160, 320)]) {
      expect(p.left).toBeGreaterThanOrEqual(COMPANION.bubble.inset);
      expect(p.left + 200).toBeLessThanOrEqual(
        (p.x === 160 ? 320 : 900) - COMPANION.bubble.inset,
      );
      expect(p.tail).toBeGreaterThanOrEqual(COMPANION.bubble.tailEdge);
      expect(p.tail).toBeLessThanOrEqual(200 - COMPANION.bubble.tailEdge);
      expect(p.below).toBe(false);
    }
    expect(at(450).left + at(450).tail).toBeCloseTo(450);
    // Mirrored near the right edge.
    expect(at(800).tail).toBeGreaterThan(at(450).tail);
  });

  it("goes below Blub when there is no room above", () => {
    const low = at(450, 900, 20);
    expect(low.below).toBe(true);
    expect(low.top).toBeGreaterThan(20);
  });
});
