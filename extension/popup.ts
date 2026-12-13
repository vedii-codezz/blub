import { KEYS } from "../src/companion/store";
import { createPet } from "../src/game/pet";
import { SAVE_VERSION, type Save } from "../src/storage/store";
import { loadPrefs, PREFS_KEY, setSite, type Prefs, type Size } from "./prefs";

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector(selector) as T;
const everywhere = find<HTMLInputElement>("#everywhere");
const here = find<HTMLInputElement>("#here");
const reset = find<HTMLButtonElement>("#reset");
const sizes = [...document.querySelectorAll<HTMLInputElement>("[name=size]")];

async function start() {
  let prefs = await loadPrefs();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Content scripts only run on web pages.
  const url = /^https?:/.test(tab?.url ?? "") ? new URL(tab.url!) : null;

  const show = () => {
    everywhere.checked = !prefs.hidden;
    here.checked = !!url && !prefs.hiddenSites.includes(url.hostname);
    here.disabled = !url || prefs.hidden;
    for (const input of sizes) input.checked = input.value === prefs.size;
  };
  const change = (next: Prefs) => {
    prefs = next;
    show();
    void chrome.storage.local.set({ [PREFS_KEY]: prefs });
  };
  everywhere.addEventListener("change", () =>
    change({ ...prefs, hidden: !everywhere.checked }),
  );
  here.addEventListener("change", () =>
    change(setSite(prefs, url!.hostname, here.checked)),
  );
  for (const input of sizes)
    input.addEventListener("change", () =>
      change({ ...prefs, size: input.value as Size }),
    );

  // Two presses: a reset can't be undone.
  let armed = false;
  reset.addEventListener("click", () => {
    armed = !armed;
    reset.textContent = armed ? "Press again to reset" : "Reset Blub";
    if (armed) return;
    const save: Save = {
      version: SAVE_VERSION,
      pet: createPet(Date.now()),
      settings: { gist: null },
    };
    void chrome.storage.local.set({ [KEYS.save]: JSON.stringify(save) });
    reset.textContent = "Blub is new again";
  });
  show();
}

void start();
