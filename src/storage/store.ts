import { NAME_MAX_LENGTH } from "../game/config";
import type { PetState } from "../game/pet";

export const SAVE_VERSION = 1;

export interface Settings {
  reducedMotion?: boolean;
  gist: null; // TODO (M8)
}

export interface Save {
  version: typeof SAVE_VERSION;
  pet: PetState;
  settings: Settings;
}

export interface SaveStore {
  load(): Promise<Save | null>;
  save(data: Save): Promise<void>;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isNeed = (v: unknown) => typeof v === "number" && v >= 0 && v <= 100;

function isSave(v: unknown): v is Save {
  if (!isObject(v) || v.version !== SAVE_VERSION) return false;
  const { pet, settings } = v;
  if (!isObject(pet) || !isObject(settings)) return false;
  const { needs } = pet;
  return (
    typeof pet.name === "string" &&
    pet.name.length <= NAME_MAX_LENGTH &&
    typeof pet.sleeping === "boolean" &&
    Number.isInteger(pet.lastUpdated) &&
    Number.isInteger(pet.createdAt) &&
    isObject(needs) &&
    [needs.hunger, needs.fun, needs.cleanliness, needs.energy].every(isNeed) &&
    ["boolean", "undefined"].includes(typeof settings.reducedMotion)
  );
}

/** The save held in a stored string, or null if absent or invalid. */
export function parseSave(raw: string | null): Save | null {
  try {
    const data: unknown = raw === null ? null : JSON.parse(raw);
    return isSave(data) ? data : null;
  } catch {
    return null;
  }
}
