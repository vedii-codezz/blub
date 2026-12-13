import {
  AUTO_WAKE_AT,
  CLEAN_TO,
  DECAY_PER_MIN,
  DEFAULT_NAME,
  FEED_HUNGER,
  MIN_SLEEP_MS,
  OFFLINE_CAP_MS,
  PET_COOLDOWN_MS,
  PET_FUN_GAIN,
  PLAY,
  SLEEP_DECAY_FACTOR,
  SLEEP_ENERGY_RESTORE_MULT,
  SNACK,
  START_NEED,
  TICK_MS,
} from "./config";

export interface Needs {
  hunger: number;
  fun: number;
  cleanliness: number;
  energy: number;
}

export interface PetState {
  name: string;
  needs: Needs;
  sleeping: boolean;
  lastUpdated: number;
  createdAt: number;
}

export function createPet(now: number): PetState {
  return {
    name: DEFAULT_NAME,
    needs: {
      hunger: START_NEED,
      fun: START_NEED,
      cleanliness: START_NEED,
      energy: START_NEED,
    },
    sleeping: false,
    lastUpdated: now,
    createdAt: now,
  };
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 100);

/** Adds to some needs, keeping every one within 0–100. */
function change(pet: PetState, delta: Partial<Needs>): PetState {
  const needs = { ...pet.needs };
  for (const key of Object.keys(delta) as (keyof Needs)[])
    needs[key] = clamp(needs[key] + (delta[key] ?? 0));
  return { ...pet, needs };
}

export const setNeed = (pet: PetState, need: keyof Needs, value: number) =>
  change(pet, { [need]: value - pet.needs[need] });

/** One fixed step of TICK_MS. */
function step(pet: PetState, sleptMs: number) {
  const minutes = TICK_MS / 60_000;
  const rate = pet.sleeping ? SLEEP_DECAY_FACTOR : 1;
  const next = change(pet, {
    hunger: -DECAY_PER_MIN.hunger * rate * minutes,
    fun: -DECAY_PER_MIN.fun * rate * minutes,
    cleanliness: -DECAY_PER_MIN.cleanliness * rate * minutes,
    energy:
      DECAY_PER_MIN.energy *
      (pet.sleeping ? SLEEP_ENERGY_RESTORE_MULT : -1) *
      minutes,
  });
  let slept = pet.sleeping ? sleptMs + TICK_MS : 0;
  // The minimum keeps a rested Blub in bed instead of popping straight up.
  if (slept >= MIN_SLEEP_MS && next.needs.energy >= AUTO_WAKE_AT) {
    next.sleeping = false;
    slept = 0;
  }
  return { pet: next, sleptMs: slept };
}

export interface Simulated {
  pet: PetState;
  /** Game time asleep so far. Kept in memory only, never saved. */
  sleptMs: number;
}

/**
 * Runs every whole step since `lastUpdated`, at most OFFLINE_CAP_MS worth.
 * Used both while playing and to catch up after time away.
 */
export function simulate(
  pet: PetState,
  now: number,
  sleptMs: number,
): Simulated {
  // A clock set backwards: restart from `now` rather than freeze until then.
  if (now < pet.lastUpdated)
    return { pet: { ...pet, lastUpdated: now }, sleptMs };
  const from = Math.max(pet.lastUpdated, now - OFFLINE_CAP_MS);
  const steps = Math.floor((now - from) / TICK_MS);
  if (steps === 0) return { pet, sleptMs };
  let next: Simulated = { pet, sleptMs };
  for (let i = 0; i < steps; i++) next = step(next.pet, next.sleptMs);
  return {
    pet: { ...next.pet, lastUpdated: from + steps * TICK_MS },
    sleptMs: next.sleptMs,
  };
}

/** `simulate` for a pet that has not slept yet. */
export const tick = (pet: PetState, now: number) => simulate(pet, now, 0).pet;

/** Feed, play and clean do nothing while Blub sleeps. */
const awake = (act: (pet: PetState) => PetState) => (pet: PetState) =>
  pet.sleeping ? pet : act(pet);

export const feed = awake((pet) => change(pet, { hunger: FEED_HUNGER }));
export const play = awake((pet) => change(pet, PLAY));
export const clean = awake((pet) => setNeed(pet, "cleanliness", CLEAN_TO));
/**
 * Tap-to-pet. Returns `pet` itself when ignored: asleep, or `lastPatAt` too
 * recent. Like the button locks, `lastPatAt` is not saved.
 */
export const pat = (pet: PetState, now: number, lastPatAt: number) =>
  pet.sleeping || now - lastPatAt < PET_COOLDOWN_MS
    ? pet
    : change(pet, { fun: PET_FUN_GAIN });

/** Paid once, when a snack round ends or is quit. */
export const snackReward = (pet: PetState, caught: number) =>
  change(pet, {
    fun: Math.min(caught * SNACK.funPerCatch, SNACK.maxFun),
    energy: -SNACK.energyCost,
  });

export const toggleSleep = (pet: PetState): PetState => ({
  ...pet,
  sleeping: !pet.sleeping,
});
