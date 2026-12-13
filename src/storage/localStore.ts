import { parseSave, type Save, type SaveStore } from "./store";

export const SAVE_KEY = "blub.save";

export class LocalStore implements SaveStore {
  // `localStorage` is resolved inside try blocks: merely reading it can throw.
  constructor(
    private readonly storage?: Pick<Storage, "getItem" | "setItem">,
  ) {}

  async load(): Promise<Save | null> {
    try {
      const raw = (this.storage ?? localStorage).getItem(SAVE_KEY);
      return parseSave(raw);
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
