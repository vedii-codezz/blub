/** Mounts the one shared Blub on every page. */
import { mountBlub, type Companion } from "../src/companion/mount";
import { createSharedStore, KEYS, type Backend } from "../src/companion/store";
import { loadPrefs, parsePrefs, PREFS_KEY, sizeOn, type Prefs } from "./prefs";

// After the extension reloads, these calls throw: Blub then plays on in memory.
const backend: Backend = {
  async get(key) {
    const value = (await chrome.storage.local.get(key))[key];
    return typeof value === "string" ? value : null;
  },
  set: async (key, value) => chrome.storage.local.set({ [key]: value }),
  watch(changed) {
    const heard = (changes: chrome.storage.Changes, area: string) => {
      if (area !== "local") return;
      for (const [key, { newValue }] of Object.entries(changes))
        changed(key, typeof newValue === "string" ? newValue : null);
    };
    chrome.storage.onChanged.addListener(heard);
    return () => chrome.storage.onChanged.removeListener(heard);
  },
};

// One per tab, kept across resizes so the tab keeps its claim.
const store = createSharedStore(
  backend,
  KEYS,
  Math.random().toString(36).slice(2),
);
let blub: Companion | null = null;
let size = 0;

function apply(prefs: Prefs) {
  const wanted = sizeOn(prefs, location.hostname);
  if (wanted === size) return;
  size = wanted;
  blub?.destroy();
  blub = wanted ? mountBlub({ size: wanted, store }) : null;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[PREFS_KEY])
    apply(parsePrefs(changes[PREFS_KEY].newValue));
});
void loadPrefs().then(apply);
