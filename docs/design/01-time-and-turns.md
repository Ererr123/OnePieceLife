# 01 · Time and turns

## The decision: two-week turns, one activity each (changed 2026-12-08)

You asked for two weeks or one month per action. Each has a problem on its own:

| Option | Turns from age 6 to canon start (default MC, 1506 → Feb 1522) | Problem |
|---|---|---|
| 2 weeks per turn | ~385 | Far too many clicks before the story even starts. The Ohara route (from 1502) would be ~485. |
| 1 month per turn, one action | ~193 | Manageable, but one action a month feels thin: you can't train *and* see a friend. |
| **1 month per turn, two half-month slots** | **~193 turns, ~386 actions** | **Recommended.** You keep two-week granularity in what you do, at the turn count of monthly play. |

The first build used monthly turns with two half-month slots. In play that felt too coarse, so **a turn is now two weeks with one activity** (decided 2026-12-08). A month is still two activities, so growth and money per month are unchanged. Each turn is shown as its own two weeks ("1–14 March 1509", "15–31 March 1509"). You pick **one action**, and it stays picked until you change it; **Next two weeks** plays it. Events can come in either turn. At the end of the second turn the month closes: momentum is counted, you heal a little, the calendar turns, and you might age a year.

There is **no fallback**. An action you can't do right now (too young, no dojo to spar at, too hurt for anything strenuous) is greyed out with the reason, and time won't pass while it's picked. Being tired never blocks: past 70 fatigue training gives half, from 85 a quarter. Steady drills and study never tire you; fatigue comes from fights and heavy work, and each card shows exactly what two weeks of it will do. Morale rewards balance: living a little keeps you inspired (+10% training at 75+), grinding wears it down. The autopilot buttons (*until something happens*, *one year*, *until my birthday*) are off the screen for now (2026-12-08); the engine still has them.

Even so, 193 turns is a lot of childhood. Two things keep it from dragging:

- **Autopilot** (see below): let months pass until something needs you. Built in the engine; the buttons are hidden for now.
- **Life phases** (see below): childhood has fewer options and fewer events, so it moves fast.

### Current engine, for reference

The loop is two-week turns (`GameState.half`, `runTurn`, `advance` with `turns`, `months`, `date`, `birthday` and `event` modes) in `engine/life.ts`, `engine/clock.ts` and `engine/activities.ts`. It replaced monthly turns with two slots (save v13; the two-slot routine became a single `action` in save v14), which had replaced the earlier yearly `ageUp` loop. `blockedReason` in `activities.ts` says why an action is closed. Each turn has at most one event; a random one comes in about 17.5% of turns (about a third of months), less in childhood and after four busy turns in a row. Bed rest after a collapse or a bad beating lasts two turns.

---

## Anatomy of a turn

```
┌───────────── Turn start (2 weeks) ────┐
│ 1. Scheduled scenes fire              │  canon beats at your location, destiny deadlines
│ 2. Pick 1 action (kept until changed) │  activities filtered by age, location, path, health
│ 3. Action resolves                    │  may trigger an activity event ("while training…")
│ 4. World tick                         │  off-screen canon beats, NPC moves, prices, bounty review
│ 5. Event check                        │  priority queue (below), at most 1 event per turn
│ 6. Month's end (after 2nd turn)       │  +2 health, morale drifts toward 50, momentum, birthday
│ 7. Turn report                        │  what changed, what's coming (Foresight), new rumors
└───────────────────────────────────────┘
```

### Event priority each turn

Events are pulled from these queues in order. A turn shows **at most one** event (up to two per month), so the player isn't flooded. Anything that doesn't fit waits, except random events, which are simply dropped.

