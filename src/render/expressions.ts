/** The mood-to-face table. Pure data: no DOM, no Three.js. */
import type { Mood } from "../game/mood";

export type Action = "eating" | "playing" | "cleaning" | "petted";
export type ExpressionName = Mood | Action;

export type Eyes =
  "sparkly" | "dot" | "open" | "half" | "heavy" | "closed" | "joyful" | "teary";
export type Mouth = "smile" | "beak" | "gape";
export type Extra = "rumble" | "tear" | "smudge";

export interface Fx {
  kind: "zed" | "crumb" | "sparkle" | "bubble";
  /** Snack units from the body centre, y up. */
  at: readonly (readonly [number, number])[];
  /** Units travelled per cycle. */
  drift: readonly [number, number];
  ms: number;
}

/** The eyes at a stage of a blink: 0 open, 1 half shut, 2 shut. */
export function lidded(eyes: Eyes, lid: 0 | 1 | 2): Eyes {
  // Already shut.
  if (lid === 0 || eyes === "closed" || eyes === "joyful") return eyes;
  if (lid === 2) return "closed";
  return eyes === "heavy" ? "heavy" : "half";
}

export interface Expression {
  eyes: Eyes;
  mouth: Mouth;
  bigBlush?: boolean;
  extras?: readonly Extra[];
  fx?: Fx;
}

export const EXPRESSIONS: Record<ExpressionName, Expression> = {
  happy: { eyes: "sparkly", mouth: "smile" },
  content: { eyes: "dot", mouth: "smile" },
  hungry: { eyes: "open", mouth: "gape", extras: ["rumble"] },
  dirty: { eyes: "dot", mouth: "beak", extras: ["smudge"] },
  bored: { eyes: "half", mouth: "beak" },
  sleepy: { eyes: "heavy", mouth: "beak" },
  sad: { eyes: "teary", mouth: "beak", bigBlush: true, extras: ["tear"] },
  sleeping: {
    eyes: "closed",
    mouth: "beak",
    fx: {
      kind: "zed",
      at: [
        [-12, 12],
        [-4, 20],
      ],
      drift: [3, 7],
      ms: 3000,
    },
  },
  petted: { eyes: "joyful", mouth: "smile", bigBlush: true },
  eating: {
    eyes: "joyful",
    mouth: "gape",
    fx: {
      kind: "crumb",
      at: [
        [-6, 0],
        [6, -1],
        [2, -5],
      ],
      drift: [0, -7],
      ms: 900,
    },
  },
  playing: {
    eyes: "sparkly",
    mouth: "smile",
    fx: {
      kind: "sparkle",
      at: [
        [-24, 8],
        [21, 13],
        [23, -5],
        [-17, 18],
      ],
      drift: [0, 3],
      ms: 700,
    },
  },
  cleaning: {
    eyes: "joyful",
    mouth: "smile",
    fx: {
      kind: "bubble",
      at: [
        [-23, -8],
        [21, -3],
        [15, 13],
        [-18, 11],
      ],
      drift: [0, 8],
      ms: 1600,
    },
  },
};
