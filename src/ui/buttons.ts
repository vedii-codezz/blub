import type { CareId } from "../care";
import { isLow } from "../game/mood";
import type { Needs } from "../game/pet";
import { icon, type IconName } from "./icons";

export type ButtonId = CareId;

const BUTTONS: Record<
  ButtonId,
  { label: string; icon: IconName; need: keyof Needs }
> = {
  feed: { label: "Feed", icon: "hunger", need: "hunger" },
  play: { label: "Play", icon: "fun", need: "fun" },
  clean: { label: "Clean", icon: "cleanliness", need: "cleanliness" },
  sleep: { label: "Sleep", icon: "sleep", need: "energy" },
};

const NEED_NAMES: Record<keyof Needs, string> = {
  hunger: "Hunger",
  fun: "Fun",
  cleanliness: "Cleanliness",
  energy: "Energy",
};

/** A round icon with a line of text under it. */
function roundButton(root: HTMLElement, name: IconName) {
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = `<span class="disc">${icon(name)}</span><span class="under" aria-hidden="true"></span>`;
  root.append(button);
  const disc = button.querySelector<HTMLElement>(".disc")!;
  const under = button.querySelector<HTMLElement>(".under")!;
  return { button, disc, under };
}

/**
 * Builds the action bar. Returns an updater, and the fifth button for the
 * snack game to drive.
 */
export function createButtons(
  root: HTMLElement,
  press: (id: ButtonId) => void,
) {
  const buttons = (Object.keys(BUTTONS) as ButtonId[]).map((id) => {
    const made = roundButton(root, BUTTONS[id].icon);
    const { button } = made;
    // aria-disabled, not disabled: a keyboard user keeps focus on the button.
    button.addEventListener("click", () => {
      if (button.ariaDisabled !== "true") press(id);
    });
    return { id, ...made, shown: BUTTONS[id].icon };
  });
  const snack = roundButton(root, "snack");
  snack.button.id = "snack-button";

  const update = (
    needs: Needs,
    sleeping: boolean,
    disabled: (id: ButtonId) => boolean,
  ) => {
    for (const item of buttons) {
      const { id, button, disc, under } = item;
      const { need } = BUTTONS[id];
      const awake = id === "sleep" && sleeping;
      const label = awake ? "Wake" : BUTTONS[id].label;
      const wanted = awake ? "wake" : BUTTONS[id].icon;
      if (item.shown !== wanted) {
        item.shown = wanted;
        disc.innerHTML = icon(wanted);
      }
      const value = Math.round(needs[need]);
      const low = isLow(needs[need]);
      const text = `${value}%${low ? " !" : ""}`;
      if (under.textContent !== text) under.textContent = text;
      under.classList.toggle("low", low);
      const name = `${label}. ${NEED_NAMES[need]} ${value}%${low ? ", low" : ""}`;
      if (button.ariaLabel !== name) {
        button.ariaLabel = name;
        button.title = label;
      }
      const off = String(disabled(id));
      if (button.ariaDisabled !== off) button.ariaDisabled = off;
    }
  };

  return { update, snack };
}
