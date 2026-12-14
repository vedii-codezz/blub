/** Where, how big and how silly Blub is. */
import type { Silliness } from "../src/companion/behaviour";
import type { Chatty } from "../src/companion/chatter";
import { COMPANION } from "../src/game/config";

export type Size = keyof typeof COMPANION.sizes;

export interface Prefs {
  hidden: boolean;
  hiddenSites: string[];
  size: Size;
  silliness: Silliness;
  chatty: Chatty;
  followCursor: boolean;
  props: boolean;
}

/** In the order of the popup slider. */
export const CHATTY: readonly Chatty[] = ["off", "rarely", "often"];

export const PREFS_KEY = "blub.companion.prefs";

export function parsePrefs(value: unknown): Prefs {
  const v = (value ?? {}) as Partial<Prefs>;
  return {
    hidden: v.hidden === true,
    hiddenSites: Array.isArray(v.hiddenSites)
      ? v.hiddenSites.filter((s) => typeof s === "string")
      : [],
    size: v.size && Object.hasOwn(COMPANION.sizes, v.size) ? v.size : "m",
    silliness:
      v.silliness && Object.hasOwn(COMPANION.silliness, v.silliness)
        ? v.silliness
        : "normal",
    chatty: CHATTY.includes(v.chatty!) ? v.chatty! : "rarely",
    followCursor: v.followCursor !== false,
    props: v.props !== false,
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
