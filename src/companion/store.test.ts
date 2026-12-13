import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { createPet } from "../game/pet";
import { SAVE_VERSION, type Save } from "../storage/store";
import {
  createSharedStore,
  mayHold,
  memoryBackend,
  type Backend,
} from "./store";

const keys = { save: "s", lease: "l" };
const save: Save = {
  version: SAVE_VERSION,
  pet: createPet(0),
  settings: { gist: null },
};

/** Two tabs on one storage that reports every write to every watcher. */
function shared() {
  const memory = memoryBackend();
  const watchers: ((key: string, value: string) => void)[] = [];
  const backend: Backend = {
    ...memory,
    async set(key, value) {
      await memory.set(key, value);
      for (const heard of watchers) heard(key, value);
    },
    watch(changed) {
      watchers.push(changed);
      return () => {};
    },
  };
  let time = 0;
  const tab = (id: string) => createSharedStore(backend, keys, id, () => time);
  return { a: tab("a"), b: tab("b"), wait: (ms: number) => (time += ms) };
}

describe("shared store", () => {
  it("lets only one tab write until its lease runs out", async () => {
    const { a, b, wait } = shared();
    expect(await a.hold()).toBe(true);
    expect(await b.hold()).toBe(false);
    wait(COMPANION.leaseMs);
    expect(await b.hold()).toBe(true);
    expect(mayHold({ owner: "b", until: 9e9 }, "a", 0)).toBe(false);
  });

  it("hands over to the tab being used", async () => {
    const { a, b } = shared();
    a.subscribe(() => {});
    b.subscribe(() => {});
    await a.take();
    await b.take();
    expect(a.holds()).toBe(false);
    expect(b.holds()).toBe(true);
  });

  it("tells the other tab about a save, but not the writer", async () => {
    const { a, b } = shared();
    const heard: string[] = [];
    a.subscribe(() => heard.push("a"));
    b.subscribe(() => heard.push("b"));
    await a.save(save);
    expect(heard).toEqual(["b"]);
    expect((await b.load())?.pet).toEqual(save.pet);
  });

  it("survives broken storage and rejects invalid saves", async () => {
    const broken: Backend = {
      get: () => Promise.reject(new Error("blocked")),
      set: () => Promise.reject(new Error("full")),
      watch: () => () => {},
    };
    const store = createSharedStore(broken, keys, "a");
    await expect(store.save(save)).resolves.toBeUndefined();
    expect(await store.load()).toBeNull();
    const memory = memoryBackend();
    await memory.set("s", '{"version":1}');
    expect(await createSharedStore(memory, keys, "a").load()).toBeNull();
  });
});
