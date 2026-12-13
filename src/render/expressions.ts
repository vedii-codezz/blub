/** Pixel art and the mood-to-expression table. Pure data: no DOM, no Three.js. */
import type { Mood } from "../game/mood";

export type Action = "eating" | "playing" | "cleaning" | "petted";
export type ExpressionName = Mood | Action;
export type Art = readonly string[];
type Stamp = readonly [x: number, y: number, art: Art];

export interface Fx {
  art: Art;
  /** Render pixels from the canvas centre, y up. */
  at: readonly (readonly [number, number])[];
  /** Pixels travelled per cycle. */
  drift: readonly [number, number];
  ms: number;
}

export interface Expression {
  eyes: readonly [left: Art, right: Art];
  beak: Art;
  cheeks?: Art;
  extras?: readonly Stamp[];
  fx?: Fx;
}

export const FACE_SIZE = 24;

const both = (art: Art) => [art, art] as const;
const sparkly = both(["KWKK", "KKKK", "KKKK", "KKWK"]);
const open = both(["KKKK", "KKKK", "KKKK", "KKKK"]);
const dot = both(["....", ".KK.", ".KK.", "...."]);
const half = both(["....", "KKKK", "..KK", "..KK"]);
const heavy = both(["....", "....", "KKKK", ".KK."]);
const closed = both(["....", "K..K", ".KK.", "...."]);
const joyful = both(["....", ".KK.", "K..K", "...."]);
const teary = [
  ["...K", ".KK.", "KKKK", ".KK."],
  ["K...", ".KK.", "KKKK", ".KK."],
] as const;

const beak = ["YYYY", "yyyy"];
const smile = ["YYYY", "yyyy", "K..K", ".KK."];
const gape = ["YYYY", "KKKK", "KKKK", "yyyy"];
const cheek = ["PPP", "PPP"];
const bigBlush = ["PPPP", "PPPP", "PPPP"];
const tear = [".T", "TT", "TT"];
const rumble = ["g...g...g", ".g.g.g.g.", "..g...g.."];
const smudge = [".DD.", "DDDD", ".DD."];

export const EXPRESSIONS: Record<ExpressionName, Expression> = {
  happy: { eyes: sparkly, beak: smile },
  content: { eyes: dot, beak: smile },
  hungry: {
    eyes: open,
    beak: gape,
    extras: [[8, 15, rumble]],
  },
  dirty: {
    eyes: dot,
    beak,
    extras: [
      [2, 8, smudge],
      [16, 12, smudge],
      [7, 17, smudge],
    ],
  },
  bored: { eyes: half, beak },
  sleepy: { eyes: heavy, beak },
  sad: { eyes: teary, beak, cheeks: bigBlush, extras: [[5, 4, tear]] },
  sleeping: {
    eyes: closed,
    beak,
    fx: {
      art: ["ZZZZ", "..Z.", ".Z..", "ZZZZ"],
      at: [
        [-12, 6],
        [-5, 12],
      ],
      drift: [3, 7],
      ms: 3000,
    },
  },
  petted: { eyes: joyful, beak: smile, cheeks: bigBlush },
  eating: {
    eyes: joyful,
    beak: gape,
    fx: {
      art: ["CC", "CC"],
      at: [
        [-6, 0],
        [5, -1],
        [2, -5],
      ],
      drift: [0, -7],
      ms: 900,
    },
  },
  playing: {
    eyes: sparkly,
    beak: smile,
    fx: {
      art: [".Y.", "YYY", ".Y."],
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
    eyes: joyful,
    beak: smile,
    fx: {
      art: [".bb.", "bWWb", "bWWb", ".bb."],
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

/** Stacks cheeks, beak, eyes and extras onto a FACE_SIZE square. */
export function composeFace({
  eyes,
  beak,
  cheeks = cheek,
  extras = [],
}: Expression): string[] {
  const grid = Array.from({ length: FACE_SIZE }, () =>
    Array<string>(FACE_SIZE).fill("."),
  );
  const stamps: Stamp[] = [
    [3, 5, cheeks],
    [21 - cheeks[0].length, 5, cheeks],
    [10, 4, beak],
    [5, 0, eyes[0]],
    [15, 0, eyes[1]],
    ...extras,
  ];
  for (const [x, y, art] of stamps)
    art.forEach((line, row) => {
      [...line].forEach((char, col) => {
        if (char !== ".") grid[y + row][x + col] = char;
      });
    });
  return grid.map((line) => line.join(""));
}
