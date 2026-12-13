import type { Needs } from "../game/pet";

const LABELS: Record<keyof Needs, string> = {
  hunger: "Hunger",
  fun: "Fun",
  cleanliness: "Clean",
  energy: "Energy",
};

/** Builds the four read-only bars and returns an updater. */
export function createBars(root: HTMLElement): (needs: Needs) => void {
  const bars = (Object.keys(LABELS) as (keyof Needs)[]).map((need) => {
    const row = document.createElement("div");
    row.className = "need";
    const label = document.createElement("span");
    label.textContent = LABELS[need];
    const bar = document.createElement("div");
    bar.className = `bar ${need}`;
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", LABELS[need]);
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    const fill = document.createElement("div");
    bar.append(fill);
    row.append(label, bar);
    root.append(row);
    return { need, bar, fill };
  });

  return (needs) => {
    for (const { need, bar, fill } of bars) {
      const value = Math.round(needs[need]);
      bar.setAttribute("aria-valuenow", String(value));
      fill.style.width = `${value}%`;
    }
  };
}
