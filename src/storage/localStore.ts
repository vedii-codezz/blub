import { NAME_MAX_LENGTH } from "../game/config";
import { SAVE_VERSION, type Save, type SaveStore } from "./store";

export const SAVE_KEY = "blub.save";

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

export class LocalStore implements SaveStore {
  // `localStorage` is resolved inside try blocks: merely reading it can throw.
  constructor(
    private readonly storage?: Pick<Storage, "getItem" | "setItem">,
  ) {}

  async load(): Promise<Save | null> {
    try {
      const raw = (this.storage ?? localStorage).getItem(SAVE_KEY);
      const data: unknown = raw === null ? null : JSON.parse(raw);
      return isSave(data) ? data : null;
    } catch {
      return null;
    }
  }

  async save(data: Save): Promise<void> {
    try {
      (this.storage ?? localStorage).setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or blocked: keep playing in memory.
    }
  }
}
