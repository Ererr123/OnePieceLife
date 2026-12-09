# One Piece Life

A text-based life simulator set in the world of One Piece. You die, wake up as a six-year-old somewhere in the Blue Sea, and remember the entire story that is about to unfold. What you do with that knowledge is up to you.

Inspired by choice-driven life sims like BitLife and NarutoLife. Runs entirely in the browser.

> **Status:** early development. The core systems (character creation, stats, progression, saves) are in place and tested; story content is still placeholder.

---

## Features

- **Character creation with a shared point pool.** Spend 20 points across your birthplace, race, bloodline, Devil Fruit and ability scores. Replaying earns prestige, which adds up to 15 more.
- **14 birthplaces** across every sea, each with its own perks, hazards and canon timeline: Loguetown, Ohara, Mary Geoise, Wano and more.
- **12 races** with their canon strengths and drawbacks, birthplace restrictions, and sub-types for Minks and Fish-Men.
- **The Will of D.**: an optional bloodline that puts a "D." in your name.
- **Devil Fruits** of every type, from Paramecia to Mythical Zoan. A second fruit can be carried, sold or (fatally) eaten.
- **Past lives**: who you were before you died shapes your start.
- **D&D-style progression**: 1–30 ability scores with modifiers, d20 checks with advantage and disadvantage, XP and levels, and training that's quick up to your natural limit, slow past it, and stops at a training wall five points higher. Training regimens and momentum speed it up; dojos open sparring, and fights against stronger opponents and events take you beyond the wall.
- **One Piece presentation**: an animated sea chart of the world in the background and a wanted poster for your character, with your own uploaded photo if you like.
- **Versioned saves** stored in the browser, with import and export.

---

## Getting started

Requires [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with hot reload |
| `npm run workshop` | Start the dev server and open the Event Workshop |
| `npm test` | Run the test suite once (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Type-check, validate all events and bundle to `dist/` |
| `npm run check:content` | Validate the event files only |
| `npm run preview` | Serve the production build locally |

---

## Project structure

```
src/
├── engine/      Pure TypeScript game logic, no React
│   ├── life.ts         New lives, two-week turns, birthdays, autopilot, event resolution
│   ├── activities.ts   What each two-week turn's activity does; fatigue, morale and the month's end
│   ├── growth.ts       Regimens, momentum, teachers, fights, combat rating and power tiers
│   ├── clock.ts        The game calendar (months, dates, turn labels, YYYY-MM parsing)
│   ├── appearance.ts   Looks (hair, eyes, skin, height), build and the written description
│   ├── stats.ts        Ability scores, point-buy, training, XP, d20 checks
│   ├── effects.ts      Applying effect blocks to the game state
│   ├── conditions.ts   Evaluating event conditions
│   ├── save.ts         Save migration, validation, import/export
│   ├── meta.ts         Achievements and prestige
│   ├── timeline.ts     Canon dates the content is anchored to
│   └── rng.ts          Seeded random numbers (stored in the save)
├── content/     Game data
│   ├── birthplaces.ts, races.ts, devilFruits.ts, pastLives.ts, willOfD.ts
│   ├── schema.ts       Zod schemas for events
│   ├── markdown.ts     Markdown event format → event objects
│   ├── loader.ts       Loads and validates every event file
│   └── events/         Events (.md, or .yaml), loaded automatically
├── store/       Zustand store, persisted to IndexedDB
├── ui/          React screens and components
├── workshop/    Event Workshop (dev server only)
└── test/        Vitest suites and fixtures
docs/
└── WRITING_EVENTS.md   How to write events
```

The engine is deliberately free of UI code, so it can be tested in isolation and reused when the game is ported to desktop.

---

## Writing events

Events are Markdown files in `src/content/events/`: prose first, with a short header for the logic.

```markdown
---
id: arlong_park_rumor
title: Rumors from Cocoyasi
tone: story
once: true
when: { year: 1520+, region: east_blue }
---
Sailors talk about a fish-man who rules a village with an iron fist.

## Sail there and confront him
check: strength DC 18

### Success
The Sawtooth falls.
→ xp +200, bounty +5,000,000, world: changed_arlong_park

### Failure
You barely escape with your life.
→ health -40

## Leave it to the Straw Hats
Canon holds, for now.
```

Every file is validated when it loads. A typo, an unknown id or a broken condition is reported with its file and line, and fails the tests and the build.

- **Guide:** [docs/WRITING_EVENTS.md](docs/WRITING_EVENTS.md) covers the format, conditions, effects, flags, ids and canon years.
- **Event Workshop:** run `npm run workshop`, a dev-only page that lets you:
  - browse and search every event;
  - see content errors live as you save;
  - check events against a test character, and play any event, forcing a check to succeed or fail;
  - find unreachable events, unused flags and gaps in the timeline.
- **VS Code snippets:** type `event`, `choice` or `check` in a `.md` file and press Tab.

---

## Testing

```bash
npm test
```

The suite covers the engine rules, every birthplace × race × option combination, save migrations, content validation and regression cases. A bot also plays complete lives against the content to catch soft-locks.

---

## Saves

Game state is stored in the browser (IndexedDB) and can be exported or imported as a file from the in-game menu. Saves carry a version number (`SAVE_VERSION` in `src/engine/life.ts`). When the shape of the game state changes, bump the version and add a migration step to `migrateGame` in `src/engine/save.ts`, so older saves keep loading.

---

## Deploying to itch.io

```bash
npm run build
```

Zip the contents of `dist/` and upload it as an HTML5 project. The build uses relative paths and bundles its fonts, so it runs offline and from any folder.

---

## Disclaimer

This is a free, non-commercial fan project. It is not affiliated with or endorsed by Eiichiro Oda, Shueisha, Toei Animation or any other rights holder. *One Piece* and all related names and characters belong to their respective owners. All artwork in this repository, including the world map and the wanted poster, is original and drawn in code.

Fonts: [Pirata One](https://fonts.google.com/specimen/Pirata+One) and [Playfair Display](https://fonts.google.com/specimen/Playfair+Display), used under the SIL Open Font License.
