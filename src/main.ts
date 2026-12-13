import {
  ACTION_MS,
  FEED_COOLDOWN_MS,
  PET_REACTION_MS,
  SAVE_INTERVAL_MS,
  WELCOME_AFTER_MS,
  WELCOME_SHOW_MS,
} from "./game/config";
import { getMood } from "./game/mood";
import {
  clean,
  createPet,
  feed,
  pat,
  play,
  setNeed,
  tick,
  toggleSleep,
} from "./game/pet";
import type { Action } from "./render/expressions";
import { createScene } from "./render/scene";
import { LocalStore } from "./storage/localStore";
import { SAVE_VERSION, type Save } from "./storage/store";
import { createBars } from "./ui/bars";
import { createButtons, type ButtonId } from "./ui/buttons";
import { createDebug } from "./ui/debug";
import "./ui/styles.css";

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found as T;
}

const ACTIONS: Record<
  Exclude<ButtonId, "sleep">,
  { apply: typeof feed; pose: Action; lockMs: number }
> = {
  feed: {
    apply: feed,
    pose: "eating",
    lockMs: Math.max(ACTION_MS, FEED_COOLDOWN_MS),
  },
  play: { apply: play, pose: "playing", lockMs: ACTION_MS },
  clean: { apply: clean, pose: "cleaning", lockMs: ACTION_MS },
};

const store = new LocalStore();
const loaded = await store.load();
const save: Save = loaded ?? {
  version: SAVE_VERSION,
  pet: createPet(Date.now()),
  settings: { gist: null },
};

if (loaded) {
  const away = Date.now() - loaded.pet.lastUpdated;
  if (away >= WELCOME_AFTER_MS) {
    const minutes = Math.floor(away / 60_000);
    const hours = Math.floor(minutes / 60);
    const line = element("welcome");
    line.textContent = `Welcome back! You were away ${hours ? `${hours} h ` : ""}${minutes % 60} min.`;
    setTimeout(() => (line.textContent = ""), WELCOME_SHOW_MS);
  }
}

// The OS preference always wins; the setting can only ask for more stillness.
const reducedMotion =
  save.settings.reducedMotion ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Running pose and button locks. Not saved. */
let action: { pose: Action; until: number } | null = null;
const lockedUntil: Partial<Record<ButtonId, number>> = {};

const advance = () => (save.pet = tick(save.pet, Date.now()));
const persist = () => {
  advance();
  void store.save(save);
};

const updateBars = createBars(element("bars"));
const updateButtons = createButtons(element("actions"), (id) => {
  advance();
  if (id === "sleep") {
    save.pet = toggleSleep(save.pet);
    action = null;
  } else {
    const { apply, pose, lockMs } = ACTIONS[id];
    save.pet = apply(save.pet);
    const now = performance.now();
    action = { pose, until: now + ACTION_MS };
    lockedUntil[id] = now + lockMs;
  }
  persist();
});
const stage = element<HTMLCanvasElement>("stage");
let lastPatAt = -Infinity;
const stroke = () => {
  // A running action pose is not interrupted.
  if (action && action.pose !== "petted") return;
  advance();
  const now = performance.now();
  const patted = pat(save.pet, now, lastPatAt);
  if (patted === save.pet) return;
  save.pet = patted;
  lastPatAt = now;
  action = { pose: "petted", until: now + PET_REACTION_MS };
  persist();
};
const strokeByKey = (event: KeyboardEvent) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault(); // Space would scroll the page.
  stroke();
};
stage.addEventListener("click", stroke);
stage.addEventListener("keydown", strokeByKey);

const debug = new URLSearchParams(location.search).has("debug")
  ? createDebug(element("debug"), (need, value) => {
      save.pet = setNeed(save.pet, need, value);
    })
  : null;

const scene = createScene(stage, reducedMotion);
let shownMood = "";

persist();
const saveTimer = setInterval(persist, SAVE_INTERVAL_MS);
document.addEventListener("visibilitychange", persist);

let previous = performance.now();
let frame = requestAnimationFrame(function loop(time) {
  if (debug) {
    // Extra speed: pretend the last update was further back.
    const extra = Math.round(
      Math.max(time - previous, 0) * (debug.speed() - 1),
    );
    save.pet = { ...save.pet, lastUpdated: save.pet.lastUpdated - extra };
  }
  previous = time;
  advance();

  const now = performance.now();
  if (action && now >= action.until) action = null;
  const mood = getMood(save.pet);
  if (mood !== shownMood) {
    shownMood = mood;
    stage.setAttribute("aria-label", `Pet Blub. Blub is ${mood}.`);
  }
  const { sleeping, needs } = save.pet;
  updateBars(needs);
  updateButtons(
    sleeping,
    (id) => (sleeping && id !== "sleep") || now < (lockedUntil[id] ?? 0),
  );
  debug?.update(needs);
  scene.render(time, action?.pose ?? mood);
  frame = requestAnimationFrame(loop);
});

import.meta.hot?.dispose(() => {
  cancelAnimationFrame(frame);
  clearInterval(saveTimer);
  document.removeEventListener("visibilitychange", persist);
  stage.removeEventListener("click", stroke);
  stage.removeEventListener("keydown", strokeByKey);
  debug?.dispose();
  scene.dispose();
});
