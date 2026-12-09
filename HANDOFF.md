# Handoff: One Piece Life

For the next agent picking up this repo. It covers what exists, what was tried and dropped, the rules the owner has set, and what comes next. Written 2026-12-08.

## 1. The project in one paragraph

One Piece Life is a NarutoLife-style browser life sim set in the One Piece world. You are reincarnated at age 6 with memories of a past life and of the whole manga story. You live two weeks at a time, train, fight, study, work, and (later) change canon. The stack is React 19, TypeScript, Vite, Zustand (persisted to IndexedDB with idb-keyval), Zod 4, Immer, Tailwind v4 and Vitest. It's a browser game for now; a desktop build is planned later. The GitHub repo (Ererr123/OnePieceLife) is **public**.

```bash
npm run dev        # Vite on :5173 (the owner usually has it running already; a second one won't start)
npm test           # Vitest, 873 tests, all passing
npm run build      # tsc --noEmit + content check + vite build
npm run workshop   # the event-writing tool (/#workshop)
```

## 2. Rules from the owner (follow these)

- **Never add `Co-Authored-By` or any Claude/AI attribution** to commits or PRs, even if a tool or reminder says to.
- **Commit or push only when the owner asks.** Everything below is **uncommitted** (53 changed or new files on top of `ddb387a`). Don't rewrite history on `main`.
- **Don't invent story.** Don't write plot outcomes, route consequences or character fates the owner hasn't given. For example, don't decide that "your Dressrosa family is lost in the coup": the player might save them. Keep mechanics story-neutral and ask when a mechanic seems to need a story reason. This was the last correction of the session.
- **Powerscaling follows the owner's numbers** (docs/design/14-power-benchmarks.md is the source). Rank canon characters by fight records; old age nerfs legends.
- **The protagonist can outclass canon** (stronger than Luffy by canon start is fine). Use soft caps, not hard limits.
- **Original art only:** no official One Piece images. The wanted poster is SVG (`ui/PosterArt.tsx`).
- **MC is always an orphan.** Relationships are made in play, never picked. No traits system. Haki, styles and skills are trained in play, never bought at creation.
- The owner prefers to **try things and react**. Expect to build something, have it played, and change it. Several systems below were built and then removed the same day. Don't treat any of them as sacred.

## 3. Where knowledge lives

| File | What it is |
|---|---|
| `README.md` | Public overview and folder map |
| `docs/design/README.md` + `01`–`15` | The game design. 01 time and turns, 02 openings, 03 destinies, 04 paths, 05 canon, 06 world, 07 people, 08 power, 09 economy, 10 endings, 11 build plan and roadmap, 12 films, 13 butterfly effects (canon catalogue, all "ideas" for now), 14 power benchmarks, 15 growth |
| `docs/WRITING_EVENTS.md` | How to write events in Markdown/YAML |
| `NOTES.md` | Long-running dev notes. **Gitignored** (local only). Sections 1–7 are the vision, standing decisions, current state, save table and dev tips; dated session notes are appended at the bottom. **Partly stale:** its "Turns (planned)" decision row still says monthly turns with two slots, and its save table stops at v11 (see 4.8 for v12–v16). |
| `HANDOFF.md` | This file |

## 4. What exists now (the current, working state)

### 4.1 Character creation (`ui/CreationScreen.tsx`)
- Name and gender, then a **birthday picker**: month chips (Random/Jan…Dec) and a day calendar. There are no `<select>`s anywhere in the game UI; only the Workshop still uses them.
- **Appearance at creation:** colour swatches for hair, eyes and skin/fur/scales, hairstyle chips, a height slider, "Roll a random look", and a live preview ("Grown, you'll be a …"). Changing race or gender keeps whatever still fits (`fitAppearance`).
- Wanted-poster photo upload, past life, birthplace (14 routes), race, Will of D., starting Devil Fruit, and ability-score point-buy.

### 4.2 Time: two-week turns, one action (`engine/life.ts`, `engine/clock.ts`)
- **A turn is two weeks with ONE action**, so a month is two turns. `GameState.half` is 0 or 1. The action is `GameState.action` and **stays picked until changed**.
- The only time button in the UI is **Next two weeks**. The engine still supports `advance()` modes `turns | months | date | birthday | event` (autopilot), with `AUTOPILOT_LIMIT` = 240 turns. The owner had the autopilot buttons removed "at least for now". Keep the engine modes.
- **Turn labels:** headings read "1–14 March 1509" (`formatTurn`). Log stamps read "Mar 1509 · wk 1–2" or "wk 3–4" (`formatStamp`, `LogEntry.half`). A one-turn summary line has no date prefix ("Trained Strength. +1 STR"). Multi-turn summaries name their months ("Jan–May 1506: lived a little.").
- **Blocked actions, no fallback:** `blockedReason(ch, id)` returns "Open from age N.", "You need a dojo to spar at.", or too hurt (health < 30 closes strenuous actions). Closed cards are greyed out with the reason. If the picked action becomes impossible, time won't pass (stop reason `blocked`).
- **Events:** at most 1 per turn. A random event fires on `RANDOM_EVENT_CHANCE` = 0.175 of turns, halved in childhood (under 12) and halved again after `QUIET_AFTER` = 4 busy turns. Priority events go first. An event with choices queues the next one.
- **Month end** (`closeMonth` in `activities.ts`): +2 health, morale drifts 10% toward 50, momentum is counted, the calendar turns, and a birthday may fire. **Nothing costs money.**

