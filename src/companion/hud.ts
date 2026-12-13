/** The popover above Blub: four needs and four actions. */
import type { CareId } from "../care";
import { isLow } from "../game/mood";
import type { Needs } from "../game/pet";
import { iconElement, type IconName } from "../ui/icons";

const ITEMS: {
  id: CareId;
  label: string;
  need: keyof Needs;
  needName: string;
  needIcon: IconName;
  icon: IconName;
}[] = [
  {
    id: "feed",
    label: "Feed",
    need: "hunger",
    needName: "Hunger",
    needIcon: "hunger",
    icon: "hunger",
  },
  {
    id: "play",
    label: "Play",
    need: "fun",
    needName: "Fun",
    needIcon: "fun",
    icon: "fun",
  },
  {
    id: "clean",
    label: "Clean",
    need: "cleanliness",
    needName: "Cleanliness",
    needIcon: "cleanliness",
    icon: "cleanliness",
  },
  {
    id: "sleep",
    label: "Sleep",
    need: "energy",
    needName: "Energy",
    needIcon: "energy",
    icon: "sleep",
  },
];

export function createHud(press: (id: CareId) => void) {
  const element = document.createElement("div");
  element.className = "hud";
  element.hidden = true;
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", "Blub's needs and actions");

  const items = ITEMS.map((item) => {
    const need = document.createElement("div");
    need.className = "need";
    const value = document.createElement("span");
    need.append(iconElement(item.needIcon), value);
    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => {
      if (button.ariaDisabled !== "true") press(item.id);
    });
    return { ...item, row: need, value, button, shown: item.icon };
  });
  element.append(...items.map((i) => i.row), ...items.map((i) => i.button));
  for (const i of items) i.button.append(iconElement(i.icon));

  return {
    element,
    update(needs: Needs, sleeping: boolean, disabled: (id: CareId) => boolean) {
      for (const item of items) {
        const percent = Math.round(needs[item.need]);
        const low = isLow(needs[item.need]);
        const text = `${percent}%${low ? "!" : ""}`;
        if (item.value.textContent !== text) item.value.textContent = text;
        item.row.classList.toggle("low", low);
        const awake = item.id === "sleep" && sleeping;
        const wanted = awake ? "wake" : item.icon;
        if (wanted !== item.shown) {
          item.shown = wanted;
          item.button.replaceChildren(iconElement(wanted));
        }
        const name = `${awake ? "Wake" : item.label}. ${item.needName} ${percent}%${low ? ", low" : ""}`;
        if (item.button.ariaLabel !== name) {
          item.button.ariaLabel = name;
          item.button.title = awake ? "Wake" : item.label;
        }
        const off = String(disabled(item.id));
        if (item.button.ariaDisabled !== off) item.button.ariaDisabled = off;
      }
    },
  };
}
