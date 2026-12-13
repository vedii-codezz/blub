/**
 * Blub only walks in straight horizontal or vertical legs. A route is the list
 * of corners still to reach; neighbouring points share x or y. Pure.
 */
import { COMPANION } from "../game/config";
import { between } from "./behaviour";

export type Point = readonly [number, number];
export type Dir = "left" | "right" | "up" | "down";

export interface Box {
  width: number;
  height: number;
  /** Blub's height in pixels. */
  size: number;
}

export const limit = (value: number, low: number, high: number) =>
  low > high ? (low + high) / 2 : Math.max(low, Math.min(value, high));

/** Keeps the whole of Blub inside; `side` is how near x may come to an edge. */
export function clampPoint(
  [x, y]: Point,
  { width, height, size }: Box,
  side = size / 2,
): Point {
  return [limit(x, side, width - side), limit(y, size, height)];
}

export const dirTo = ([x, y]: Point, [tx, ty]: Point): Dir =>
  x !== tx ? (tx > x ? "right" : "left") : ty < y ? "up" : "down";

/** One leg if the points share a row or column, else an L. */
export function legs(
  from: Point,
  to: Point,
  horizontalFirst: boolean,
): Point[] {
  const corner: Point = horizontalFirst ? [to[0], from[1]] : [from[0], to[1]];
  return [corner, to].filter((p, i, all) => {
    const before = i ? all[i - 1] : from;
    return p[0] !== before[0] || p[1] !== before[1];
  });
}

/** Another row: usually toward the bottom, never far. */
function otherRow(y: number, box: Box, rand: () => number) {
  const { height, size } = box;
  const rise = between(COMPANION.trips.rise, rand) * height;
  if (rand() < COMPANION.trips.toBottom && y < height)
    return Math.min(y + rise, height);
  const way = rand() < 0.5 ? -1 : 1;
  const to = y + way * rise;
  // Turns back at the top and bottom.
  return limit(to < size || to > height ? y - way * rise : to, size, height);
}

/** The next walk. Most stay on the current row. */
export function planTrip(
  from: Point,
  box: Box,
  rand: () => number,
  rowOnly = false,
): Point[] {
  const { width, size } = box;
  const x = size / 2 + rand() * Math.max(width - size, 0);
  const start = clampPoint(from, box);
  if (rowOnly || rand() < COMPANION.trips.horizontal)
    return legs(from, [x, rowOnly ? from[1] : start[1]], true);
  const y = otherRow(start[1], box, rand);
  const column = rand() < COMPANION.trips.verticalOnly;
  return legs(from, [column ? from[0] : x, y], rand() < 0.5);
}

/** The next leg after the cursor: across first, then up or down. */
export function chaseLeg(from: Point, to: Point, slack: number): Point | null {
  if (Math.abs(to[0] - from[0]) > slack) return [to[0], from[1]];
  if (Math.abs(to[1] - from[1]) > slack) return [from[0], to[1]];
  return null;
}
