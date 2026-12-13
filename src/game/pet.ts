import { DEFAULT_NAME, START_NEED } from "./config";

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

/** One fixed step. No decay yet (M1). */
export function tick(pet: PetState, now: number): PetState {
  return { ...pet, lastUpdated: now };
}