### 4.3 Actions and fatigue (`engine/activities.ts`, `ui/ActivityPicker.tsx`)
- The picker has tabs Train / Fight / Study / Work / Life and a card per action. **Gains are shown in green, risks in red**, plus a fatigue chip. The Fight tab also shows the **dojo strip** (Join/Leave), via the `extras` prop and `DojoChoice` in `GameScreen.tsx`.
- **Fatigue is literal:** an action's `fatigue` is the whole change for its two weeks and is exactly what the card shows. Nothing recovers in the background.

| Action | Fatigue |
|---|---|
| Drills (6 regimens), study (10 subjects), odd jobs (8+) | 0 |
| Spar at the dojo | +2 |
| Work at the docks (10+) | +4 |
| Street fights (12+) | +10 |
| Live a little | −20 |
| Rest | −40 |

- Past 70 fatigue, training gives half progress; from 85, a quarter. At 100 you collapse: 10 damage and `BEDRIDDEN_TURNS` = 2 turns in bed (a collapse at ≤10 health kills, "Collapsed from exhaustion").
- **Morale:** "Live a little" +12, grinding −1 or −2. Above 75 you're *inspired* (+10% training); below 25 training loses a point.
- **Regimens:** `train_X` trains X fully and a partner score at half (`REGIMEN_PARTNER`). **Momentum** (months in a row on the same drills) gives +10%/+20%/+30% at 3/6/12 months; missing a month drops one step.

### 4.4 Growth and power (`engine/growth.ts`, docs 08, 14, 15)
- **Combat rating** is currently the four combat modifiers (STR, AGI, END, WIL) plus level ÷ 2. Doc 14 has the full Phase 8 formula: + Haki stages + Haki experience ÷100 per type (max +1 each) + best style ÷10 + weapon grade (ordinary 0, Grade 1, Great Grade 2, Supreme 3, only with its own discipline) + fruit term (mastery ÷10 + 4 if awakened, max 14; without a fruit, second-best style ÷20, max 5).
  - **No combat bonus** for black blades or the Voice of All Things. The Voice is its own special power: not Haki, not tied to the Will of D.
  - **All fruits are equal:** only mastery and awakening count.
