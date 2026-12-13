import { WARN_BELOW } from "../game/config";
import { isLow } from "../game/mood";
import type { Needs } from "../game/pet";

const LABELS: Record<keyof Needs, string> = {
  hunger: "Hunger",
  fun: "Fun",
  cleanliness: "Clean",
  energy: "Energy",
};

/** 12×7 pixel grid: shell, nub and four cells. */
const BATTERY = `<svg class="battery" viewBox="0 0 12 7" width="24" height="14"
  shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
  <path d="M0 0h11v2h1v3h-1v2H0zM1 1v5h9V1z" fill-rule="evenodd"/>
  ${[2, 4, 6, 8].map((x) => `<rect class="cell" x="${x}" y="2" width="1" height="3"/>`).join("")}
</svg>`;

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
    const track = document.createElement("div");
    track.className = "track";
    const mark = document.createElement("b");
    mark.className = "mark";
    mark.textContent = "!";
    mark.ariaHidden = "true";
    track.append(mark, bar);
    if (need === "energy") label.insertAdjacentHTML("afterbegin", BATTERY);
    row.append(label, track);
    root.append(row);
    const battery = label.querySelector(".battery");
    return { need, bar, fill, mark, battery };
  });

  return (needs) => {
    for (const { need, bar, fill, mark, battery } of bars) {
      const value = Math.round(needs[need]);
      bar.setAttribute("aria-valuenow", String(value));
      fill.style.width = `${value}%`;
      // Judged on the unrounded value, so it agrees with Blub's mood.
      const low = isLow(needs[need]);
      mark.style.visibility = low ? "visible" : "hidden";
      bar.setAttribute("aria-valuetext", low ? `${value}, low` : `${value}`);
      // Low also reads without colour: at most one cell is left.
      battery?.classList.toggle("low", value < WARN_BELOW);
      battery?.querySelectorAll(".cell").forEach((cell, i) => {
        cell.setAttribute("visibility", value > i * 25 ? "visible" : "hidden");
      });
    }
  };
}
