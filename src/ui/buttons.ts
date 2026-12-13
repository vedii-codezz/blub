/** Actions are wired up in M1/M4, so every button starts disabled. */
export function createButtons(root: HTMLElement): void {
  for (const label of ["Feed", "Play", "Clean", "Sleep"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.disabled = true;
    root.append(button);
  }
}
