/** Where and how big Blub shows. Kept apart from the pet's save. */
import { COMPANION } from "../src/game/config";

export type Size = keyof typeof COMPANION.sizes;

export interface Prefs {
  hidden: boolean;
  hiddenSites: string[];
  size: Size;
}

export const PREFS_KEY = "blub.companion.prefs";

export function parsePrefs(value: unknown): Prefs {
  const v = (value ?? {}) as Partial<Prefs>;
  return {
    hidden: v.hidden === true,
    hiddenSites: Array.isArray(v.hiddenSites)
      ? v.hiddenSites.filter((s) => typeof s === "string")
      : [],
    size: v.size && Object.hasOwn(COMPANION.sizes, v.size) ? v.size : "m",
  };
}

/** Blub's height on a site, or 0 where hidden. */
export const sizeOn = (prefs: Prefs, site: string) =>
  prefs.hidden || prefs.hiddenSites.includes(site)
    ? 0
    : COMPANION.sizes[prefs.size];

export const setSite = (prefs: Prefs, site: string, shown: boolean): Prefs => ({
  ...prefs,
  hiddenSites: [
    ...prefs.hiddenSites.filter((s) => s !== site),
    ...(shown ? [] : [site]),
  ],
});

export async function loadPrefs() {
  try {
    return parsePrefs((await chrome.storage.local.get(PREFS_KEY))[PREFS_KEY]);
  } catch {
    return parsePrefs(null);
  }
}
