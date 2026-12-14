/** Mounts Blub on every page. */
import { mountBlub, type Companion } from "../src/companion/mount";
import { parsePlace, PLACE_KEY, type PlaceStore } from "../src/companion/place";
import { loadPrefs, parsePrefs, PREFS_KEY, sizeOn, type Prefs } from "./prefs";

// One Blub to the eye: each tab picks up where the last one left it.
// After the extension reloads, these calls throw, and Blub carries on.
const store: PlaceStore = {
  async load() {
    try {
      return parsePlace((await chrome.storage.local.get(PLACE_KEY))[PLACE_KEY]);
    } catch {
      return null;
    }
  },
  async save(place) {
    try {
      await chrome.storage.local.set({ [PLACE_KEY]: place });
    } catch {
      // Not remembered, that is all.
    }
  },
};

let blub: Companion | null = null;
let size = 0;

function apply(prefs: Prefs) {
  const wanted = sizeOn(prefs, location.hostname);
  if (wanted !== size) {
    size = wanted;
    blub?.destroy();
    blub = wanted
      ? mountBlub({
          size: wanted,
          store,
          chatty: prefs.chatty,
          follow: prefs.followCursor,
          props: prefs.props,
        })
      : null;
  }
  blub?.setSilliness(prefs.silliness);
  blub?.setChatty(prefs.chatty);
  blub?.setFollow(prefs.followCursor);
  blub?.setProps(prefs.props);
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[PREFS_KEY])
    apply(parsePrefs(changes[PREFS_KEY].newValue));
});
void loadPrefs().then(apply);