1. **Forced scenes:** canon beats happening *where you are*, destiny deadlines, a path's mandatory summons (e.g. "Report to Marineford"). These always play.
2. **Destiny steps** whose conditions are now met.
3. **Path events:** missions, promotions, crew trouble.
4. **Relationship events:** a friend in trouble, a rival's challenge, a mentor's test.
5. **Location events:** things that happen on this island.
6. **Random events:** the general pool, at about a 17.5% chance per turn (`RANDOM_EVENT_CHANCE = 0.175`), halved in childhood and higher while at sea.

**Quiet turns:** after four turns in a row with events (`QUIET_AFTER = 4`), the random chance halves. This stops the feed from becoming a slot machine.

### Birthdays

Each character gets a **birthday** (day, month, year), picked at creation or rolled. On your birth month you age a year, and the yearly checks run: old age, Amber Lead Syndrome, a mermaid's tail splitting at 30, and so on.

---

## Activities

Activities are the core verbs: **train, study, work, explore, socialize, sail, rest, live**, plus whatever your path and destiny add. Each entry lists how many two-week turns it takes, a short description, and what unlocks it.

### Always available (age 6+)

| Activity | Turns | Effect | Notes |
|---|---|---|---|
| **Train (stat)** | 1 | Training progress for one ability score (regimen + partner at half) plus XP | Children progress slower (`CHILD_PROGRESS`). 0 fatigue. |
| **Study (subject)** | 1 | Progress in a *subject* (see below), plus a little Intellect training | Needs a teacher, a book, or a library for most subjects (later) |
| **Explore** | 1 | Discover places, items, people and secrets on the current island; raises its *exploration %* | Each island has its own discoveries; rare finds (Devil Fruits, treasure, hidden Poneglyphs) are gated by exploration % |
| **Socialize** | 1 | Spend time with someone you know (bond +) or meet someone new here | The main way to build relationships ([07](07-people.md)) |
| **Rest** | 1 | Recover fatigue (−40) and health (+8, plus +3 full-rest bonus) | |
| **Live** | 1 | Hobbies, wandering, enjoying life: restores *morale* (+12) and lowers fatigue (−20), can trigger slice-of-life events | The "just live" option. Freemen and Civilians gain extra from it. |

### Unlocked by age and circumstance

