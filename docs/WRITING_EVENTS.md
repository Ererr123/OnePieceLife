# Writing Events

Events are Markdown files in `src/content/events/`. You write the story as plain prose. A short header at the top of each event holds the logic: when it can happen and what it changes.

- **Where:** any `.md` file in `src/content/events/`, including subfolders. Organise them however you like, for example one file per arc (`flevance.md`) or a folder per sea (`east_blue/`).
- **Not loaded:** `README.md`, and any file starting with `_`, like `_ideas.md`. Use these for drafts and notes.
- **Testing:** run `npm run workshop` to open the [Event Workshop](#the-event-workshop). It updates every time you save.

---

## A complete example

```markdown
---
id: arlong_park_rumor
title: Rumors from Cocoyasi
tone: story
once: true
when: { year: 1520+, region: east_blue }
---
Sailors in the tavern talk about a fish-man who rules a village with an iron fist.
They say he collects tribute, and kills anyone who can't pay.

## Sail there and confront him
check: strength DC 18
advantage: { devilFruit: titanoboa }

### Success
The Sawtooth falls. Cocoyasi is free years early.
→ xp +200, bounty +5,000,000, world: changed_arlong_park

### Failure
You barely escape with your life.
→ health -40

## Leave it to the Straw Hats
Canon holds, for now.
```

A file can hold as many events as you like. Each one starts with its own `---` header. Anything above the first header is ignored, so you can put a title or notes there. `<!-- comments -->` are ignored anywhere.

---

## The header

The header is the part between the two `---` lines.

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique name in `snake_case` (lowercase, digits, `_`). Never change it once players have saves, because the game remembers events by id. |
| `title` | yes | Shown at the top of the event. |
| `when` | | Conditions: when the event can happen (see [Conditions](#conditions)). Leave it out for "any time". |
| `tone` | | `story`, `good`, `bad` or `normal`. Story events get a gold border. |
| `priority` | | `true` makes it a story beat: when eligible, it fires that turn, ahead of any random event. |
| `once` | | `true` means it happens at most once per life. |
| `cooldown` | | Minimum years between repeats (repeating events wait at least 1 year, i.e. 12 months, anyway). |
| `weight` | | How likely a random event is compared with others (default 10). Ignored for priority events. |

**How events are picked:** a turn is two weeks, and a turn shows at most one event (so two a month). Eligible priority events go first (if more are eligible, the rest wait for the next turn). Otherwise a random eligible event fires in about 17.5% of turns (about a third of months), chosen by weight. That chance is halved in childhood (under 12) and halved again after four busy turns in a row, so the feed stays calm. Date conditions and cooldowns still count in months.

---

## The text

Everything after the header and before the first `##` is the event text.

- **Paragraphs:** line breaks inside a paragraph become spaces, so you can wrap lines however you like. A blank line starts a new paragraph.
- **Formatting:** Markdown formatting such as `*italics*` isn't rendered (yet), so it would show up literally.
- **Events without choices:** an event with no `##` choices just happens. Put its effects on a `→` line after the text:

```markdown
---
id: lucky_coin
title: A Lucky Find
weight: 5
---
You find a coin purse washed up on the beach.
→ berries +500
```

---

## Choices

Each `## heading` is a choice; the heading is the button text. Below it, write what happens and the effects.

```markdown
## Buy him a drink
He laughs and tells you about the Grand Line.
→ charisma +1, flag: met_old_pirate
```

**Hidden choices:** a `requires:` line hides the choice unless the character meets the conditions. It uses the same format as `when`:

```markdown
## Pay off the debt
requires: { berries: 10000+ }
You hand over the money.
→ berries -10,000, !flag: in_debt
```

If every choice of an event is hidden for a character, the event won't fire for them, so nobody gets stuck.

### Checks (dice rolls)

A `check:` line makes the choice a d20 roll: d20 + the stat's modifier against a DC. Write the two outcomes under `### Success` and `### Failure`:

```markdown
## Climb the cliff
check: agility DC 15

### Success
You haul yourself over the top.
→ xp +20

### Failure
You slip halfway up.
→ health -15
```

**How hard is a DC?**

| DC | Difficulty | Ordinary person (score 10) | Talented (16) | Peak human (20) |
|---|---|---|---|---|
| 5 | Very easy | 80% | 95% | 95% |
| 10 | Easy | 55% | 70% | 80% |
| 15 | Medium | 30% | 45% | 55% |
| 20 | Hard | 5% | 20% | 30% |
| 25 | Very hard | 5% | 5% | 5% |
| 30 | Nearly impossible | 5% | 5% | 5% |

A natural 20 always succeeds and a natural 1 always fails, so nothing is ever 0% or 100%. Scores go up to 30, so DC 25–30 is for characters far beyond normal humans. Training and level-up points stop at 25 for a human (the natural limit + 5), so only **fights against stronger opponents and events** reach 26–30: a stat reward of `strength +1` is a big deal for a strong character. A point costs far more past the natural limit (about 200 progress at 25), so `strength progress +40` is a solid lesson for a child and a nudge for a monster. Like any event effect, progress can go past the wall.

**Advantage and disadvantage:** roll twice and keep the better or the worse roll. The condition uses the `when` format:

```markdown
check: strength DC 20
advantage: { devilFruit: titanoboa }
disadvantage: { flags: injured }
```

Characters can also have permanent advantage from flags named `advantage_<stat>`, such as the Will of D.'s `advantage_willpower`. Having both advantage and disadvantage cancels them out.

Stat names can be shortened: `str`, `agi`, `end`, `int`, `cha`, `wil`.

---

## Conditions

`when:` (and `requires:`, `advantage:`, `disadvantage:`) use `{ key: value, key: value }`. Everything listed must be true.

| Condition | Examples | Meaning |
|---|---|---|
| `year` | `1520`, `1520+`, `1518-1522`, `<=1519` | The in-game year |
| `date` | `1522-02`, `1522-02+`, `1522-02 to 1523-10`, `"<=1523-10"` | A calendar window by month (`YYYY-MM`, inclusive). Quote the `<=` form. |
| `month` | `12`, `[12, 1, 2]` | Only in these months (1 = January), e.g. a winter festival |
| `age` | `7-12`, `30+` | The character's age |
| `birthplace` | `flevance`, `[ohara, flevance]` | Where they were born |
| `region` | `east_blue`, `[paradise, new_world]` | Where they are (currently always their home region) |
| `race` | `mink`, `[fishman, merfolk]` | Their race |
| `gender` | `female` | `male`, `female` or `nonbinary` |
| `pastLife` | `soldier`, `[student, teacher]` | Who they were before |
| `willOfD` | `true` / `false` | Carries the Will of D. (or doesn't) |
| `stats` | `{ strength: 15+, intellect: <=8 }` | Ability scores |
| `bounty` | `1000000+` | Bounty in berries |
| `berries` | `500+` | Money |
| `hasDevilFruit` | `true` / `false` | Has eaten a fruit |
| `devilFruit` | `bari_bari`, `[un_un, kyubi]` | Has eaten this fruit |
| `fruitType` | `logia`, `[zoan, ancient_zoan]` | Their fruit's type |
| `holdsFruit` | `true` / `false` | Carries an uneaten fruit |
| `flags` | `met_shanks`, `[a, b]`, `{ debt: 3 }` | Has these flags (see [Flags](#flags)) |
| `notFlags` | `cured`, `[a, b]` | Doesn't have these flags |
| `worldFlags` | `changed_arlong_park` | The world has these flags |
| `notWorldFlags` | `[x, y]` | The world doesn't have these flags |

> **Watch out for commas:** inside `{ … }` a comma separates conditions, so write big numbers without commas: `{ bounty: 1000000+ }`, not `1,000,000+`. Effects lines (`→`) are fine with commas.

---

## Effects

Effects go on a line starting with `→` (or `->`), separated by commas. You can use several `→` lines, and they add up.

| Effect | Example |
|---|---|
| Stats | `strength +1`, `int -2` |
| Training progress | `strength progress +40` (toward the next point; meaningful at any score) |
| Health (0–100) | `health -20` |
| Morale (0–100) | `morale +10` |
| Study subjects (0–100) | `history +5`, `sea_lore +3` (any [subject id](#ids-you-can-use)) |
| Experience | `xp +50` (levels up and grants ability score improvements) |
| Money | `berries +1,000` or `฿ +1,000` |
| Bounty | `bounty +5,000,000` |
| Reputation (−100 to 100) | `marines rep -10`, `pirates rep +5`, `revolutionaries rep +5` |
| Set a flag | `flag: met_shanks`, `flag: debt = 3`, `flag: rank = captain` |
| Clear a flag | `!flag: hiding` |
| World flags | `world: changed_arlong_park`, `!world: rumor_spreading` |
| Get a Devil Fruit | `fruit: bari_bari` (eaten if they have none, carried if they already have one) |
| Carry a fruit uneaten | `hold fruit: un_un` |
| Give away a carried fruit | `give away fruit` |
| Death | `death: Drowned off Reverse Mountain` (put it last; the rest of the line is the cause) |
| Jump to a beat (scenes only) | `next: In the Water` (a beat title; put it last; see [Scenes](#scenes)) |

The full YAML form also works if you need it: `effects: { stats: { strength: 1 }, flags: { met: true } }`.

---

## Flags

Flags are how events remember things and lead into each other.

- **Character flags** (`flag:`) belong to this life: `met_shanks`, `owes_buggy`, `knows_haki`.
- **World flags** (`world:`) describe the world: who's alive, what happened. Names starting with `changed_` mean **you changed canon**. They give the player bonus prestige at the end of the life, and they're how later events know the story went differently.

**A chain of events:**

```markdown
---
id: meet_shanks
title: A Red-Haired Pirate
once: true
when: { year: 1510-1512, birthplace: loguetown }
---
...
## Ask to join his crew
He laughs and ruffles your hair.
→ flag: met_shanks

---
id: shanks_returns
title: Shanks Remembers You
once: true
when: { year: 1520+, flags: met_shanks }
---
...
```

**Flags set at character creation** can be used in conditions straight away:

- **Birthplaces:** `amber_lead_syndrome` (Flevance), `poneglyph_reading` and `robin_ally` (Ohara), `world_noble` (Mary Geoise), `samurai_training` (Wano)…
- **Races:** `breathes_underwater`, `mink_leap`…
- **Will of D.:** `will_of_d`, `conquerors_haki_aptitude`.
- **Past lives:** `past_life_<id>`, such as `past_life_soldier`.
- **Devil Fruits:** each fruit's own flags, plus `cannot_swim`.

The Workshop's test character shows every flag a character starts with.

---

## Ids you can use

| Kind | Ids |
|---|---|
| Birthplaces | `loguetown`, `baterilla`, `flevance`, `ohara`, `alabasta`, `water_7`, `skypiea`, `amazon_lily`, `fishman_island`, `mary_geoise`, `dressrosa`, `elbaf`, `zou`, `wano` |
| Regions | `east_blue`, `west_blue`, `north_blue`, `south_blue`, `paradise`, `new_world`, `sky_island`, `calm_belt`, `red_line`, `fishman_island` |
| Races | `human`, `fishman`, `merfolk`, `mink`, `dwarf`, `skypiean`, `giant`, `buccaneer`, `oni`, `lunarian`, `three_eye`, `celestial_dragon` |
| Past lives | `unemployed`, `office_worker`, `student`, `musician`, `teacher`, `writer`, `chef`, `construction_worker`, `soldier`, `athlete`, `aristocrat`, `maid_butler` |
| Devil Fruits | `bari_bari`, `un_un`, `pasa_pasa`, `box_jellyfish`, `titanoboa`, `kyubi` |
| Fruit types | `paramecia`, `special_paramecia`, `logia`, `zoan`, `ancient_zoan`, `mythical_zoan` |
| Stats | `strength`, `agility`, `endurance`, `intellect`, `charisma`, `willpower` |
| Factions | `marines`, `pirates`, `revolutionaries` |
| Subjects | `navigation`, `medicine`, `shipwrighting`, `cooking`, `history`, `engineering`, `cartography`, `music`, `law`, `sea_lore` |

A misspelled id is reported as an error, so you'll know straight away.

---

## Scenes

A **scene** is a chain of beats played back to back with no time passing, written as **one file entry**: one header, then a `# heading` for each beat. The openings at age six are scenes, one per birthplace.

```markdown
---
id: opening_ohara
title: Ohara, 1502
scene: opening
tone: story
when: { birthplace: ohara }
---

# Smoke
You wake on a library floor, choking.

## Run for the door

## Grab the nearest book
→ history +5, flag: ohara_book_saved

# The Girl
when: { race: human }
Outside, a dark-haired girl grabs your wrist.

## Go with her

## Try to board the ship
check: agility DC 25
### Success
You make it.
### Failure
→ next: In the Water

# In the Water
branch: true
The ship goes down with you on it.

## Swim
→ health -40

# Adrift
Kuzan lets a small boat drift free.

## Begin
```

- **The header:** `scene: opening` (plays when a life begins, if `when` passes) or `scene: overlay` (see below). `id`, `title`, `tone` and `when` work as for events.
- **Beats:** each `# Beat title` starts a beat: its text, then `##` choices exactly like an event's. Every beat needs at least one choice; the last beat usually has a single `## Begin`.
- **The flow:** after a choice, the scene moves on to the **next beat down the file**. You only write `→ next: Beat title` to jump somewhere else. It takes the beat's title and the rest of the line, so put it last.
- **`when:`** on the line under a beat's title: the beat plays only if it passes; otherwise the flow skips it. Use it for variations, like the Tontatta's own start in Dressrosa or Alabasta's January beat.
- **`branch: true`:** the normal flow passes this beat by; only a `next:` leads into it. When it's done, the flow carries on to the next beat below it, so a branch rejoins the main line by itself.
- **Seeing what happened:** the next beat opens with a box showing the choice just made, its outcome text, whether a check passed or failed, and its effects. The last beat's outcome goes to the life log, like an event's.
- **Overlays:** a `scene: overlay` file's beats slot into **every** opening, right after its first beat. Each beat whose `when` passes plays once, in the order written (past life, Will of D., starting fruit, race). Overlay beats can't use `next:`.
- **Checked for you:** a `next:` that matches no beat title, a `branch` nothing leads to, two beats with the same title, a beat with no choices, and a `next:` in an ordinary event are all errors.
- **In the Workshop** a scene is one entry: you see every beat in order, where each choice leads, and **▶ Play scene** runs it on the test character.
- **The openings** live in `src/content/events/openings/`, one file per birthplace plus `overlays.md`. They're placeholders, written to be replaced.

---

## Canon years

A default character is born in **1500** and their life starts at **6, in 1506**. Ohara characters are born in 1496 and start in 1502. Canon begins in **1522**, when the character is 22.

| Year | Age | Canon |
|---|---|---|
| 1500 | 0 | Roger executed |
| 1502 | 2 | Ohara Buster Call · Ace born |
| 1504 | 4 | Oden executed |
| 1508 | 8 | Flevance falls |
| 1509 | 9 | Fisher Tiger raids Mary Geoise |
| 1512 | 12 | Shanks loses his arm in Foosha Village |
| 1514 | 14 | Doflamingo takes Dressrosa |
| 1516 | 16 | Enel takes Skypiea |
| 1519 | 19 | Alabasta drought begins |
| 1522 | 22 | Luffy sets sail |
| 1524 | 24 | Timeskip ends (manga; 1525 on the stretched calendar) |

The Workshop's Coverage tab shows how many events each year has.

---

## The Event Workshop

Run `npm run workshop`, or start the game with `npm run dev` and choose **Menu → Open Event Workshop**. It only exists while developing and isn't in the published game.

- **Events tab:**
  - Search every event and filter by file. Click a file name to open it in VS Code at the right line.
  - See each event's conditions ticked or crossed for the test character, and each check's odds.
  - Press **▶ Play** to run the event in a game window. Checks get **Roll**, **✓ Success** and **✗ Failure** buttons, so you can read both branches. Afterwards it lists exactly what changed.
- **Test character** (right side): birthplace, race, age and month (the date follows from them; the test character's birthday is in January), stats, money, fruit and flags. Tick **Can fire** above the event list to see only events that could fire for them this turn.
- **Coverage tab:**
  - Events no character can ever reach.
  - Flags that are checked but never set (usually a typo), and flags set but never checked.
  - A year-by-year timeline next to canon events (a `date` window counts in every year it touches).
- **Problems:** a mistake in any file shows at the top with its file and line. While you're writing, the game skips the broken event instead of crashing. The tests and `npm run build` refuse to pass until it's fixed.
- **Templates:** **Copy new-event template** and **Copy new-scene template** put a ready-to-fill event or scene on your clipboard.

---

## VS Code snippets

In any `.md` file, type one of these and press **Tab**, then **Tab** again to jump between the blanks:

| Snippet | Inserts |
|---|---|
| `event` | A full event |
| `story` | A once-only story event |
| `choice` | A plain choice |
| `check` | A choice with a dice check |
| `fx` | An effects line |

---

## Common mistakes

| Problem | Fix |
|---|---|
| `Don't understand the effect "…"` | Check the spelling against the [effects table](#effects). Stats need a sign or number: `strength +1`. |
| `Choice … has a check, so it needs "### Success" and "### Failure"` | Add both sections under the choice. |
| `Unrecognized key` in conditions | A misspelled condition name, or a comma inside a number in `{ … }`. |
| `Duplicate event id` | Two events share an id; rename one. |
| `An event with choices puts its effects under each choice` | Move the `→` line from the intro into the choices. |
| A `---` line in the middle of your text | `---` starts a new event; use `***` for a scene break. |

---

## YAML files

The original YAML format (`.yaml` files with a list of events) still works and is checked the same way, but Markdown is easier to write.
