import {
  SAVE_INTERVAL_MS,
  SCENERY,
  SNACK,
  WELCOME_AFTER_MS,
  WELCOME_SHOW_MS,
} from "./game/config";
import { createCare } from "./care";
import { getMood } from "./game/mood";
import { createPet, setNeed, snackReward } from "./game/pet";
import { canPlaySnacks } from "./game/snack";
import { createToys, stepToys } from "./game/toys";
import { createScene } from "./render/scene";
import { LocalStore } from "./storage/localStore";
import { SAVE_VERSION, type Save } from "./storage/store";
import { createBars } from "./ui/bars";
import { createButtons } from "./ui/buttons";
import { createDebug } from "./ui/debug";
import { createSnackGame } from "./ui/snackGame";
import "./ui/styles.css";

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found as T;
}

for (const [name, value] of Object.entries(SCENERY.ui))
  document.documentElement.style.setProperty(`--${name}`, value);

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

const care = createCare(save);
const advance = () => care.advance(Date.now());
const persist = () => {
  advance();
  void store.save(save);
};

const updateBars = createBars(element("bars"));
const buttons = createButtons(element("actions"), (id) => {
  care.press(id, Date.now(), performance.now());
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
  onStart: () => care.show(null),
  onCatch: () => care.show("petted", performance.now() + SNACK.happyMs),
  onEnd: (caught) => {
    advance();
    save.pet = snackReward(save.pet, caught);
    persist();
  },
});
const stroke = () => {
  // During a round, taps steer.
  if (snackGame.active()) return;
  if (care.stroke(Date.now(), performance.now())) persist();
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
  if (hit === "toy") return scene.poke();
  if (hit === "blub") return stroke();
  const pose = care.action(performance.now());
  const busy = pose && pose !== "petted";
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
let toys = createToys(previous, Math.random);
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
  const action = care.action(now);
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
    (id) => round !== null || care.disabled(id, now),
  );
  debug?.update(needs);
  // Toys are for a Blub with nothing else on: well, awake and not mid-action.
  const blocked =
    round !== null || action !== null || !["happy", "content"].includes(mood);
  toys = stepToys(toys, time, Math.random, {
    blocked,
    reduced: reducedMotion,
  });
  // A steady face during a round, whatever the mood underneath.
  scene.render({
    timeMs: time,
    expression: action ?? (round ? "content" : mood),
    mood,
    round,
    toy: toys.toy,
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
