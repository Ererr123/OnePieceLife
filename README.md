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
- **D&D-style progression**: 1–30 ability scores with modifiers, d20 checks with advantage and disadvantage, XP and levels, and training that slows down past your natural limits but never stops.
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
| `npm test` | Run the test suite once (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Type-check and bundle to `dist/` |
| `npm run preview` | Serve the production build locally |

---

## Project structure

```
src/
├── engine/      Pure TypeScript game logic, no React
│   ├── life.ts         New lives, ageing, actions, event resolution
│   ├── stats.ts        Ability scores, point-buy, training, XP, d20 checks
│   ├── effects.ts      Applying effect blocks to the game state
│   ├── conditions.ts   Evaluating event conditions
│   ├── save.ts         Save migration, validation, import/export
│   ├── meta.ts         Achievements and prestige
│   ├── timeline.ts     Canon dates the content is anchored to
│   └── rng.ts          Seeded random numbers (stored in the save)
├── content/     Game data
│   ├── birthplaces.ts, races.ts, devilFruits.ts, pastLives.ts, willOfD.ts
│   ├── schema.ts       Zod schemas for event files
│   └── events/*.yaml   Events, loaded and validated automatically
├── store/       Zustand store, persisted to IndexedDB
├── ui/          React screens and components
└── test/        Vitest suites and fixtures
```

The engine is deliberately free of UI code, so it can be tested in isolation and reused when the game is ported to desktop.

---

## Writing events

Events live in YAML files under `src/content/events/`. Every file in that folder is loaded and validated against the schema in `src/content/schema.ts`. A typo or an unknown id fails the test suite rather than the game.

```yaml
- id: arlong_park_rumor
  title: Rumors from Cocoyasi
  tone: story
  once: true
  conditions:
    year: { min: 1520 }
    region: [east_blue]
  text: Sailors talk about a fish-man who rules a village with an iron fist.
  choices:
    - text: Sail there and confront him
      check:
        stat: strength
        dc: 18
        advantage: { devilFruit: [titanoboa] }
        success:
          text: The Sawtooth falls.
          effects: { xp: 200, bounty: 5000000, worldFlags: { changed_arlong_park: true } }
        failure:
          text: You barely escape with your life.
          effects: { health: -40 }
    - text: Leave it to the Straw Hats
      result:
        text: Canon holds, for now.
```

- **Conditions** can check age, year, region, birthplace, race, gender, stats, flags, bounty, berries, Devil Fruit and more.
- **Checks** roll d20 + modifier against a DC. Use 10 for easy, 15 for medium, 20 for hard and 25 for very hard.
- **Canon changes:** world flags starting with `changed_` count as changes to canon and award bonus prestige.

See `src/content/events/example.yaml` for a minimal reference.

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
