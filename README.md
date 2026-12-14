<h1 align="center">Blub 🐧</h1>

<p align="center">A squishy 3D penguin who lives in your browser. Look after it on its own snowy island, or let it loose along the bottom of any web page.</p>

<p align="center">
  <a href="https://github.com/vedii-codezz/blub/actions/workflows/deploy.yml"><img alt="Deploy status" src="https://github.com/vedii-codezz/blub/actions/workflows/deploy.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white">
  <img alt="Chrome extension, Manifest V3" src="https://img.shields.io/badge/Chrome_extension-MV3-4285F4?logo=googlechrome&logoColor=white">
</p>

<p align="center">
  <a href="https://vedii-codezz.github.io/blub/"><b>▶ Play now</b></a> ·
  <a href="https://blub-pet.vercel.app/">Vercel mirror</a>
</p>

<p align="center">
  <img src="docs/media/blub.jpg" width="720" alt="Blub, a round 3D penguin, waving on pale snow among blue fir trees, a golden tree and daisies, under a powder-blue winter backdrop; need bars at the top right and five round buttons along the bottom">
</p>

| Fast asleep | Snack catch |
| :---: | :---: |
| <img src="docs/media/sleeping.jpg" width="400" alt="Blub asleep on its side under a blue blanket, head on a cream pillow, with z letters floating above"> | <img src="docs/media/snack-catch.jpg" width="400" alt="A fish falling toward Blub, with the snack count and the seconds left"> |

## Contents

