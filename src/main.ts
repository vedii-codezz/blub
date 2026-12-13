import { MAX_FRAME_MS, SAVE_INTERVAL_MS, TICK_MS } from "./game/config";
import { createPet, tick } from "./game/pet";
import { createScene } from "./render/scene";
import { LocalStore } from "./storage/localStore";
import { SAVE_VERSION, type Save } from "./storage/store";
import { createBars } from "./ui/bars";
import { createButtons } from "./ui/buttons";
import "./ui/styles.css";

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found as T;
}

const store = new LocalStore();
const save: Save = (await store.load()) ?? {
  version: SAVE_VERSION,
  pet: createPet(Date.now()),
  settings: {
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    gist: null,
  },
};

const reducedMotion =
  save.settings.reducedMotion ??
  matchMedia("(prefers-reduced-motion: reduce)").matches;

const updateBars = createBars(element("bars"));
createButtons(element("actions"));
updateBars(save.pet.needs);
void store.save(save);
const saveTimer = setInterval(() => void store.save(save), SAVE_INTERVAL_MS);

const scene = createScene(element("stage"), reducedMotion);

let previous = performance.now();
let pending = 0;
let frame = requestAnimationFrame(function loop(time) {
  pending += Math.min(Math.max(time - previous, 0), MAX_FRAME_MS);
  previous = time;
  while (pending >= TICK_MS) {
    pending -= TICK_MS;
    save.pet = tick(save.pet, Date.now());
    updateBars(save.pet.needs);
  }
  scene.render(time);
  frame = requestAnimationFrame(loop);
});

import.meta.hot?.dispose(() => {
  cancelAnimationFrame(frame);
  clearInterval(saveTimer);
  scene.dispose();
});
