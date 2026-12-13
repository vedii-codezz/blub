import { DEBUG_SPEEDS } from "../game/config";
import type { Needs } from "../game/pet";

/** Developer panel behind ?debug=1: set needs and speed up time. */
export function createDebug(
  root: HTMLElement,
  setNeed: (need: keyof Needs, value: number) => void,
) {
  const panel = document.createElement("fieldset");
  panel.innerHTML = `<legend>Debug</legend>
    <label>Speed <select>${DEBUG_SPEEDS.map((s) => `<option value="${s}">${s}×</option>`).join("")}</select></label>`;
  const speed = panel.querySelector("select")!;

  const sliders = (["hunger", "fun", "cleanliness", "energy"] as const).map(
    (need) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.addEventListener("input", () => setNeed(need, Number(input.value)));
      const value = document.createElement("output");
      label.append(need, input, value);
      panel.append(label);
      return { need, input, value };
    },
  );
  root.append(panel);

  return {
    speed: () => Number(speed.value),
    update(needs: Needs) {
      for (const { need, input, value } of sliders) {
        input.value = value.value = String(Math.round(needs[need]));
      }
    },
    dispose: () => panel.remove(),
  };
}
