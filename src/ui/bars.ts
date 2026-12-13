import { isLow } from "../game/mood";
import type { Needs } from "../game/pet";
import { icon } from "./icons";

const LABELS: Record<keyof Needs, string> = {
  hunger: "Hunger",
  fun: "Fun",
  cleanliness: "Clean",
  energy: "Energy",
};

/** 12×7 pixel grid: shell, nub and four cells. */
const BATTERY = `<svg class="battery icon" viewBox="0 0 12 7"
  shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
  <path d="M0 0h11v2h1v3h-1v2H0zM1 1v5h9V1z" fill-rule="evenodd"/>
  ${[2, 4, 6, 8].map((x) => `<rect class="cell" x="${x}" y="2" width="1" height="3"/>`).join("")}
</svg>`;

/** Builds the stats panel's four read-only rows and returns an updater. */
export function createBars(root: HTMLElement): (needs: Needs) => void {
  const bars = (Object.keys(LABELS) as (keyof Needs)[]).map((need) => {
    const row = document.createElement("div");
    row.className = "need";
    row.title = LABELS[need];
    row.innerHTML = need === "energy" ? BATTERY : icon(need);
    const bar = document.createElement("div");
    bar.className = `bar ${need}`;
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", LABELS[need]);
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    const fill = document.createElement("div");
    bar.append(fill);
    const percent = document.createElement("span");
    percent.className = "percent";
    percent.ariaHidden = "true";
    const mark = document.createElement("b");
    mark.className = "mark";
    mark.textContent = "!";
    mark.ariaHidden = "true";
    row.append(bar, percent, mark);
    root.append(row);
    const battery = row.querySelector(".battery");
    return { need, row, bar, fill, percent, mark, battery };
  });

  return (needs) => {
    for (const { need, row, bar, fill, percent, mark, battery } of bars) {
      const value = Math.round(needs[need]);
      bar.setAttribute("aria-valuenow", String(value));
      fill.style.width = `${value}%`;
      percent.textContent = `${value}%`;
      // Judged on the unrounded value, so it agrees with Blub's mood.
      const low = isLow(needs[need]);
      row.classList.toggle("low", low);
      mark.style.visibility = low ? "visible" : "hidden";
      bar.setAttribute("aria-valuetext", low ? `${value}, low` : `${value}`);
      battery?.querySelectorAll(".cell").forEach((cell, i) => {
        cell.setAttribute("visibility", value > i * 25 ? "visible" : "hidden");
      });
    }
  };
}
