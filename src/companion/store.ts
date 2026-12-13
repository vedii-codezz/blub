/**
 * One Blub shared between tabs. Saves are stored as the game's own strings, and
 * a lease says which tab may write: the others only display what it saves.
 */
import { COMPANION } from "../game/config";
import { parseSave, SAVE_VERSION, type Save } from "../storage/store";

/** A string store: localStorage or chrome.storage. */
export interface Backend {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  /** Calls back for changes. May also report this tab's own writes. */
  watch(changed: (key: string, value: string | null) => void): () => void;
}

export interface Lease {
  owner: string;
  until: number;
}

export const claim = (me: string, now: number): Lease => ({
  owner: me,
  until: now + COMPANION.leaseMs,
});

/** Whether `me` may write without taking over from a live tab. */
export const mayHold = (lease: Lease | null, me: string, now: number) =>
  !lease || lease.owner === me || lease.until <= now;

const parseLease = (raw: string | null): Lease | null => {
  try {
    const v = raw === null ? null : (JSON.parse(raw) as Partial<Lease>);
    return typeof v?.owner === "string" && typeof v.until === "number"
      ? { owner: v.owner, until: v.until }
      : null;
  } catch {
    return null;
  }
};

export const KEYS = {
  save: "blub.companion.save",
  lease: "blub.companion.lease",
};

export interface Keys {
  save: string;
  lease: string;
}

export function createSharedStore(
  backend: Backend,
  keys: Keys,
  me: string,
  now: () => number = Date.now,
) {
  let lease: Lease | null = null;
  let written: string | null = null;
  // Storage errors must never break the page: play on in memory.
  const get = (key: string) => backend.get(key).catch(() => null);
  const set = (key: string, value: string) =>
    backend.set(key, value).catch(() => {});

  return {
    load: async () => parseSave(await get(keys.save)),
    async save(data: Save) {
      if (data.version !== SAVE_VERSION) return;
      written = JSON.stringify(data);
      await set(keys.save, written);
    },
    /** This tab is the one in use: it becomes the writer. */
    async take() {
      lease = claim(me, now());
      await set(keys.lease, JSON.stringify(lease));
    },
    /** Keeps or picks up the lease if no other tab holds it. */
    async hold() {
      lease = parseLease(await get(keys.lease));
      if (!mayHold(lease, me, now())) return false;
      await this.take();
      return true;
    },
    holds: () => lease?.owner === me,
    subscribe(changed: (save: Save) => void) {
      return backend.watch((key, value) => {
        if (key === keys.lease) lease = parseLease(value);
        if (key !== keys.save || value === written) return;
        const save = parseSave(value);
        if (save) changed(save);
      });
    },
  };
}
export type SharedStore = ReturnType<typeof createSharedStore>;

export function localBackend(): Backend {
  return {
    get: async (key) => localStorage.getItem(key),
    set: async (key, value) => localStorage.setItem(key, value),
    watch(changed) {
      const heard = (e: StorageEvent) =>
        e.key !== null && changed(e.key, e.newValue);
      addEventListener("storage", heard);
      return () => removeEventListener("storage", heard);
    },
  };
}

/** For `persist: false`, and nothing else is shared. */
export function memoryBackend(): Backend {
  const data = new Map<string, string>();
  return {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    watch: () => () => {},
  };
}
