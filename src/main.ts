import {
  ACTION_MS,
  FEED_COOLDOWN_MS,
  PET_REACTION_MS,
  SAVE_INTERVAL_MS,
  SNACK,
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
  simulate,
  snackReward,
  toggleSleep,
} from "./game/pet";
import { canPlaySnacks } from "./game/snack";
import type { Action } from "./render/expressions";
import { createScene } from "./render/scene";
import { LocalStore } from "./storage/localStore";
import { SAVE_VERSION, type Save } from "./storage/store";
import { createBars } from "./ui/bars";
import { createButtons, type ButtonId } from "./ui/buttons";
import { createDebug } from "./ui/debug";
import { createSnackGame } from "./ui/snackGame";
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

// Not saved: after a reload, the sleep minimum starts again.
let sleptMs = 0;
const advance = () => {
  ({ pet: save.pet, sleptMs } = simulate(save.pet, Date.now(), sleptMs));
};
const persist = () => {
  advance();
  void store.save(save);
};

const updateBars = createBars(element("bars"));
const buttons = createButtons(element("actions"), (id) => {
  advance();
  if (id === "sleep") {
    save.pet = toggleSleep(save.pet);
    sleptMs = 0;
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
const scene = createScene(
  stage,
  document.querySelector<HTMLElement>("#hud footer")!,
  reducedMotion,
);
const snackGame = createSnackGame({
  button: buttons.snack.button,
  label: buttons.snack.under,
  toX: scene.snackX,
  canvas: stage,
  status: element("snack-status"),
  timer: element("snack-timer"),
  fallSpeed: reducedMotion ? SNACK.reducedMotionSpeed : 1,
  canStart: () => canPlaySnacks(save.pet),
  onStart: () => (action = null),
  onCatch: () => {
    action = { pose: "petted", until: performance.now() + SNACK.happyMs };
  },
  onEnd: (caught) => {
    advance();
    save.pet = snackReward(save.pet, caught);
    persist();
  },
});
let lastPatAt = -Infinity;
const stroke = () => {
  // During a round, taps steer. A running action pose is not interrupted.
  if (snackGame.active() || (action && action.pose !== "petted")) return;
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
// A drag can outlast the round; letting go must not count as a tap.
const tap = (event: MouseEvent) => {
  if (snackGame.steered()) return;
  // Assistive tech clicks without a position: that is a pet.
  const hit = event.detail ? scene.pick(event.clientX, event.clientY) : "blub";
  if (hit === "blub") return stroke();
  const busy = action && action.pose !== "petted";
  if (hit && !snackGame.active() && !busy && !save.pet.sleeping)
    scene.walkTo(hit);
};
stage.addEventListener("click", tap);
stage.addEventListener("keydown", strokeByKey);

const debug = new URLSearchParams(location.search).has("debug")
  ? createDebug(element("debug"), (need, value) => {
      save.pet = setNeed(save.pet, need, value);
    })
  : null;

persist();
const saveTimer = setInterval(persist, SAVE_INTERVAL_MS);
document.addEventListener("visibilitychange", persist);

let shownLabel = "";

let previous = performance.now();
let frame = 0;
function loop(time: number) {
  const frameMs = Math.max(time - previous, 0);
  previous = time;
  if (debug) {
    // Extra speed: pretend the last update was further back.
    const extra = Math.round(frameMs * (debug.speed() - 1));
    save.pet = { ...save.pet, lastUpdated: save.pet.lastUpdated - extra };
  }
  advance();
  const round = snackGame.update(frameMs);

  const now = performance.now();
  if (action && now >= action.until) action = null;
  const mood = getMood(save.pet);
  const label = round
    ? "Snack catch. Steer with the left and right arrow keys."
    : `Pet Blub. Blub is ${mood}.`;
  if (label !== shownLabel) {
    shownLabel = label;
    stage.setAttribute("aria-label", label);
  }
  const { sleeping, needs } = save.pet;
  updateBars(needs);
  buttons.update(
    needs,
    sleeping,
    (id) =>
      round !== null ||
      (sleeping && id !== "sleep") ||
      now < (lockedUntil[id] ?? 0),
  );
  debug?.update(needs);
  // A steady face during a round, whatever the mood underneath.
  scene.render({
    timeMs: time,
    expression: action?.pose ?? (round ? "content" : mood),
    mood,
    round,
  });
  frame = requestAnimationFrame(loop);
}
// A hidden tab renders nothing; needs catch up from the clock on return.
const run = () => {
  cancelAnimationFrame(frame);
  if (document.hidden) return;
  previous = performance.now();
  frame = requestAnimationFrame(loop);
};
document.addEventListener("visibilitychange", run);
run();

import.meta.hot?.dispose(() => {
  cancelAnimationFrame(frame);
  clearInterval(saveTimer);
  document.removeEventListener("visibilitychange", persist);
  document.removeEventListener("visibilitychange", run);
  stage.removeEventListener("click", tap);
  stage.removeEventListener("keydown", strokeByKey);
  snackGame.dispose();
  debug?.dispose();
  scene.dispose();
});
