import { describe, expect, it } from "vitest";
import { createPet } from "../game/pet";
import { LocalStore, SAVE_KEY } from "./localStore";
import { SAVE_VERSION, type Save } from "./store";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const save: Save = {
  version: SAVE_VERSION,
  pet: createPet(1000),
  settings: { reducedMotion: false, gist: null },
};

describe("LocalStore", () => {
  it("round-trips a save", async () => {
    const store = new LocalStore(memoryStorage());
    await store.save(save);
    expect(await store.load()).toEqual(save);
  });

  it("keeps a save without the optional reducedMotion", async () => {
    const store = new LocalStore(memoryStorage());
    await store.save({ ...save, settings: { gist: null } });
    expect(await store.load()).not.toBeNull();
  });

  it("returns null for corrupt, outdated or out-of-range data", async () => {
    const storage = memoryStorage();
    const badNeeds = { ...save.pet.needs, fun: 101 };
    for (const raw of [
      "{oops",
      JSON.stringify({ ...save, version: 2 }),
      JSON.stringify({ ...save, pet: { ...save.pet, needs: badNeeds } }),
    ]) {
      storage.setItem(SAVE_KEY, raw);
      expect(await new LocalStore(storage).load()).toBeNull();
    }
  });

  it("does not throw when storage does", async () => {
    const fail = () => {
      throw new Error("blocked");
    };
    const store = new LocalStore({ getItem: fail, setItem: fail });
    await expect(store.save(save)).resolves.toBeUndefined();
    await expect(store.load()).resolves.toBeNull();
  });
});
