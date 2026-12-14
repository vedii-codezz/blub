<h1 align="center">Blub 🐧</h1>

<p align="center">A tiny low-poly penguin you feed, play with, clean and tuck in. Lives in your browser.</p>

<p align="center">
  <a href="https://github.com/vedii-codezz/blub/actions/workflows/deploy.yml"><img alt="Deploy status" src="https://github.com/vedii-codezz/blub/actions/workflows/deploy.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white">
</p>

<p align="center">
  <a href="https://vedii-codezz.github.io/blub/"><b>▶ Play now</b></a>
</p>

<p align="center">
  <img src="docs/media/blub.png" width="720" alt="Blub the penguin seen from the front and side on a snowy hill, with pine trees, a snowman and an igloo behind, a stats panel and five round action buttons">
</p>

| On a phone | Fast asleep | Snack catch |
| :---: | :---: | :---: |
| <img src="docs/media/phone.png" width="230" alt="Blub filling much of a phone screen, above the action buttons"> | <img src="docs/media/sleeping.png" width="230" alt="Blub lying on its side asleep, with floating z letters"> | <img src="docs/media/snack-catch.png" width="230" alt="A fish and a shrimp falling toward Blub"> |

## Contents

- [Features](#-features)
- [How to play](#-how-to-play)
- [Moods](#-moods)
- [Blub companion](#-blub-companion)
- [Run it locally](#-run-it-locally)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Credits and License](#-credits-and-license)

## ✨ Features

- **Needs and moods.** Hunger, Fun, Cleanliness and Energy drain slowly in real time, and Blub's face and pose show how things are going. Blub never dies.
- **A little world.** Blub waddles around a snowy island while the camera follows; tap the snow to call it over.
- **Four actions.** Feed, Play, Clean and Sleep.
- **Tap to pet.** A little extra fun and a happy wiggle.
- **Snack catch.** A 30-second mini-game with falling fish and shrimp.
- **Cosy and playful.** A pillow and blanket at bedtime, and now and then a ball, a hat, a newspaper or another toy, in the game and (a few of them) on the companion.
- **Offline catch-up.** Time passes while you are away, up to 8 hours.
- **Autosave.** Progress stays in your browser. No account, no server.
- **Gentle on motion.** If your system asks for reduced motion, Blub holds still and the snow stops.

## 🎮 How to play

| Do this | What happens |
| --- | --- |
| **Feed** | Hunger +30. Ready again after 5 seconds |
| **Play** | Fun +25, Energy −8, Cleanliness −5 |
| **Clean** | Cleanliness back to 100 |
| **Sleep** / **Wake** | Energy refills and other needs drain at half speed. Blub wakes at full Energy, after at least 30 seconds |
| Click or tap Blub | Fun +5, once every 10 seconds |
| Click or tap the snow | Blub walks there |
| <kbd>Tab</kbd> to Blub, then <kbd>Enter</kbd> or <kbd>Space</kbd> | The same, from the keyboard |

Feed, Play, Clean and petting wait while Blub sleeps. A **!** and red colour mean that need is below 30.

### Snack catch

Press the **Snack catch** button (the basket) while Blub is awake with at least 30 Energy.

- **Move:** tap or drag on the picture, or hold <kbd>←</kbd> <kbd>→</kbd>.
- **Stop:** press <kbd>Esc</kbd> or **Quit**.
- **Score:** each catch gives Fun +2, up to +30. A round costs 8 Energy.
- Snacks fall faster as the round goes on, and only the middle of Blub's body catches them.

## 🐧 Moods

Blub shows the **first** mood in this list that applies.

| Mood | When |
| --- | --- |
| 😴 Sleeping | You put Blub to bed |
| 😢 Sad | Any need is below 20 |
| 🍤 Hungry | Hunger is below 30 |
| 🛁 Dirty | Cleanliness is below 30 |
| 😒 Bored | Fun is below 30 |
| 🥱 Sleepy | Energy is below 30 |
| 🙂 Content | Nothing is below 30, but something is below 70 |
| 🤩 Happy | Every need is 70 or more |

## 🧷 Blub companion

A small mascot Blub for other pages. No needs to look after: it lives in a thin strip along the bottom of the window, waddling left and right, sliding on its belly, spinning, dancing, faceplanting, sneezing, peeking in from the edge, chasing your cursor and napping. It is see-through (no island), and only Blub itself takes clicks.

| Do this | Blub |
| --- | --- |
| Click (or <kbd>Enter</kbd> when focused) | jumps in surprise and giggles |
| Double-click | does a random trick |
| Drag | dangles, then falls straight back down to the strip and bounces |
| Shake while dragging | gets dizzy |

Blub watches your mouse, and now and then stops to point at it.

Now and then Blub says something silly in a speech bubble, to match what it is doing. The lines are in [`src/companion/phrases.ts`](src/companion/phrases.ts).

If your system asks for reduced motion it stays put, with an occasional quiet moment, and only speaks when clicked.

It comes as a script for your own site and as a Chrome extension. Build either one from this repository (`npm install` first).

### Put it on your site

```bash
npm run build:widget
```

This writes `dist-widget/blub.js` (script tag) and `dist-widget/blub.mjs` (ES module). Copy one into your project and serve it yourself.

```html
<script src="/blub.js" data-size="96" data-silliness="normal"></script>
```

`data-size` is Blub's height in pixels, `data-silliness` is `low`, `normal` or `high`, `data-chatty` is `off`, `rarely` (default) or `often`, `data-follow="false"` stops it following the cursor, `data-props="false"` puts its toys away, `data-position` is the corner it starts in (`bottom-right` or `bottom-left`), and `data-persist="false"` stops it remembering where it was. Or mount it from code:

```js
import { mountBlub } from "./blub.mjs";

const blub = mountBlub({ size: 96, silliness: "high", position: "bottom-left" });
// blub.setSilliness("low"); blub.setChatty("off"); blub.setFollow(false); blub.setProps(false); blub.destroy();
// Pass `container: element` to keep Blub along the bottom of that element.
```

### Chrome extension

```bash
npm run build:extension
```

Then in Chrome:

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `dist-extension` folder (or press reload on it after rebuilding).
4. Reload any tabs that were already open.

The toolbar popup shows or hides Blub (everywhere or on one site), and sets the size (S, M, L), silliness, how chatty Blub is, whether it follows the cursor and whether it has toys. Switching tabs, Blub carries on from where you left it. It makes no network requests and has no analytics.

Chrome will warn that the extension can "read and change all your data on all websites": that is what putting Blub on every page requires. It cannot appear on `chrome://` pages or the Chrome Web Store.

## 💻 Run it locally

You need [Node.js](https://nodejs.org) (developed on version 26).

```bash
git clone https://github.com/vedii-codezz/blub.git
cd blub
npm install
npm run dev
```

Then open http://localhost:5173/.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build into `dist/` |
| `npm run build:widget` | Build the embeddable script into `dist-widget/` |
| `npm run build:extension` | Build the Chrome extension into `dist-extension/` |
| `npm run preview` | Serve the build at http://localhost:4173/ |
| `npm test` | Run the tests (Vitest) |
| `npm run lint` | ESLint and Prettier check |

Add `?debug=1` to the address for need sliders and a time speed-up. It changes your real save.

**Deploying:** a push to `main` runs lint, tests and the build, then publishes to GitHub Pages. The repository needs **Settings > Pages > Source: GitHub Actions**. The workflow builds with `VITE_BASE=/blub/`; if you rename the repository, change it there.

### Deploy to Vercel

Import the repository into Vercel. It should detect Vite: check that the build command is `npm run build` and the output directory is `dist`. Leave `VITE_BASE` unset so the site is served at `/`.

## 🧰 Tech stack

| Area | Choice |
| --- | --- |
| Language | TypeScript |
| Rendering | Three.js, smooth low-poly with soft shadows |
| Interface | Plain HTML and CSS, no framework |
| Build | Vite |
| Tests | Vitest |
| Saving | Browser `localStorage` |
| Hosting | GitHub Pages or Vercel |

## 📁 Project structure

```text
blub/
├─ src/
│  ├─ main.ts      wires everything together
│  ├─ care.ts      actions, petting and sleep
│  ├─ companion/   the roaming mascot (widget and extension)
│  ├─ game/        rules: needs, moods, snack catch (no DOM, no Three.js)
│  ├─ render/      island, penguin, faces, poses, wandering
│  ├─ storage/     saving and loading
│  └─ ui/          stats panel, action bar, mini-game controls, debug panel
├─ extension/      Chrome extension: content script, popup, manifest
├─ docs/           spec, design, architecture, tasks, screenshots
├─ .github/        deploy workflow
└─ index.html
```

More detail: [Spec](docs/SPEC.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [API](docs/API.md) · [Contributor rules](AGENTS.md)

## 🧭 Roadmap

The full list is in [TASKS](docs/TASKS.md).

**Done:** the game loop, moods and poses, saving with offline catch-up, petting, snack catch and the island world.

**Next**
- [ ] Settings with a reset button
- [ ] Food drop and toy animations
- [ ] Accessibility pass and layout polish
- [ ] Playtest and tune the numbers

**Later**
- [ ] Rename Blub
- [ ] Sound effects
- [ ] Mobile polish and install as an app
- [ ] Optional sync through GitHub Gist

## 💛 Credits and License

Blub is an original character. The penguin, island, props, snacks, icons, favicon and screenshots were all made for this project. Built with [Three.js](https://threejs.org), [Vite](https://vite.dev), [TypeScript](https://www.typescriptlang.org) and [Vitest](https://vitest.dev), each under its own license.

Released under the [MIT License](LICENSE).
