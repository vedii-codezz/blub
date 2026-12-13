import { SNACK } from "../game/config";
import {
  isOver,
  startRound,
  stepRound,
  type Round,
  type SnackInput,
} from "../game/snack";

interface Options {
  button: HTMLButtonElement;
  /** The text under the button's icon. */
  label: HTMLElement;
  /** A pointer position as a snack-rules x. */
  toX: (clientX: number, clientY: number) => number;
  canvas: HTMLCanvasElement;
  /** Live region: catch count and result. */
  status: HTMLElement;
  /** Plain text: a live region would read out every second. */
  timer: HTMLElement;
  fallSpeed: number;
  canStart: () => boolean;
  onStart: () => void;
  onCatch: () => void;
  onEnd: (caught: number) => void;
}

/** Controls and timing for one round of snack catch. */
export function createSnackGame(options: Options) {
  const { button, label, canvas, status, timer } = options;
  const name = (text: string, spoken: string) => {
    label.textContent = text;
    button.ariaLabel = spoken;
    button.title = spoken;
  };
  name("Snack", "Snack catch");
  let round: Round | null = null;
  let pending = 0;
  const input: SnackInput = { dir: 0, target: null };
  let steering = false;

  const finish = () => {
    if (!round) return;
    const { caught } = round;
    round = null;
    canvas.classList.remove("playing");
    name("Snack", "Snack catch");
    timer.textContent = "";
    status.textContent = `Round over: you caught ${caught} ${caught === 1 ? "snack" : "snacks"}.`;
    options.onEnd(caught);
  };

  const toggle = () => {
    if (round) return finish();
    if (!options.canStart()) return;
    round = startRound();
    pending = 0;
    input.dir = 0;
    input.target = null;
    canvas.classList.add("playing");
    name("Quit", "Quit snack catch");
    status.textContent = "Snacks: 0";
    canvas.focus();
    options.onStart();
  };

  const point = (event: PointerEvent) => {
    if (event.type === "pointerdown") steering = round !== null;
    if (!round || (event.type === "pointermove" && !event.buttons)) return;
    if (event.type === "pointerdown") canvas.setPointerCapture(event.pointerId);
    input.target = options.toX(event.clientX, event.clientY);
  };

  const arrows: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1 };
  const keyDown = (event: KeyboardEvent) => {
    if (!round) return;
    if (event.key === "Escape") return finish();
    const dir = arrows[event.key];
    if (!dir) return;
    event.preventDefault(); // Arrows would scroll the page.
    input.dir = dir;
    input.target = null;
  };
  const keyUp = (event: KeyboardEvent) => {
    if (arrows[event.key] === input.dir) input.dir = 0;
  };
  // A key released while the window is elsewhere never sends keyup.
  const release = () => (input.dir = 0);

  button.addEventListener("click", toggle);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointermove", point);
  document.addEventListener("keydown", keyDown);
  document.addEventListener("keyup", keyUp);
  window.addEventListener("blur", release);

  return {
    active: () => round !== null,
    /** The latest press began in a round, so its click is not a pat. */
    steered: () => steering,
    /** Advances the round by one frame and returns what to draw. */
    update(frameMs: number) {
      const off = String(!round && !options.canStart());
      if (button.ariaDisabled !== off) button.ariaDisabled = off;
      if (!round) return null;
      // Capped, so a hidden tab pauses the round instead of skipping it.
      pending += Math.min(frameMs, SNACK.maxFrameMs);
      while (pending >= SNACK.stepMs && !isOver(round)) {
        pending -= SNACK.stepMs;
        const before = round.caught;
        round = stepRound(round, input, Math.random, options.fallSpeed);
        if (round.caught > before) {
          status.textContent = `Snacks: ${round.caught}`;
          options.onCatch();
        }
      }
      if (isOver(round)) {
        finish();
        return null;
      }
      timer.textContent = `${Math.ceil(round.msLeft / 1000)} s left`;
      return round;
    },
    dispose() {
      button.removeEventListener("click", toggle);
      canvas.removeEventListener("pointerdown", point);
      canvas.removeEventListener("pointermove", point);
      document.removeEventListener("keydown", keyDown);
      document.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", release);
    },
  };
}
