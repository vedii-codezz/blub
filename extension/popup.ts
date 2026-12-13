import type { Silliness } from "../src/companion/behaviour";
import { loadPrefs, PREFS_KEY, setSite, type Prefs, type Size } from "./prefs";

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector(selector) as T;
const everywhere = find<HTMLInputElement>("#everywhere");
const here = find<HTMLInputElement>("#here");
const radios = (name: string) => [
  ...document.querySelectorAll<HTMLInputElement>(`[name=${name}]`),
];
const sizes = radios("size");
const levels = radios("silliness");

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
    for (const input of levels) input.checked = input.value === prefs.silliness;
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

  for (const input of levels)
    input.addEventListener("change", () =>
      change({ ...prefs, silliness: input.value as Silliness }),
    );
  show();
}

void start();
