/** Pixel-style icons as inline SVG, drawn in the current text colour. */
const ART = {
  hunger: [
    "............",
    "...####...#.",
    "..######.##.",
    ".##.#######.",
    ".##########.",
    "..######.##.",
    "...####...#.",
    "............",
  ],
  fun: [
    "....##....",
    "....##....",
    "...####...",
    "##########",
    ".########.",
    "..######..",
    ".###..###.",
    ".##....##.",
  ],
  cleanliness: [
    ".....##.....",
    "....####....",
    "...######...",
    "..########..",
    ".##.#######.",
    ".##.#######.",
    "..########..",
    "...######...",
  ],
  sleep: [
    "....####....",
    "..####......",
    ".####.......",
    ".####.......",
    ".####.......",
    ".#####....#.",
    "..#########.",
    "....#####...",
  ],
  wake: [
    ".....##.....",
    "..#......#..",
    "....####....",
    "#..######..#",
    "#..######..#",
    "....####....",
    "..#......#..",
    ".....##.....",
  ],
  energy: [
    "..........",
    "#########.",
    "#.......#.",
    "#.#.#.#.##",
    "#.#.#.#.##",
    "#.......#.",
    "#########.",
    "..........",
  ],
  snack: [
    "...######...",
    "..#......#..",
    ".#........#.",
    "############",
    ".#.#.##.#.#.",
    ".##.#..#.##.",
    ".#.#.##.#.#.",
    "..########..",
  ],
};
export type IconName = keyof typeof ART;

const size = (name: IconName) =>
  `0 0 ${ART[name][0].length} ${ART[name].length}`;

const path = (name: IconName) =>
  ART[name]
    .flatMap((row, y) =>
      [...row].map((c, x) => (c === "#" ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");

export function icon(name: IconName): string {
  return `<svg class="icon" viewBox="${size(name)}"
    shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="${path(name)}"/></svg>`;
}

/** The same icon built node by node, for pages that forbid HTML strings. */
export function iconElement(name: IconName): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", size(name));
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(svg.namespaceURI, "path");
  shape.setAttribute("d", path(name));
  svg.append(shape);
  return svg;
}