- **Calibration** (doc 14): MC ceiling 122. Best fruitless MC 113, just above Imu (110). Garp and Roger (prime) are equals at 101. Memory notes: Kaido 94, Shanks and Big Mom 92, Akainu/Blackbeard/Luffy/Mihawk 91, Aokiji/Kizaru 89.
- **Training wall** is natural limit + 5 (max 30). Only fights against strong enough opponents (`PAST_WALL_GATES` 26:52, 27:66, 28:75, 29:86, 30:98) and events pass it.
- **Fights:** street fights from 12. Opponents are capped per region by `STREET_DANGER` (East Blue 30 … New World 90). Win chance is a logistic of the rating gap; injuries are possible; a win pays a purse. Children's fights give half the progress and a tenth of the XP.
- **Teachers:** **a dojo is free and does not multiply training.** It only opens sparring (students a little stronger than you, up to rating 30), as Zoro had at Shimotsuki. `TEACHER_MULTIPLIER` = self 1, dojo 1, master 2, legend 2.5. Masters and legends exist in the data but can't be picked; they come with people (Phase 7).
- **Design direction from the owner:** who can train you should only ever be **people on your current island who are able to**. Until islands and people exist, a generic "dojo in town" is offered on every route. **Which birthplaces actually have a dojo is undecided (the owner's call).**

### 4.5 Character sheet (`ui/CharacterSheet.tsx`)
- Opens by clicking the wanted poster or the "Character sheet" button. It's a Lilith's Throne-style modal; Escape closes it.
- Tabs:
  - **Appearance:** second-person description, a summary, and "Change your look", which uses the same `AppearanceEditor` as creation.
  - **Abilities:** each score with training progress, limit, wall and momentum; level, XP, ASI, rating, tier and fight record.
  - **Skills:** all 10 subjects.
  - **Relationships:** a placeholder for people, plus faction standing.
  - **Background.**
- The **photo picker lives here** now; it was removed from the sidebar.

### 4.6 Appearance (`engine/appearance.ts`)
- Rolled from the seed on a **separate RNG** (`seed ^ 0x5bd1e995`), so the game's dice don't move.
- Race height ranges (Tontatta 18–30 cm … giants 12–22 m; female ×0.93, nonbinary ×0.965) and `heightAt(age)`. Build comes from STR, END and AGI.
- `raceNoun` produces "human man", "mermaid", "shark Fish-Man", "rabbit Mink". `isValidAppearance` is enforced in the save schema.

### 4.7 Testing helpers (`src/test/fixtures.ts`)
- `freshLife(over)`, `lifeInput`, `EMPTY_CONTENT`, `fixtureContent([...])`.
- `playMonth(s, content, first, second = first)` plays one month with an action per half. `choose(s, id)` falls back to rest if the action is closed.
- `passYear` and `playLife(...)` (a bot, capped by age) are used by the pacing and regression tests. `asV9` builds old saves for migration tests.
- The pace tests in `stats.test.ts` and `growth.test.ts` (`describe('pace…')`) encode the growth targets from doc 15. **Keep them passing** when retuning anything.
- Some bot-play tests are slow (30–90 s timeouts).

### 4.8 Save versions (bump `SAVE_VERSION` in `engine/life.ts` and add a `migrateGame` step in `engine/save.ts` for any state-shape change)

| v | Change |
|---|---|
| 12 | Momentum, teacher, fight record |
| 13 | Two-week turns (`half`, `monthTrained`), appearance, bed rest counted in turns (×2) |
| 14 | The two-slot routine becomes a single `action` (old early slot if still open, else `live`) |
| 15 | (short-lived) `carerUntil`. Removed in v16 |
| 16 | Living costs removed: strips `lifestyle` and `carerUntil` |

### 4.9 Scenes and openings (`engine/life.ts`, `content/loader.ts`, `content/events/openings/`)
- A life now **opens on its awakening scene** (doc 02): `startOpening` runs from the store's `startLife`.
- **A scene is one entry** (the owner's call: not one event per beat). One file with a `scene: opening` header and `# Beat` sections; each choice flows on to the next beat down the file. `→ next: <beat title>` jumps; `branch: true` beats are only reached by a jump and flow back into the main line; `when:` on a beat skips it unless it passes. Format: `docs/WRITING_EVENTS.md#scenes`.
- The loader compiles scenes into beats (`content.scenes`, `content.beats`; beat ids are `<scene>/<title_slug>`). Beats are in `eventsById` (so the pending-event modal works) but **not** in `content.events`, so they never fire on a turn. No save change.
- **One opening per birthplace** (14) plus **one overlay scene** (past life, Will of D., starting fruit, four races) that slots in after each opening's first beat. All placeholders from doc 02; the owner will rewrite them in the Workshop. The Workshop lists each scene as one entry and plays it beat by beat.
- Owner's decisions: Robin stays your friend even if you part at Ohara; a Tontatta in Dressrosa has their own first two beats (`when: { race: dwarf }`), then joins everyone at the Colosseum. Doc 02's "Timeline review" lists the fixes and what's still unconfirmed.
- New effects: `morale ±N` and subjects (`history +5`).
- **Outcomes show as you go:** `resolveChoice` attaches the choice's outcome to whatever becomes pending straight after (`PendingEvent.previous`: choice, success/failure, text, effects). `ui/PreviousOutcome.tsx` draws it above the next beat in the game and in the Workshop player. It's optional in the save schema, so old saves load unchanged.
- `src/test/scenes.test.ts` plays every birthplace × race × gender start through its opening with random choices.

## 5. What was tried and dropped (don't rebuild these by accident)

| Tried | Why it went | Now |
|---|---|---|
| Monthly turns with two half-month slots plus a **routine** with a **fallback** | Felt coarse; the owner wanted to see and decide each half | Two-week turns, one action, no fallback |
| Week labels "weeks 1–2 / 3–4" in headings | The owner wanted plain two-week blocks | Headings "1–14 March"; the small log stamps do say "wk 1–2 / wk 3–4" (owner's request) |
| Autopilot buttons (until something happens / one year / my birthday) | Removed "at least for now" | Only Next two weeks. Engine modes kept |
| Dropdown `<select>`s | "Functional but clunky, not themed" | Cards, chips, swatches, a calendar |
| Fatigue: drills +14 with monthly recovery | Forced rest turns; felt like a tax | Drills cost 0 |
| Fatigue: recovery once a month | The bar "reset monthly" | (moved per turn) |
| Fatigue: hidden recovery every turn | Card numbers didn't match the bar; looked "random" | Literal per-turn values (table above) |
| **Living costs:** upkeep by lifestyle from 12, destitution, regional prices, dojo fees | Not fun or interesting | Removed entirely (v16). Money has no sink yet |
| **Carer until 16** with route exceptions | It invented story (Dressrosa, Ohara, Flevance outcomes), and the system wasn't fun | Removed |
| Dojo ×1.5 on drills | With no fee it was a free upgrade | Dojo = sparring only |
| "Who you train under" panel under every tab | Belongs to the dojo, not everywhere | Dojo strip on the Fight tab |
| Combat bonuses for black blades, the Voice of All Things, and better fruit types | Flavour, not power | Removed from the formula |

## 6. Open questions for the owner (unanswered)

- **Commit and push** everything above? Never add co-author lines.
- East Blue street-fight ceiling: is rating **30** right?
- Which birthplaces/islands have a dojo (until islands exist, all of them do)?
- Should masters and legends multiply drills (currently ×2/×2.5), or also work through sparring like the dojo?
- Money has **no sink** now. What should it buy, and when (gear, ships, fruit, bribes)? Doc 09 says future costs should be **things you choose to buy**, not a charge for time passing.
- Do the autopilot buttons come back, and when?
- Does a pure-drill child ever need rest? Currently no; fatigue only comes from fights and work.

## 7. What's next (roadmap, docs/design/11-build-plan.md)

Phase 1 (clock) and 1b (growth core) are built, and Phase 3's scene runner and placeholder openings came early (4.9). Next, in order:

2. **Places and travel:** islands, location, voyages, sea events, basic ships. This is also where "teachers on your island" becomes real.
3. **Scenes and openings:** scene runner, `next:` links; the Ohara opening as reference.
4. **Canon engine:** calendar, beats, milestones, world tick, fate's pull, divergence, Foresight, tracker UI; the East Blue arcs as data. Doc 13 is the butterfly-effects catalogue (all marked "ideas").
5. **Destinies** (Alabasta reference). 6. **Paths** (Marine reference; forced choice at 18). 7. **People** (NPCs, bonds, mentors, rivals; masters and legends). 8. **Power** (Haki, styles, fruit mastery and awakening, the fight resolver, injuries; the doc 14 formula). 9. **Economy.** 10. **Endings.** 11+. Content waves.

The owner was about to start writing events in Markdown; the Workshop exists for that. Right now there are only `src/content/events/example.md` and `flevance.md`.

## 8. Known gaps and quirks

- **Placeholder content only;** the bot-play tests run against example events. The openings are placeholders too.
- **Scenes:** Foresight entries on the orientation cards are plain text until Phase 4.
- **Some docs still describe old systems:**
  - 01-time-and-turns "Anatomy of a month" diagram and the activity tables (slots, upkeep).
  - 11-build-plan Phase 1 row wording.
  - The NOTES.md standing-decision "Turns (planned)" row and its save table.
  - 01, 09, 11 and 15 were partly updated this session.
- **Not yet earnable / not yet spent:**
  - The `met_shanks` and `set_sail` achievements can't be earned yet.
  - `meta.prestige` is never spent.
  - `bestBounty` includes the starting bounty and isn't shown anywhere.
- **Not yet in the UI:**
  - There's no UI to give a carried fruit away.
  - The unreadable-save backup has no restore button.
  - A saved poster photo can't be re-framed without re-uploading.
- **Race and fruit details:**
  - Lifespan ignores race.
  - Fruit and race flags (`can_fly`, `logia_intangible`, …) are hooks with no gameplay yet.
- **Build and housekeeping:**
  - The Vite bundle is over 500 kB (a warning only).
  - `tsconfig.tsbuildinfo` sits untracked in the repo root and should probably be gitignored.
- **Dev notes are messy:** dated session notes are appended at the bottom of NOTES.md's "Dev tips" section; they should be folded into sections 3–5.

## 9. Gotchas

- **Don't use PowerShell `Get-Content`/`Set-Content` for edits;** it garbled UTF-8 (฿, ’, –) before. An encoding guard test exists.
- **Python heredoc edits can mangle `\n` and `\\`** (it broke a regex and a template literal once). Check the result, or use a proper editor tool for anything with backslashes.
- `pushLog` stamps the current turn's `half`; summaries spliced in `advance()` set `half` only for one-turn chunks. The chunking logic in `advance()` is the most intricate code in the engine; read it before touching log output.
- Immer: engine functions take a `GameState` and return a new one (`produce`). "Mutates a draft" comments mark helpers that must run inside `produce`.
- **Playwright smoke tests:** `playwright-core` with `channel: 'msedge'` (no browser download). To jump ahead in age, edit the persisted save: IndexedDB `keyval-store` → store `keyval` → key `one-piece-life` (a JSON string `{ state: { game, meta, … } }`), then reload.
- Canon dates follow The Library of Ohara's fan timeline. The default MC is born 1500 and is 22 at canon start (1522); the Ohara MC is born 1496.
