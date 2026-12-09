# 11 · Build plan

This document turns the design in documents `01`–`10` into engineering work. Phase 1 (clock) and Phase 1b (growth core) are built; Phases 2–9 extend the engine from there. It follows the project's existing approach: **build each system as a skeleton first, prove it with fixture-based tests, then fill in content.**

## Where the engine is today

| Area | Today | Files |
|---|---|---|
| Time | One turn = two weeks, one action (two a month), autopilot (engine only for now), birthdays, fatigue/morale (no living costs) | `engine/life.ts`, `engine/clock.ts`, `engine/activities.ts` |
| Character | Stats (1–30), training, XP, level, ASIs, health, berries, bounty, 3 reputations, fruit, flags, lifespan, portrait | `engine/types.ts`, `engine/stats.ts` |
| Content | Markdown events (YAML header, choices, checks, `→` effects), Zod schema, strict loader, birthplaces, races, past lives, fruits | `content/*` |
| Conditions | age, year, region, birthplace, race, gender, Will of D., stats, bounty, berries, flags, world flags, fruit | `content/schema.ts`, `engine/conditions.ts` |
| Effects | stats, health, morale, subjects, berries, bounty, reputation, flags, world flags, XP, fruit, death | `engine/effects.ts` |
| Scenes | One file entry per scene (`scene: opening` or `overlay`), `# Beat` sections that flow in order, `when:` and `branch:` on beats, `next: <beat title>` to jump; all 14 openings and the overlays as placeholders | `engine/life.ts` (`startOpening`), `content/events/openings/` |
| Tools | Event Workshop at `/#workshop` (browse, test character, play, coverage) | `src/workshop/` |
| Save | Version 16, Zustand persist into IndexedDB, migrations | `engine/save.ts` |

Everything in this plan **extends** these. Nothing gets thrown away.

## New state (summary)

```ts
interface GameState {
  // existing: version, rngState, character, worldFlags, log, pendingEvent, eventHistory
  date: { year: number; month: number };          // replaces `year`
  action: ActivityId;                              // replaces `actionsLeft`: the one action each two-week turn plays (built in Phase 1, see below)
  eventQueue: EventId[]; eventStreak: number;      // events waiting behind a choice; the quiet-months rule
  canon: Record<MilestoneId, MilestoneState>;      // 05
  quests: Record<QuestId, QuestState>;             // 03 destinies (and later, other quests)
  npcs: Record<NpcId, NpcState>;                   // 07
  voyage: Voyage | null;                           // 06
  scene: SceneState | null;                        // a running scene (chain of events)
}

interface Character {
  // existing fields, plus:
  birthMonth: number;
  location: IslandId;                              // region derives from it
  path: PathId | null;
  affinity: Record<PathId, number>;
  rank: string | null;
  subjects: Record<SubjectId, number>;
  haki: { observation: Stage; armament: Stage; conquerors: Stage; progress: … };
  conquerorsTrait: boolean;                        // hidden
  styles: Record<StyleId, number>;
  fruitMastery: number; fruitAwakened: boolean;
  fatigue: number; morale: number; injuries: Injury[];
  fame: number;
  reputation: Record<Faction, number>;             // widened faction list (09)
  ship: Ship | null; crew: NpcId[];
  businesses: Business[];
  foresight: { notebook: boolean; faded: MilestoneId[] };
  endingsBanked: EndingId[]; retired: boolean;
}
```

## Content types

All content stays as Markdown with a YAML header (the format writers already know), validated by Zod, strictly loaded, and checked by the build. New content types each get a folder:

