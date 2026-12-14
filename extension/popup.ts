import type { Silliness } from "../src/companion/behaviour";
import {
  CHATTY,
  loadPrefs,
  PREFS_KEY,
  setSite,
  type Prefs,
  type Size,
} from "./prefs";

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector(selector) as T;
const everywhere = find<HTMLInputElement>("#everywhere");
const here = find<HTMLInputElement>("#here");
const follow = find<HTMLInputElement>("#follow");
const toys = find<HTMLInputElement>("#props");
const radios = (name: string) => [
  ...document.querySelectorAll<HTMLInputElement>(`[name=${name}]`),
];
const sizes = radios("size");
const levels = radios("silliness");
const chatty = find<HTMLInputElement>("#chatty");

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
    follow.checked = prefs.followCursor;
    toys.checked = prefs.props;
    for (const input of levels) input.checked = input.value === prefs.silliness;
    chatty.value = String(CHATTY.indexOf(prefs.chatty));
    const name = prefs.chatty[0].toUpperCase() + prefs.chatty.slice(1);
    chatty.ariaValueText = name;
    find("#chatty-name").textContent = name;
  };
  const change = (next: Prefs) => {
    prefs = next;
    show();
    void chrome.storage.local.set({ [PREFS_KEY]: prefs });
  };
  everywhere.addEventListener("change", () =>
    change({ ...prefs, hidden: !everywhere.checked }),
  );
  follow.addEventListener("change", () =>
    change({ ...prefs, followCursor: follow.checked }),
  );
  toys.addEventListener("change", () =>
    change({ ...prefs, props: toys.checked }),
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
  chatty.addEventListener("input", () =>
    change({ ...prefs, chatty: CHATTY[Number(chatty.value)] }),
  );
  show();
}

void start();