| Activity | Turns | Unlocks | Effect |
|---|---|---|---|
| **Work (job)** | 1 | Age 10+ (odd jobs from 8) and a job available here | Wages each turn; job XP; some jobs teach a subject (shipwright, cook, doctor) |
| **Train (Haki)** | 1 | A Haki *awakening*, or a mentor who can open it | Haki progress ([08](08-power.md#haki)) |
| **Train (style)** | 1 | Know a fighting style, or have a teacher | Style mastery ([08](08-power.md#fighting-styles)) |
| **Train (fruit)** | 1 | Have eaten a Devil Fruit | Fruit mastery; the path to awakening ([08](08-power.md#devil-fruits)) |
| **Spar** | 1 | Someone to spar with (a dojo, friend, crewmate, mentor) | Combat XP, bond +, a small injury chance |
| **Crime** | 1 | Age 10+ | Steal, smuggle, brawl: berries now, bounty and reputation later |
| **Hunt bounties** | 1–2 | Bounty Hunter path, or uncommitted at 16+ | Track and fight a wanted target ([04](04-paths.md#bounty-hunter)) |
| **Set sail** | 2+ | Own a boat or have passage | Starts a voyage ([06](06-world.md#travel)) |

### Path and destiny activities

Every path adds its own activities: Marines get *patrol*, *drill* and *apply for promotion*, pirates get *raid*, *recruit* and *look for treasure*, and so on (full lists in [04](04-paths.md)). Destinies add investigative actions that only exist while that destiny is active, such as *Investigate Rain Dinners* in Alabasta or *Gather signatures with Otohime* on Fish-Man Island ([03](03-destinies.md)).

### Subjects (what *Study* trains)

Subjects are separate from the six ability scores. They are 0–100 skills that gate choices and jobs.

| Subject | Where to learn | What it opens |
|---|---|---|
| Navigation | Any port town with a navigator; your own navigator on board | Safer, faster sailing; reading weather on the Grand Line |
| Medicine | Flevance (before 1508), Drum Island, any doctor | Treating injuries and illness; the *Doctor* job; curing Amber Lead (with enough skill and the right materials) |
| Shipwrighting | Water 7 (Tom's Workers, later Galley-La), any shipyard | Repairs at sea; building and upgrading ships |
| Cooking | Baratie, any restaurant | The *Cook* job; food buffs on voyages; the All Blue dream |
| History | Ohara (before 1502), Elbaf's library, Poneglyph scholars | Reading Poneglyphs (with Ohara training or a third eye); Journalist truths |
| Engineering | Water 7, Karakuri Island, Egghead | Weapons, gadgets, Dials, Pacifista research |
| Cartography | Any navigator | Selling charts; the *map the world* dream |
| Music | Anywhere | Morale on voyages; Brook-style performance; the *Entertainer* job |
| Law and politics | Kingdom capitals, Mary Geoise | Civilian office, Journalist investigations, Revolutionary organizing |
| Sea lore | Fishing villages, fishmen, Sea Kings | Calm Belt crossings, Sea King encounters, sea-forest secrets |

### Fatigue, morale and health

- **Fatigue (0–100):** sparring (+2), dock work (+4) and street fights (+10) raise it; *Live a little* (−20) and *Rest* (−40) lower it (nothing recovers on its own at month-end). Past 70, training gives half progress; from 85, a quarter. At 100 you collapse (−10 health) and spend the next two turns in bed.
- **Morale (0–100):** living, friends and victories raise it; loss, grind, imprisonment and loneliness lower it. Low morale means worse checks and depression events. High morale unlocks inspired choices.
- **Health (0–100):** as now. Injuries heal over months, and a doctor speeds that up. Some wounds leave lasting conditions (a lost limb, a scar, a weakened heart).

---

## Life phases

Each phase changes what you can do and how many events happen, so childhood moves fast and adulthood is dense.

| Phase | Ages | Pace | What changes |
|---|---|---|---|
| **Awakening** | 6 | The opening scene ([02](02-openings.md)) | No time passes during the scene |
| **Childhood** | 6–11 | 2 turns/month (1 action/turn); random events at half rate | Train, study, explore, socialize, live, odd jobs. Path affinity starts to build. Destiny early stages. |
| **Youth** | 12–15 | 2 turns/month; normal rates | Work, crime, sparring, mentors. The first Crossroads can appear. Marines take recruits from about 13. |
| **Adult** | 16+ | 2 turns/month; normal rates; sailing alone is allowed | Everything. The final Crossroads comes at 18 if you haven't committed. |
| **Elder** | 50+ (race-dependent) | 2 turns/month | Stats slowly decline unless trained; early retirement unlocks ([10](10-endings.md)) |

Long-lived races (fishmen, giants, merfolk, buccaneers) reach the Elder phase later, scaled by lifespan.

---

## Autopilot

Autopilot is the most important quality-of-life feature in this design. Without it, monthly turns are a chore.

- **Action:** the one thing you're doing, kept from turn to turn until you change it. Autopilot stops if it becomes impossible (you're hurt, or you lost your dojo).
- **Advance:** *two weeks* (the only button for now), *1 month*, *until something happens*, *until a date*, or *until my birthday*.
- **What stops autopilot:** any event, a scene, a destiny deadline within 3 months, an ASI point to spend, health under 30, fatigue collapse, a blocked action, a canon beat you have marked in Foresight, or a new activity unlocking.
- **Summaries:** one turn logs one line headed by its two weeks ("1–14 March 1509: trained Strength."); autopilot months collapse into one line ("Mar–Aug 1509: trained Strength and worked at the docks. +2 STR, +3,400 ฿").

---

## The stretched canon calendar

### Why stretch

In the manga, Luffy's whole pre-timeskip journey, from Foosha Village to Marineford, takes roughly **three months** of 1522 (February to about April or May). The post-timeskip, from Sabaody to Egghead, takes about **two and a half months** of 1524. That's far too fast for a life sim: you couldn't sail from Alabasta to Water 7 in the gap between the two arcs. So we keep every **backstory date exactly canon**, and from Luffy's departure we **spread the arcs out**.

### Fixed backstory (unchanged, canon dates)

Source: The Library of Ohara's fan timeline (v5.0), which works years out from chapter and SBS statements. These are already the basis of `engine/timeline.ts`.

| Year | Events |
|---|---|
| 1486 | God Valley Incident (Rocks Pirates vs. Roger and Garp) |
| 1500 | Roger executed in Loguetown (around September); Tom sentenced, with 10 years to finish the Sea Train; the Marines hunt Roger's child on Baterilla; **default MC born** |
| 1502 | Ohara's Buster Call (**Ohara MC starts here**); Ace born (1 January); Kuma joins the Freedom Fighters |
| ~1503 | Crocodile becomes a Warlord |
| 1504 | Oden executed; Toki sends Momonosuke and the retainers 20 years into the future; Orochi rules Wano |
| 1505 | The Boa sisters are kidnapped and enslaved in Mary Geoise; Bell-mère brings Nami and Nojiko to Cocoyasi |
| **1506** | **Default MC awakens at 6.** Vivi born (2 February). |
| 1507 | Rosinante joins Doflamingo as "Corazon"; Chopper born |
| 1508 | Flevance falls; Law joins the Donquixote Pirates; Reverie |
| 1509 | Fisher Tiger raids Mary Geoise; the Boa sisters escape |
| 1510 | Robin (16) betrayed and on the run again; the Sea Train is finished around now |
| 1511 | Corazon dies on Minion Island; Law eats the Op-Op Fruit; Sanji escapes Germa on the Orbit; Hancock becomes Empress (the date is ambiguous in the source) |
| 1512 | Shanks loses his arm; Luffy eats the Gum-Gum Fruit; Sabo is shot by St. Jalmack and rescued by Dragon; Fisher Tiger dies; Kuma ends the Sorbet civil war; Reverie |
| 1513 | Kuina dies; Sanji and Zeff's 85 days on the rock, and the Baratie opens; the Arlong Pirates are founded |
| 1514 | Doflamingo takes Dressrosa; Otohime assassinated; Arlong takes Cocoyasi and Bell-mère dies; Tom sent to Enies Lobby; a failed samurai raid on Onigashima |
| 1516 | Enel conquers Skypiea (Birka destroyed); Hiriluk takes Chopper in; Reverie |
| 1517 | Hiriluk dies; CP9 goes undercover in Water 7; Robin enters the Grand Line; Moria steals Brook's shadow |
| 1518 | Robin joins Baroque Works; Kuma's "one-man revolution" |
| 1519 | Alabasta's drought begins |
| 1520 | The dance powder incident at Nanohana; the rebellion forms; the Pacifista project begins; Reverie |
| 1521 | Kuma becomes a Warlord |

Corrections this turned up for the current code and blurbs: **Otohime dies in 1514** (not 1512), and Arlong takes Cocoyasi in 1514. Neither is in `timeline.ts` yet. Both should be added as constants when the Fish-Man Island and East Blue content is written.

### Stretched arcs (game dates)

Everything from here on is a **game date**, not a manga date. The table is data (`src/content/canon/calendar.ts`, see [11](11-build-plan.md)), so it can be retuned at any time without touching events. Events refer to *arcs* and *milestones*, not raw dates.

**Act I: Paradise (February 1522 – November 1523, about 21 months)**

| Game date | Arc | Notes |
|---|---|---|
| Jan 1522 | *(off-screen)* Teach kills Thatch for the Dark-Dark Fruit; Ace sets out after him | Before Luffy sails, so Ace can reach Alabasta |
| Feb–Mar 1522 | Romance Dawn (Foosha Village, Shells Town) | Luffy leaves Foosha; Zoro, Koby, Morgan |
| Apr 1522 | Orange Town | Buggy, Nami |
| May 1522 | Syrup Village | Usopp, Kuro, the Going Merry |
| Jun 1522 | Baratie | Sanji, Don Krieg, Mihawk vs. Zoro |
| Jul 1522 | Arlong Park | Nami's freedom; Luffy's first bounty (30,000,000) |
| Aug 1522 | Loguetown | Buggy's execution attempt; Smoker; Dragon |
| Sep 1522 | Reverse Mountain, Whiskey Peak, Little Garden | Laboon, Baroque Works agents, Vivi joins |
| Oct 1522 | Drum Island | Chopper joins; Wapol |
| Nov–Dec 1522 | Alabasta | Crocodile defeated (canon); Robin joins; Luffy's bounty 100,000,000 |
| Jan–Feb 1523 | Jaya | Blackbeard sighted; Cricket |
| Mar 1523 | Skypiea | Enel defeated; the Golden Bell rings |
| Apr 1523 | Long Ring Long Land | Davy Back Fight; Aokiji |
| May–Jun 1523 | Water 7, Enies Lobby | Robin taken and rescued; Franky joins; the Merry burns; bounties after the Enies Lobby attack. Ace vs. Blackbeard on Banaro Island; Ace captured. |
| Jul 1523 | Thriller Bark | Moria; Brook joins; Kuma |
| Late Jul 1523 | *Film: Strong World* | Shiki the Golden Lion kidnaps Nami; his floating islands, and his plan for East Blue ([12](12-films.md#strong-world-shiki-the-golden-lion)) |
| Aug 1523 | Sabaody | The Worst Generation; the Celestial Dragon is punched; Kuma scatters the crew |
| Sep 1523 | Amazon Lily, Impel Down | Hancock; the Level 6 breakout |
| Oct 1523 | Marineford | Ace's execution; Whitebeard's last stand; Blackbeard takes the Tremor-Tremor Fruit |
| Nov 1523 | Post-war | Ace and Whitebeard dead (canon); the 3D2Y message |

**The Two Years (November 1523 – October 1525)**

This is the manga's "timeskip", but **it is not a skip for the player.** The game never jumps ahead. The MC lives these two years month by month, exactly like every other period. Only the *Straw Hats* step off the stage to train. The rest of the world has one of its busiest stretches: a new Fleet Admiral, a new Emperor, a Marine HQ on the move, a power grab for Whitebeard's territory, and the Supernovas pushing into the New World. The in-game name for the period is **the Two Years** (people say "since the war"). "Timeskip" only refers to the manga.

| Game date | World events (each is a beat the MC can be part of) |
|---|---|
| Nov 1523 | The 3D2Y message: Luffy returns to Marineford's ruins and rings the Ox Bell. Shanks buries Ace and Whitebeard in the New World. |
| Late 1523 | Sengoku and Garp step back; Akainu and Aokiji duel for ten days on Punk Hazard; Akainu becomes Fleet Admiral; Aokiji leaves the Marines |
| Late 1523 – 1524 | The **Payback War**: Marco and the Whitebeard remnants fight Blackbeard, and lose. Blackbeard takes Whitebeard's territory and is named an Emperor. Big Mom takes Fish-Man Island under her flag (the candy tribute). |
| 1524 | Marine HQ moves to the New World; the **world conscription** that brings in Fujitora and Ryokugyu. **The 1524 Reverie is postponed** because of the war (see below). Buggy and Law become Warlords; Jinbe has already resigned. |
| 1524–1525 | The Straw Hats train in secret (see *Where the Straw Hats are* below); Hody Jones's New Fish-Man Pirates grow; Caesar experiments on kidnapped children on Punk Hazard; Kid, Law, Hawkins, Apoo, Drake and the other Supernovas push into the New World; Blackbeard attacks the Revolutionaries' Baltigo base, and they move to Momoiro |
| Mid-1525 | Kuma's Pacifista conversion is completed |

**What the MC can do in the Two Years.** Everything they could do before, plus:
- **Train beside a Straw Hat.** Each one is somewhere you can reach. You could become Rayleigh's second student alongside Luffy on Rusukaina, or spar with Zoro under Mihawk at Kuraigana. A huge bond moment with that Straw Hat, and a canon change (small, unless you stop them training).
- **Fight in the Payback War** on either side, or keep Blackbeard from claiming Whitebeard's territory.
- **Answer the world conscription** (Marine path): a fast route to high rank, if you're strong.
- **Be first into the New World,** ahead of the Straw Hats: claim territory, join an Emperor, meet the Supernovas before Luffy does.
- **Get to Fish-Man Island or Punk Hazard early** and stop Hody or Caesar before Act II begins.
- **Journalist scoops:** the 3D2Y photo, the Akainu–Aokiji duel, the Payback War.

**Where the Straw Hats are** (for writers and for the MC to find):

| Straw Hat | Where they spend the Two Years | With |
|---|---|---|
| Luffy | Rusukaina (Calm Belt) | Rayleigh |
| Zoro | Kuraigana Island | Mihawk (and Perona) |
| Nami | Weatheria (a sky island) | Haredas's weather scientists |
| Usopp | Boin Archipelago | Heracles |
| Sanji | Momoiro Island (Kamabakka Kingdom) | Ivankov's okama |
| Chopper | Torino Kingdom | The giant birds |
| Robin | Tequila Wolf, then the Revolutionary Army | The Revolutionaries |
| Franky | Karakuri Island | Vegapunk's old workshop |
| Brook | Namakura Island | The Long-Arm Tribe (he becomes a star as "Soul King") |

**Act II: The New World (November 1525 – mid-1527, Wano at the end of 1526)**

| Game date | Arc | Notes |
|---|---|---|
| Nov 1525 | Return to Sabaody | The crew reunites, two years after Marineford |
| Dec 1525 – Jan 1526 | Fish-Man Island | Hody's coup (January 1526); Shirahoshi; Luffy declares war on Big Mom |
| Late Jan 1526 | *Film: Z* | Zephyr's Neo Marines and the Dyna Stones ([12](12-films.md#z-zephyr-and-the-neo-marines)) |
| Feb 1526 | Punk Hazard | Law alliance; Caesar; Kin'emon and Momonosuke first appear (Toki's time jump lands here on the game calendar) |
| Mar–Apr 1526 | Dressrosa | Doflamingo defeated; Sugar; the Grand Fleet; Luffy's bounty 500,000,000 |
| May 1526 | *Film: Gold* | Gild Tesoro's Gran Tesoro ([12](12-films.md#gold-gild-tesoro-and-the-gran-tesoro)) |
| Late May 1526 | *(off-screen)* Jack attacks Zou | |
| Jun 1526 | Zou | The Road Poneglyph; Raizo |
| Jul–Aug 1526 | Whole Cake Island | Sanji's wedding; Big Mom; Pedro; Luffy's bounty 1,500,000,000 |
| Sep 1526 | *Film: Stampede* | Buena Festa's Pirate Expo; Douglas Bullet ([12](12-films.md#stampede-douglas-bullet-and-the-pirate-expo)) |
| Sep–Dec 1526 | Wano | Act 1 infiltration from September; Yasuie executed in November; the Fire Festival and the Onigashima raid in December |
| **Nov–Dec 1526** | **The postponed Reverie** (runs alongside Wano, as in canon) | Cobra killed; the Warlords abolished; Sabo framed; Lulusia erased after the Reverie |
| Jan 1527 | Post-Wano | Luffy and Buggy named Emperors (3,000,000,000); Cross Guild puts bounties on Marines; Koby captured |
| Feb 1527 | *Film: Red* | Uta's concert on Elegia ([12](12-films.md#red-uta-and-elegia)) |
| Mar–May 1527 | Egghead | Vegapunk's broadcast; Saturn; Kuma's memories; Garp at Hachinosu |
| Apr 1527 | *(off-screen)* Shanks annihilates the Kid Pirates near Elbaf | |
| Jun–Oct 1527 | Elbaf | *Tentative*: the arc is still running in the manga |

**Act III (late 1527 onward)** depends on how intact canon still is ([below](#act-iii-our-own-final-saga-or-the-open-sea)).

### Why these numbers

- **Luffy's ages (confirmed):** Luffy is born in 1505 and, by the New Year rule the timeline uses, turns a year older every January. He is 17 when he sets sail (as in the manga), **18 at Marineford** (manga: 17, so a year and some months older), 20 when the crew reunites, and **21 at Wano** (manga: 19, so two years older).
- **The Two Years are exactly two years**, from the Marineford war (October 1523) to the reunion (November 1525), and the player lives every month of them.
- **Act I ≈ 21 months, Act II ≈ 23 months.** That leaves time to sail between arcs, train, and miss some on purpose.
- **The Reverie is postponed.** Canon puts it every four years (1508 … 1520, 1524), and canon's 1524 Reverie happens during Wano. On this calendar, 1524 falls in the middle of the Two Years. So in this world, the Marineford war and the chaos after it **delay the 1524 Reverie by two years**. The kings gather in late 1526, alongside Wano as in canon, so Cobra's death and the abolition of the Warlords still land in the Wano arc. Characters can mention the delay ("the first Reverie since the war").

### What shifts as a result

- **Ages at the arcs:** canon characters' quoted ages follow the game calendar, not the manga.
- **"N years ago" lines** for backstory beats (e.g. the Dressrosa coup "ten years ago") become "twelve years ago" in the Dressrosa arc. Events should compute these from the constants (`year - DRESSROSA_COUP_YEAR`) rather than hard-code them.
- **`POST_TIMESKIP_YEAR`** in `engine/timeline.ts` becomes the game calendar's 1525 (the reunion), and the Workshop's canon table reads from the new calendar.
- **Toki's time jump** lands the Wano retainers on the game calendar (early 1526), so it's "about 22 years" rather than 20. A small fudge; lore-wise, nobody in Wano counted.
- **The default MC** (born 1500) is 22 at the start, 25 when the Two Years end, and 26 at Wano.

### Act III: our own Final Saga, or the open sea

The manga's ending isn't out yet, so after Elbaf **we write our own Final Saga**. But a written saga only makes sense if the story it continues still exists. So Act III depends on the canon tracker ([05](05-canon.md#divergence-ranks)) at the end of Act II:

| Global divergence at the end of Elbaf | Act III |
|---|---|
| *Pristine*, *Rippled* or *Shifted* | **The Final Saga**: our own scripted arcs continue the story, with milestones and beats like every other arc |
| *Rewritten*, *Shattered* or *Severed* | **The open sea**: no script. The world runs on the state you left it in (who's alive, who rules which seas, which Emperors stand, whether the World Government is weakened). Big conflicts are generated from that state. |

Draft outline for **our Final Saga** (to be written later; every arc tentative):

1. **The Road to Laugh Tale:** the race for the last Road Poneglyph between Luffy, Blackbeard and Shanks.
2. **The Blackbeard War:** Blackbeard's crew, with its stolen fruits, against the new Emperors.
3. **The Rising Sea:** the sea level rise from Vegapunk's warning starts to swallow islands; the Mother Flame's cost.
4. **The War for the Holy Land:** the Revolutionary Army, the Emperors and the giants against the Holy Knights, the Five Elders and Imu.
5. **Laugh Tale:** the One Piece.
6. **The Dawn:** what the world becomes.

The player's path decides which side of each arc they're on. The arcs give every path its ending scene (the Marine fights at the Holy Land; the Journalist broadcasts from Laugh Tale; the Revolutionary storms Pangaea Castle).