| Folder | Content | Doc |
|---|---|---|
| `content/events/` | Events (existing), now with more conditions and effects | — |
| `content/scenes/` | Openings and arc climaxes: chains of events with no time passing | [02](02-openings.md) |
| `content/canon/` | `calendar.ts` (the stretched arc dates), plus beats and milestones per arc | [05](05-canon.md) |
| `content/destinies/` | Destinies (quests) with stages | [03](03-destinies.md) |
| `content/paths/` | Path definitions: ranks, activities, Crossroads, transfers | [04](04-paths.md) |
| `content/npcs/` | NPC files: whereabouts, fate, teaches, recruit rules | [07](07-people.md) |
| `content/islands.ts` | Islands, regions, services, routes | [06](06-world.md) |
| `content/styles.ts`, `content/haki.ts` | Fighting styles and Haki stages | [08](08-power.md) |
| `content/endings/` | Endings and epilogue templates | [10](10-endings.md) |
| `content/films/` | Film arcs: beats, milestones, scenes and film NPCs, all tagged `film` so the setting can switch them off | [12](12-films.md) |

### Schema additions

**Conditions** (all optional, like today):

```yaml
date: 1522-02..1522-06        # game date range (year-month)
month: 3                      # a calendar month (seasonal events)
location: [alubarna, nanohana]
atSea: true
path: [marine]
rank: { min: captain }
quest: { alabasta: { stage: 2..3 } }
milestone: { crocodile_defeated: pending }
npc: { nico_robin: { bond: 30+, met: true, alive: true } }
powerTier: 4+
haki: { observation: read }
style: { black_leg: 50+ }
subject: { medicine: 40+ }
fame: 30+
netWorth: 1000000000+
foresight: certain            # the knowledge-check reliability gate
```

**Effects** (new, alongside the existing `→` shorthand):

```
→ move: alubarna
→ voyage: water_7
→ quest: alabasta 3
→ milestone: crocodile_defeated altered
→ bond: nico_robin +10
→ meet: kohza
→ affinity: marine +5
→ commit: marine
→ rank: ensign
→ subject: medicine +5
→ haki: observation +10
→ style: black_leg +5
→ fight: crocodile battle
→ injure: burn 2
→ fame +5
→ scene: ohara_refugee_ship
```

**Event triggers** (new header field):

```yaml
trigger: random        # default: the monthly random pool
trigger: activity:explore   # fires while doing this activity
trigger: arrival       # fires on arriving at its location
trigger: beat          # a canon beat (fires on its date)
```

### Scenes

