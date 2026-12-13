export type ButtonId = "feed" | "play" | "clean" | "sleep";

const LABELS: Record<ButtonId, string> = {
  feed: "Feed",
  play: "Play",
  clean: "Clean",
  sleep: "Sleep",
};

/** Builds the four action buttons and returns an updater. */
export function createButtons(
  root: HTMLElement,
  press: (id: ButtonId) => void,
) {
  const buttons = (Object.keys(LABELS) as ButtonId[]).map((id) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = LABELS[id];
    // aria-disabled, not disabled: a keyboard user keeps focus on the button.
    button.addEventListener("click", () => {
      if (button.ariaDisabled !== "true") press(id);
    });
    root.append(button);
    return { id, button };
  });

  return (sleeping: boolean, disabled: (id: ButtonId) => boolean) => {
    for (const { id, button } of buttons) {
      const label = id === "sleep" && sleeping ? "Wake" : LABELS[id];
      if (button.textContent !== label) button.textContent = label;
      const off = String(disabled(id));
      if (button.ariaDisabled !== off) button.ariaDisabled = off;
    }
  };
}
