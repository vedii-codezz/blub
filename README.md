<h1 align="center">Blub 🐧</h1>

<p align="center">A tiny pixel-art penguin you feed, play with, clean and tuck in. Lives in your browser.</p>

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
  <img src="docs/media/blub.png" width="420" alt="Blub the penguin, happy and waving on an ice floe, with four full need bars and the action buttons">
</p>

| Fast asleep | Snack catch |
| :---: | :---: |
| <img src="docs/media/sleeping.png" width="260" alt="Blub lying on its side asleep, with floating Z letters"> | <img src="docs/media/snack-catch.png" width="260" alt="A shrimp and a fish falling toward Blub"> |

## Contents

- [Features](#-features)
- [How to play](#-how-to-play)
- [Moods](#-moods)
- [Run it locally](#-run-it-locally)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Credits and License](#-credits-and-license)

## ✨ Features

- **Needs and moods.** Hunger, Fun, Cleanliness and Energy drain slowly in real time, and Blub's face and pose show how things are going. Blub never dies.
- **Four actions.** Feed, Play, Clean and Sleep.
- **Tap to pet.** A little extra fun and a happy wiggle.
- **Snack catch.** A 30-second mini-game with falling fish and shrimp.
- **Offline catch-up.** Time passes while you are away, up to 8 hours.
- **Autosave.** Progress stays in your browser. No account, no server.
- **Gentle on motion.** If your system asks for reduced motion, Blub holds still.

## 🎮 How to play

| Do this | What happens |
| --- | --- |
| **Feed** | Hunger +30. Ready again after 5 seconds |
| **Play** | Fun +25, Energy −8, Cleanliness −5 |
| **Clean** | Cleanliness back to 100 |
| **Sleep** / **Wake** | Energy refills and other needs drain at half speed. Blub wakes at full Energy, after at least 30 seconds |
| Click or tap Blub | Fun +5, once every 10 seconds |
| <kbd>Tab</kbd> to Blub, then <kbd>Enter</kbd> or <kbd>Space</kbd> | The same, from the keyboard |

Feed, Play, Clean and petting wait while Blub sleeps. A **!** above a bar means that need is below 30.

### Snack catch

Press **Snack catch** while Blub is awake with at least 30 Energy.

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
| Rendering | Three.js, drawn at 64×64 and scaled up |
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
│  ├─ game/        rules: needs, moods, snack catch (no DOM, no Three.js)
│  ├─ render/      penguin, faces, poses, ice floe, snow
│  ├─ storage/     saving and loading
│  └─ ui/          bars, buttons, mini-game controls, debug panel
├─ docs/           spec, design, architecture, tasks, screenshots
├─ .github/        deploy workflow
└─ index.html
```

More detail: [Spec](docs/SPEC.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [API](docs/API.md) · [Contributor rules](AGENTS.md)

## 🧭 Roadmap

The full list is in [TASKS](docs/TASKS.md).

**Done:** the game loop, moods and poses, saving with offline catch-up, petting and snack catch.

**Next**
- [ ] Settings with a reset button
- [ ] Food drop and toy animations
- [ ] Ground shadow and red bar fill for low needs
- [ ] Accessibility pass and layout polish
- [ ] Playtest and tune the numbers

**Later**
- [ ] Rename Blub
- [ ] Sound effects
- [ ] Mobile polish and install as an app
- [ ] Optional sync through GitHub Gist

## 💛 Credits and License

Blub is an original character. The penguin, snacks, favicon and screenshots were all made for this project. Built with [Three.js](https://threejs.org), [Vite](https://vite.dev), [TypeScript](https://www.typescriptlang.org) and [Vitest](https://vitest.dev), each under its own license.

Released under the [MIT License](LICENSE).