- [Features](#-features)
- [How to play](#-how-to-play)
- [Moods](#-moods)
- [Blub companion](#-blub-companion)
- [Run it locally](#-run-it-locally)
- [Deploy](#-deploy)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Credits and License](#-credits-and-license)

## ✨ Features

- **A cosy winter world.** Pale snow, fir trees with gold stars, a golden tree, swaying daisies and little gifts against a powder-blue paper backdrop. Blub waddles around while the camera follows. The earlier island-in-the-sky look is one setting away (`THEME` in [config.ts](src/game/config.ts)).
- **Needs and moods.** Hunger, Fun, Cleanliness and Energy drain in real time, and Blub's face and pose show it. Blub never dies.
- **Care and play.** Feed, Play, Clean, Sleep, tap to pet, and a 30-second snack catch.
- **Bedtime.** A pillow pops in and a scalloped blanket covers a sleeping Blub, rising and falling as it breathes.
- **Toys.** When Blub is happy and idle, one turns up: a ball, a newspaper with round glasses, a party hat, beanie or top hat, cocoa, a rubber duck, a scarf, sunglasses, a kite and more. Tap it for a reaction.
- **A companion.** Blub on your own site, or on every page with the Chrome extension.
- **Yours only.** Progress stays in your browser, with up to 8 hours of catch-up. No account, no server.
- **Alive.** Blub blinks, breathes, flaps and squashes into its hops and landings.
- **Gentle on motion.** With reduced motion on, Blub only breathes and blinks, and the snow stops.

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

<p align="center">
  <img src="docs/media/companion.png" width="640" alt="A plain web page with Blub smiling in the bottom corner under a speech bubble that says: Hehe, that tickles!">
</p>

A little Blub for other pages, with no needs to look after. It is see-through, and only Blub itself takes clicks.

- **Roams** a thin strip along the bottom of the window.
- **Plays silly tricks:** belly slides, spins, dances, faceplants, sneezes, peeks and naps.
- **Talks** in speech bubbles that match what it is doing ([the lines](src/companion/phrases.ts)).
- **Watches your cursor,** sometimes points at it, sometimes chases it.
- **Has props:** a hat, a newspaper, a ball or cocoa now and then, and a tiny blanket and pillow for naps.

| Do this | Blub |
| --- | --- |
| Click (or <kbd>Enter</kbd> when focused) | jumps and giggles |
| Double-click | does a random trick |
| Drag | dangles, then drops back to the strip and bounces |
| Shake while dragging | gets dizzy |

With reduced motion on it stays put, breathing and blinking, and only speaks when clicked.

**No network calls, no analytics.** Both versions run entirely in the page.

### Install the Chrome extension

It is not on the Web Store yet, so build it from this repository:

```bash
npm install
npm run build:extension
```

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `dist-extension` folder.
4. Reload any tabs that were already open.

After rebuilding, press the reload button on the extension's card.

| Popup setting | Choices | Default |
| --- | --- | --- |
| **Show Blub** | on or off, everywhere | on |
| **Show on this site** | on or off, for the current site | on |
| **Follows cursor** | on or off (off also stops the chasing) | on |
| **Props** | on or off: toys, and the nap blanket and pillow | on |
| **Size** | S, M, L | M |
| **Silliness level** | Low, Normal, High: how often tricks happen | Normal |
| **Chatty** | Off, Rarely, Often | Rarely |

Chrome warns that the extension can "read and change all your data on all websites": putting Blub on every page requires that. It does not appear on `chrome://` pages or the Chrome Web Store site.

### Put it on your site

```bash
npm install
npm run build:widget
```

Copy `dist-widget/blub.js` into your project, serve it yourself and add:

```html
<script src="/blub.js" data-size="96" data-silliness="normal"></script>
```

| Option | Values | Default |
| --- | --- | --- |
| `data-size` | height in pixels | `96` |
| `data-silliness` | `low`, `normal`, `high` | `normal` |
| `data-chatty` | `off`, `rarely`, `often` | `rarely` |
| `data-follow` | `false` stops it following the cursor | follows |
| `data-props` | `false` puts away its toys and nap blanket | shown |
| `data-position` | `bottom-right`, `bottom-left` | `bottom-right` |
| `data-persist` | `false` stops it remembering where it was | remembers |

There is also an ES module, `dist-widget/blub.mjs`:

```js
import { mountBlub } from "./blub.mjs";

const blub = mountBlub({ size: 96, silliness: "high", position: "bottom-left" });
// blub.setSilliness("low"); blub.setChatty("off"); blub.setFollow(false); blub.setProps(false); blub.destroy();
// Pass `container: element` to keep Blub along the bottom of that element.
```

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

## 🚀 Deploy

The `VITE_BASE` variable sets the path the site is served from. It defaults to `/`.

- **GitHub Pages:** set **Settings > Pages > Source** to **GitHub Actions**. Each push to `main` runs lint and tests, builds with `VITE_BASE=/blub/` and publishes. If you rename the repository, change that value in [the workflow](.github/workflows/deploy.yml).
- **Vercel:** import the repository. Build command `npm run build`, output directory `dist`. Leave `VITE_BASE` unset.

## 🧰 Tech stack

| Area | Choice |
| --- | --- |
| Language | TypeScript (strict) |
| 3D | Three.js: smooth low-poly, soft shadows |
| Interface | Plain HTML and CSS, no framework |
| Extension | Chrome, Manifest V3 |
| Build | Vite |
| Checks | Vitest, ESLint, Prettier |
| Saving | `localStorage` for the game, `chrome.storage.local` for the extension |
| Hosting | GitHub Pages and Vercel |

## 📁 Project structure

```text
blub/
├─ src/
│  ├─ main.ts      wires the game together
│  ├─ care.ts      actions, petting and sleep
│  ├─ game/        rules and tunables (no DOM, no Three.js)
│  ├─ render/      island, penguin, faces, poses, camera, wandering
│  ├─ companion/   the roaming Blub: behaviour, speech, pointing, widget
│  ├─ storage/     saving and loading
│  └─ ui/          need bars, action buttons, mini-game, debug panel
├─ extension/      content script, popup, preferences, manifest
├─ docs/           spec, design, architecture, tasks, screenshots
├─ .github/        deploy workflow
└─ index.html
```

More detail: [Spec](docs/SPEC.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [API](docs/API.md) · [Contributor rules](AGENTS.md)

## 🧭 Roadmap

**Done**
- [x] 3D island world
- [x] Cosy winter look, with the classic look kept as a theme
- [x] Companion widget and Chrome extension
- [x] Speech bubbles
- [x] Cursor pointing
- [x] Bedtime pillow and blanket
- [x] Toys and hats

**Next**
- [ ] Extension toolbar icon
- [ ] Chrome Web Store listing
- [ ] Sync through GitHub Gist
- [ ] Sound effects

The full list is in [TASKS](docs/TASKS.md).

## 💛 Credits and License

Blub is an original character. The penguin, island, props, snacks, icons, favicon and screenshots were all made for this project. Built with [Three.js](https://threejs.org), [Vite](https://vite.dev), [TypeScript](https://www.typescriptlang.org) and [Vitest](https://vitest.dev), each under its own license.

Released under the [MIT License](LICENSE).