A scene is one file entry: a header with `scene:`, then a `# Beat` section per beat. Choices flow on to the next beat down the file; `→ next: <beat title>` jumps, `branch: true` beats are only reached by a jump, and `when:` on a beat skips it unless it passes. The full format, with the Ohara opening as the example, is in [Writing events](../WRITING_EVENTS.md#scenes).

**Overlays** are a `scene: overlay` file whose beats (each with its own `when:`) slot into every opening right after its first beat, so race, past-life, Will of D. and fruit beats need no edits to the birthplace scenes.

### Destinies and quests

```markdown
---
id: alabasta
title: The Sand and the Rain
kind: destiny
birthplace: [alabasta]
---
## Stage 1: The hero of the desert
window: 1506-01..1515-12
goal: Collect clues about Rain Dinners and Baroque Works.
complete-when: { flags: { baroque_works_suspected: true } }

## Stage 2: Dance Powder
window: 1519-01..1520-06
deadline: nanohana_incident
…
```

Stage events are normal events with `quest: { alabasta: { stage: 2 } }` conditions.

### Canon beats

```markdown
---
id: beat_operation_utopia
title: Operation Utopia
beat: alabasta_climax          # its date comes from calendar.ts
location: [alubarna]
requires: { milestone: { crocodile_free: as_canon } }
---
## If you are here
→ scene: alabasta_climax

## Off-screen, heroes present
→ milestone: crocodile_defeated as_canon
→ milestone: alabasta_saved as_canon

## Off-screen, heroes absent
→ milestone: crocodile_defeated broken
→ milestone: alabasta_saved broken
→ world: alabasta_ruled_by_crocodile
```

"Heroes present" is a check the canon engine provides: whether the Straw Hats (or whoever fills the hero slot) are on track for this arc.

## Canon engine

- **`calendar.ts`:** arc ids → game date ranges (the table in [01](01-time-and-turns.md#stretched-arcs-game-dates)). Retuning the calendar is a one-file change.
- **Milestone registry:** id, arc, weight, disruption per state, dependencies, recovery beats, keystone flag.
- **World tick:** each month, fire beats due; resolve off-screen ones; apply dependency rules; apply fate's pull.
- **Hero tracker:** the Straw Hats' state as derived values (Luffy alive and sailing, crew members joined), plus the hero slot.
- **Fidelity and divergence:** pure functions of milestone state, so the tracker UI and the score use the same code.
- **Foresight:** derived from upcoming beats + milestone state + the notebook.
- **Test:** a *canon-only simulation*: start a fixture life that never intervenes, run month by month to the end of Act II, and assert every milestone resolves *as canon*. This is the guard against canon data errors.

## Workshop additions

| Tab | What it shows |
|---|---|
| **Calendar** | Every arc and beat on a month grid, with the backstory constants and the stretched arcs side by side |
| **Canon** | Every milestone: weight, dependencies, recovery beats; a graph view of the dependency chains; the "run canon alone" check |
| **Destinies** | Each destiny's stages as a flow chart, with the events attached to each stage and any stage with no events flagged |
| **NPCs** | Each NPC's whereabouts on a timeline; fates; who can teach what |
| **Scenes** | Each scene as a graph of beats; broken `next:` links flagged |
| **Test character** (existing) | Gains a date picker, location, path, quest stage and milestone overrides |

## Save migration (v9 → v10)

- `year` → `date: { year, month: birthMonth }`. Birth month for old saves: rolled from the save's RNG.
- `actionsLeft` → the default routine.
- Training progress × 4 (`TRAINING_SCALE`: thresholds grew with 24 slots a year instead of 3 actions), so no progress is lost.
- `region` → `location` (the birthplace's main island, or the closest one to the region).
- `reputation` keys carried over; new factions start at 0.
- `changed_*` world flags → matching milestones set to *altered*, where a mapping exists; unknown flags kept as-is.
- New fields get defaults.
- `eventHistory` entries (year only) → `{ year, month: 1 }`.

## Roadmap

**Phase 1 (clock, now save v16) and Phase 1b (growth core, v12) are built.** Where the current build differs from the early plan above:

- **No separate `slots`.** You pick one action and it stays picked; you change it whenever you like.
- **Two-week turns (save v13, 2026-12-08).** Each turn runs one action, so a month is still two. Events can fire in either turn (one at most); momentum and a little healing close the month. The character sheet (click the wanted poster) shows appearance, every score, skills, relationships and background, and is where you change your photo.
- **One action, no fallback (save v14, 2026-12-08).** A closed action is greyed out with its reason and holds time; tiredness only cuts the gain. Only *Next two weeks* is on screen; the autopilot modes wait in the engine. Activities, birthdays and appearance are picked with themed cards, chips and swatches instead of dropdowns, and you choose your look at creation.
- **`location` waits for Phase 2** (Places and travel).
- **Activities so far:** train (6 stats), study (10 subjects, no teacher needed yet), odd jobs (8+), dock work (10+), live, rest. Explore and socialize come with islands and people.
- **Events with choices queue:** if two events fire and the first asks a question, the second waits until it's answered.
- **Scenes and openings came before Phase 2 (2026-12-08).** The scene runner from Phase 3 is built: a scene is one entry whose beats flow down the file, with `next:` for branches that rejoin, overlays slotted in after an opening's first beat, and an opening that plays when a life begins, with no time passing. Every birthplace has a placeholder opening, checked against the calendar ([02](02-openings.md#timeline-review-2026-12-08)), to be rewritten in the Workshop. There's no separate `scene` state: a scene runs on the existing pending event and event queue, so no save change was needed. The Workshop lists each scene as one entry and plays it beat by beat. Not built yet: the orientation card's Foresight entries (plain text until Phase 4).
- **No living costs (save v16, 2026-12-08).** Upkeep, lifestyles and dojo fees were removed as not fun ([09](09-economy.md#no-living-costs-decided-2026-12-08)).

Each phase ends with working, tested code and a playable build. Content beyond a single reference example per phase waits until its systems are proven.

| Phase | Builds | Reference content | Tests |
|---|---|---|---|
| **1. Clock** *(built)* | Two-week turns, single action (no fallback), birthdays, fatigue and morale, autopilot (engine), v10–v16 migrations | Existing events keep working | Clock and birthday rollover; autopilot stop rules; migrations |
| **1b. Growth core** *(built)* | Training regimens, momentum, teachers (dojos), fight growth (opponent factor), street fights, `progress` effects, save v12 ([15](15-growth.md#build-order)) | One dojo per region; generated street-fight opponents | The pace table in 15 as fixtures |
| **2. Places and travel** | Islands, location, voyages, sea events, ships (basic) | ~20 islands (the birthplaces, East Blue, Paradise's main route) | Route rules (Log Pose, Red Line, Calm Belt); voyage durations |
| **3. Scenes and openings** *(runner built; openings are placeholders)* | Scene runner, `next:` links, overlays, orientation card | **The Ohara opening**, complete | Scene graph validation; overlay insertion |
| **4. Canon engine** | Calendar, beats, milestones, world tick, dependencies, fate's pull, divergence, Foresight, tracker UI | **East Blue** arcs as data | Canon-only simulation; dependency propagation; fidelity maths |
| **5. Destinies** | Quest schema, stages, windows and deadlines, the destiny journal | **Alabasta** destiny, complete | Stage progression; deadline expiry; outcome milestones |
| **6. Paths** | Affinity, Crossroads, commit, transfers, ranks, path activities, salaries | **Marine** path, complete | Commit locks; transfer rules; forced Crossroads at 18 |
| **7. People** | NPC model, bonds, meeting, mentors, whereabouts, deaths, recruits, rivals | ~20 core NPCs | Whereabouts lookup; bond tiers; canon death milestones |
| **8. Power** | Power tiers, Haki, styles, fruit mastery and awakening, fruit rebirth, the fight resolver, injuries | A handful of styles; Crocodile as the reference boss | Deterministic fight fixtures; matchup rules |
| **9. Economy** | Jobs, businesses, net worth, widened factions, fame, bounty review, "Only Alive" posters | | Business profits; bounty review |
| **10. Endings** | Retirement flow, endings, epilogue generator, scoring and prestige | All eight path endings, written briefly | Ending conditions; epilogue assembly |
| **11+. Content waves** | No new systems; writing | See the budget below | Content checks run on the build, as now |

### Content budget (rough sizes for the full game)

| Content | Count | Notes |
|---|---|---|
| Openings | 14 scenes × 4–6 beats | Plus ~12 race/past-life/Will of D./fruit overlays |
| Destinies | 14 × 4–6 stages, ~3–6 events per stage | ~300 events |
| Paths | 8 paths × ranks + ~30–50 events each | ~300 events |
| Canon | ~45 arcs, ~200 milestones, ~150 beats, plus scenes for arcs the player can be part of | The biggest single block |
| NPCs | ~80 canon NPCs with whereabouts and fates; generated name lists | |
| Islands | ~70 | Each with a few location events |
| Random events | 300+ to start | Childhood, youth, adult, at sea, per region |
| Endings | ~25 | With epilogue templates |

Content is where you'll spend most of your writing. The Workshop's new tabs are what keep it manageable at this scale.

## Risks

| Risk | Mitigation |
|---|---|
| **Monthly turns feel slow** | Autopilot from Phase 1; life phases with fewer childhood events; quiet months |
| **Canon data errors** (a beat out of order, a broken dependency) | The canon-only simulation test; the Workshop's Canon tab |
| **Combinatorial explosion** (every change affecting everything) | Dependencies only for important chains; everything else falls back to *as canon*; absent-hero outcomes are one table, not a tree |
| **The manga keeps going** | Final Saga content is tagged *tentative* and kept separate; the calendar is one data file |
| **Scope** | Each phase is playable on its own; content can ship in waves |
| **Save compatibility** | Versioned migrations with v9 fixtures in the tests, as now |
