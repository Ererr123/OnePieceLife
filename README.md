# One Piece Life

A browser life sim with text and choices. You're reincarnated into the One Piece world, knowing the story ahead.

## Commands
```
npm run dev        # local dev server
npm test           # vitest
npm run build      # type-check + bundle to dist/ (zip it for itch.io HTML5)
```

## Layout
```
src/engine/    pure TS game logic (no React): state, events, effects, rng, saves, meta
src/content/   schema.ts (Zod) + events/*.yaml (auto-loaded and validated)
src/store/     Zustand store, persisted to IndexedDB
src/ui/        React screens
src/test/      engine/content tests with fixture events
```

## Adding content
Drop a `.yaml` file into `src/content/events/`. See `example.yaml` for the format.
`npm test` validates every file and has a bot play 50 lives against the real content.

## Saves
Saves are versioned (`SAVE_VERSION` in `src/engine/life.ts`). When the state shape changes,
bump the version and add a step to `migrateGame` in `src/engine/save.ts`.
