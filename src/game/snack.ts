import { SNACK } from "./config";
import { isLow } from "./mood";
import type { PetState } from "./pet";

/** Positions are render pixels from the middle of the screen, y up. */
export interface Snack {
  x: number;
  y: number;
  kind: 0 | 1;
}

export interface Round {
  msLeft: number;
  spawnIn: number;
  /** Blub's slide from the middle. */
  x: number;
  caught: number;
  snacks: readonly Snack[];
}

export interface SnackInput {
  /** Arrow key held. Wins over `target`. */
  dir: -1 | 0 | 1;
  /** Where a pointer asked Blub to go. */
  target: number | null;
}

export const canPlaySnacks = (pet: PetState) =>
  !pet.sleeping && !isLow(pet.needs.energy);

export const startRound = (): Round => ({
  msLeft: SNACK.durationMs,
  spawnIn: 0,
  x: 0,
  caught: 0,
  snacks: [],
});

export const isOver = (round: Round) => round.msLeft <= 0;

/** One fixed step of SNACK.stepMs. `rand` returns 0 up to 1. */
export function stepRound(
  round: Round,
  input: SnackInput,
  rand: () => number,
  speed = 1,
): Round {
  const seconds = SNACK.stepMs / 1000;
  const elapsed = 1 - round.msLeft / SNACK.durationMs;
  const fallSpeed =
    SNACK.fallSpeedStart +
    (SNACK.fallSpeedEnd - SNACK.fallSpeedStart) * elapsed;
  const reach = SNACK.moveSpeed * seconds;
  const wanted = input.dir
    ? round.x + input.dir * reach
    : (input.target ?? round.x);
  const stepped = Math.min(Math.max(wanted - round.x, -reach), reach);
  const x = Math.min(Math.max(round.x + stepped, -SNACK.range), SNACK.range);

  let { caught } = round;
  const snacks: Snack[] = [];
  for (const snack of round.snacks) {
    const y = snack.y - fallSpeed * speed * seconds;
    if (
      y <= SNACK.catchTop &&
      y >= SNACK.catchBottom &&
      Math.abs(snack.x - x) <= SNACK.catchHalf
    )
      caught++;
    else if (y > SNACK.floorY) snacks.push({ ...snack, y });
  }

  let { spawnIn } = round;
  if (spawnIn <= 0) {
    const spawn = (): Snack => ({
      x: Math.round((rand() * 2 - 1) * SNACK.spawnRange),
      y: SNACK.spawnY,
      kind: rand() < 0.5 ? 0 : 1,
    });
    snacks.push(spawn());
    if (rand() < SNACK.doubleChance) snacks.push(spawn());
    spawnIn += SNACK.spawnMs;
  }
  return {
    msLeft: round.msLeft - SNACK.stepMs,
    spawnIn: spawnIn - SNACK.stepMs,
    x,
    caught,
    snacks,
  };
}
