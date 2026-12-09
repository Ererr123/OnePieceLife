# 05 · Canon and the tracker

Canon is the backbone of the game. It's a **schedule of events that happen on their own**, a set of **milestones** that record how each one turned out, and a **tracker** that shows how far you've bent the story. Stop Crocodile and the Alabasta arc is disrupted. Kill Luffy and the whole story collapses. The game has to know the difference, and react.

## The four building blocks

| Block | What it is | Example |
|---|---|---|
| **Beat** | A dated event in the canon timeline that fires automatically on its date, unless its preconditions are broken | *Nov–Dec 1522: Operation Utopia climaxes in Alubarna* |
| **Milestone** | A tracked outcome a beat produces. Each has a state. | *Crocodile defeated by Luffy* |
| **Arc** | A named group of beats and milestones (the arcs of the manga) | *Alabasta* |
| **Keystone** | A milestone so central that breaking it cascades through everything after it | *Luffy is alive* |

### Milestone states

| State | Meaning | Example |
|---|---|---|
| **Pending** | Hasn't happened yet | Before December 1522 |
| **As canon** | Happened as in the manga | Luffy beat Crocodile |
| **Altered** | Happened, but differently (who, how, where) | *You* beat Crocodile; or Luffy beat him with your help and Pell died |
| **Prevented** | Never happened, because its cause was removed | Baroque Works was exposed in 1520, so there was no Operation Utopia |
| **Broken** | Went against canon in a way that damages the story (usually a death or a villain's victory) | Crocodile won and Alabasta fell |

A milestone has a **weight** (1–10, how much it matters to the story) and a **disruption** value for each non-canon state. *Altered* usually scores low, *prevented* medium, and *broken* high, but weights and values are set per milestone.

---

## How canon runs on its own

Every month, the **world tick** checks each beat scheduled for that month:

1. **Preconditions:** each beat lists the world state it needs (e.g. *Crocodile is still free and in Alabasta*, *Vivi is in Baroque Works*, *the Straw Hats are on track*). If they're met, it fires.
2. **Who's there:** if *you* are at the beat's location, it becomes a **scene** you play. If not, it resolves off-screen.
3. **Outcome:** an off-screen beat resolves its milestones based on world state. If the canon heroes are present and on track, it resolves *as canon*. If they aren't, it uses the beat's **absent-hero outcome** (below).
4. **Consequences:** milestones set world flags, which become later beats' preconditions.

### Absent-hero outcomes

Canon's happy endings mostly depend on Luffy and his crew being there. If your changes kept them away (Luffy is dead, or delayed, or the crew never formed), the world doesn't wait. Each major beat lists what happens without them:

| Arc | If the Straw Hats aren't there… |
|---|---|
| Romance Dawn | Captain Morgan keeps tyrannizing Shells Town; Zoro is executed or escapes alone (a coin flip); Koby stays with Alvida |
| Orange Town | Buggy sacks the town |
| Syrup Village | Kuro's plan works: Kaya dies and Kuro inherits her estate |
| Baratie | Don Krieg takes the Baratie; Sanji or Zeff may die |
| Arlong Park | Arlong keeps Cocoyasi; Nami keeps paying forever |
| Loguetown | Nothing happens; Smoker never heads for the Grand Line |
| Drum Island | Wapol returns and retakes Drum; Chopper stays with Kureha |
| Alabasta | Crocodile wins: Cobra dies, Alabasta becomes Crocodile's kingdom, and he finds Pluton's Poneglyph clue through Robin |
| Skypiea | Enel destroys Skypiea and leaves for the moon |
| Enies Lobby | Robin is taken and executed or used; the WG gets Pluton's blueprints if Franky is captured with them |
| Thriller Bark | Moria keeps stealing shadows; Brook stays alone |
| Sabaody | No punch on a Celestial Dragon; Camie is sold |
| Impel Down | No mass breakout; no Level 6 escape |
| Marineford | Ace is executed on schedule; Whitebeard attacks anyway and dies; Blackbeard takes the Tremor-Tremor Fruit |
| Fish-Man Island | Hody's coup succeeds: Neptune is executed, Shirahoshi is captured |
| Punk Hazard | Caesar's experiments continue; the SAD supply to Doflamingo continues |
| Dressrosa | Doflamingo keeps Dressrosa; the SMILE trade with Kaido goes on |
| Zou | Already devastated by Jack in canon before the Straw Hats arrive |
| Whole Cake Island | Sanji marries into Big Mom's family and the Vinsmokes are wiped out at the tea party |
| Wano | Kaido and Orochi rule forever; the Kozuki samurai are wiped out |
| Egghead | Vegapunk dies without the broadcast; Kuma's daughter Bonney is captured |

These are deliberately harsh. A world without Luffy is darker, and that's what makes killing or replacing him a real decision.

### Fate's pull

Small changes tend to heal. If a minor milestone is *altered*, canon tries to bring things back:

- **Minor milestones (weight 1–3):** a later beat can re-establish canon. Example: you stop Luffy meeting Zoro in Shells Town; Zoro still ends up meeting him a month later in another port, and the milestone shifts to *altered* (late) instead of *prevented*.
- **Medium milestones (weight 4–6):** canon tries once. If you block it again, it stays changed.
- **Major milestones (weight 7–10) and keystones:** never heal. Deaths, coups, and a hero's absence are permanent.

Fate's pull is per-milestone data: each milestone can list *recovery beats* that try to restore it.

### Butterfly effects (dependencies)

Milestones have **dependencies**. If something earlier changes, later milestones may change too. Each milestone's data lists the milestones it depends on, and what happens when one of those breaks.

Example chain: **Arlong is stopped in 1514** (Fish-Man Island destiny) →
- *Nami becomes a thief for Arlong* → **prevented**
- *Nami joins the Straw Hats* → depends: without her desperation, she's never in Orange Town. Fate's pull (weight 6): she meets Luffy later, at Loguetown, as a cartographer, with a lower chance.
- *Arlong Park arc* → **prevented**
- *Luffy's first bounty* → **altered** (from somewhere else)
- … and onward: no Nami means a worse navigator through Paradise, which slows every later arc's arrival (a delay modifier).

The engine can't simulate everything. So dependencies are written by hand for the most important chains, and everything else falls back to *as canon*. The full list of chains, event by event, is in [13 · Butterfly effects](13-butterfly-effects.md).

---

## Keystones

Keystones are the few milestones whose break shakes the whole timeline. Each has a big global effect when broken.

| Keystone | If broken |
|---|---|
| **Luffy is alive** | Canon **severed**. Every later Straw Hat milestone is *broken*. Every arc after his death uses its absent-hero outcome. Foresight goes almost blind. The world's "hero slot" is open (see below). |
| **Luffy eats the Gum-Gum Fruit (1512)** | If *you* eat it, or it goes to someone else: the Five Elders hunt the user of the "Gum-Gum Fruit" (really the Human-Human Fruit, Model: Nika). Luffy becomes a normal boy with a strong will. |
| **Luffy sets sail (Feb 1522)** | If he never does (imprisoned, dead, never inspired by Shanks): same as Luffy dead, but he's still somewhere in the world. |
| **Shanks gives Luffy the hat (1512)** | Luffy's dream is weaker. Fate's pull usually restores it. |
| **Ace dies at Marineford** | Saving him changes the 3D2Y message, the Two Years, and Luffy's growth. |
| **Whitebeard dies at Marineford** | Saving him keeps the Tremor-Tremor Fruit from Blackbeard. |
| **Blackbeard takes the Dark-Dark Fruit** | Stopping him (killing Teach early or protecting Thatch) erases the Blackbeard Pirates' entire future. |
| **Kaido falls at Wano** | Wano stays closed under Kaido and Orochi; Luffy doesn't awaken Nika or become an Emperor on schedule. |
| **Vegapunk's broadcast** | The world never learns the Void Century truth or the rising sea; the Final Saga shifts without that revelation. |

### The hero slot

When Luffy is gone, the story doesn't simply stop. It looks for someone to fill the gap. The canon tracker opens a **hero slot**: the person who ends up at the centre of the big events. Candidates in order:

1. **You**, if you're powerful and involved: the world starts treating you as the D. who will change things.
2. **Ace** (if alive) or **Sabo**, who inherit Luffy's role in some arcs.
3. **Another Supernova** (Law, Kid) as the story's driver in Act II.
4. **No one.** Absent-hero outcomes everywhere.

It's a game rule, not a lore claim: "who the world revolves around now."

---

## Arcs and their milestones

The tracker scores every arc. Below is the **complete arc list**, each with its key milestones and weights. Weights are a first pass, and should be tuned in play. *K* marks a keystone.

### Backstory (1486–1521)

| Arc | Key milestones (weight) |
|---|---|
| **Roger's legacy** | Roger executed (10, already happened before any MC awakens) · Baterilla hunt (4) |
| **Ohara** | Ohara destroyed (8; already happens at the start of the Ohara route) · Robin escapes (9) · Saul frozen (5) · Refugee ship destroyed (3) |
| **Wano's fall** | Oden executed (10, before any awakening) · Retainers' time jump (8) |
| **Flevance** | Flevance destroyed (6) · Law joins Doflamingo (7) · Corazon dies (7) · Law eats the Op-Op Fruit (8) |
| **Fisher Tiger** | Mary Geoise raid (7) · Boa sisters freed (6) · Tiger dies refusing blood (6) |
| **Fish-Man Island** | Otohime assassinated (7) · Arlong goes to East Blue (6) |
| **East Blue childhoods** | Shanks loses his arm saving Luffy (6) · **Luffy eats the Gum-Gum Fruit (10, K)** · **Shanks gives Luffy the hat (7, K)** · Sabo shot and taken by Dragon (6) · Kuina dies (4) · Baratie founded (4) · Bell-mère killed by Arlong (6) |
| **Dressrosa's fall** | Doflamingo's coup (8) · Scarlet killed (5) · Kyros made a toy (5) |
| **Tom** | Tom framed and taken (6) · Franky "dies" and becomes a cyborg (5) |
| **Skypiea's fall** | Enel conquers Skypiea (7) |
| **Drum** | Hiriluk dies (5) · Chopper taken in by Kureha (5) |
| **Water 7's spies** | CP9 infiltrates Galley-La (6) |
| **Brook** | Moria steals Brook's shadow (4) |
| **Baroque Works** | Robin joins (6) · Drought begins (7) · Nanohana incident (6) |
| **Before canon** | Teach kills Thatch (9) · **Blackbeard takes the Dark-Dark Fruit (8, K)** · Ace chases Teach (7) |

### Act I: Paradise

| Arc | Key milestones (weight) |
|---|---|
| **Romance Dawn** | **Luffy sets sail (10, K)** · Luffy meets Koby (4) · Zoro joins (8) · Morgan deposed (3) |
| **Orange Town** | Nami meets Luffy (7) · Buggy defeated (3) |
| **Syrup Village** | Kuro's plan foiled (5) · Usopp joins (7) · Going Merry obtained (6) |
| **Baratie** | Mihawk defeats Zoro (6) · Don Krieg defeated (4) · Sanji joins (7) |
| **Arlong Park** | Arlong defeated (7) · Nami joins (8) · Luffy's first bounty: 30,000,000 (5) |
| **Loguetown** | Luffy survives Buggy's execution (9) · Dragon intervenes (4) · Smoker chases Luffy (4) |
| **Reverse Mountain to Little Garden** | Laboon's promise (3) · Vivi joins (7) · Mr. 3 defeated (3) |
| **Drum Island** | Wapol defeated (4) · Chopper joins (7) |
| **Alabasta** | Crocodile defeated (9) · Alabasta saved (9) · Robin joins (8) · Luffy's bounty: 100,000,000 (4) |
| **Jaya** | Luffy meets Blackbeard (4) · Bellamy defeated (2) · Cricket's help (4) |
| **Skypiea** | Enel defeated (8) · The Golden Bell rings (5) · Luffy sees the Shandora Poneglyph (5) |
| **Long Ring Long Land** | Davy Back Fight (3) · Aokiji spares the crew (4) |
| **Water 7 / Enies Lobby** | Robin taken by CP9 (7) · Robin rescued (9) · War declared on the WG (7) · Franky joins (7) · Going Merry's farewell (5) · Lucci defeated (5) |
| **Banaro Island** (off-screen) | Ace captured by Blackbeard (9) |
| **Thriller Bark** | Moria defeated (6) · Brook joins (7) · Zoro takes Luffy's pain (5) |
| **Sabaody** | Worst Generation gathers (6) · Celestial Dragon punched (8) · Kuma scatters the crew (9) |
| **Amazon Lily** | Hancock falls for Luffy (5) |
| **Impel Down** | Mass breakout (7) · Ivankov saves Luffy (6) · Blackbeard frees Level 6 (7) |
| **Marineford** | **Ace dies (10, K)** · **Whitebeard dies (10, K)** · Blackbeard takes the Tremor-Tremor Fruit (9) · Shanks ends the war (6) |
| **Post-war** | 3D2Y message (7) · Rayleigh trains Luffy (7) |

### The Two Years

| Arc | Key milestones (weight) |
|---|---|
| **The new order** | Akainu becomes Fleet Admiral (7) · Aokiji leaves (5) · Marine HQ moves to the New World (5) · World conscription brings in Fujitora and Ryokugyu (4) |
| **The Payback War** | Blackbeard defeats the Whitebeard remnants (6) · Blackbeard becomes an Emperor (7) · Big Mom claims Fish-Man Island (5) |
| **The Straw Hats train** | Each Straw Hat completes their training (4 each) · Law and Buggy become Warlords (4) · Baltigo falls to Blackbeard (5) |

### Act II: The New World

| Arc | Key milestones (weight) |
|---|---|
| **Return to Sabaody** | The crew reunites (8) |
| **Fish-Man Island** | Hody defeated (7) · Luffy declares war on Big Mom (6) · Shirahoshi revealed as Poseidon (5) |
| **Punk Hazard** | Law alliance (8) · Caesar captured (6) · Kozuki retainers appear (6) |
| **Dressrosa** | Doflamingo defeated (9) · Grand Fleet formed (6) · Sabo takes the Flame-Flame Fruit (7) · Fujitora joins the story (4) |
| **Zou** | Jack devastates Zou (6) · Luffy sees the Road Poneglyph (8) · Raizo protected (5) |
| **Whole Cake Island** | Sanji rescued (8) · Big Mom's tea party fails (7) · Road Poneglyph copied (8) · Pedro dies (6) |
| **Wano** | Yasuie executed (5) · Onigashima raid (8) · Kaido defeated (10, K) · Big Mom defeated (8) · Luffy awakens Nika (9) · Wano's borders open (7) |
| **Reverie** | Cobra killed (7) · Warlords abolished (8) · Sabo framed (6) · Lulusia erased (7) |
| **Post-Wano** | Luffy named an Emperor (8) · Cross Guild founded (6) · Koby captured by Blackbeard (5) |
| **Egghead** | **Vegapunk's broadcast (9, K)** · Vegapunk killed (8) · Saturn's death (6) · Kuma reaches Bonney (6) · Garp captured at Hachinosu (6) |
| **Elbaf** | *tentative* |

### Act III: The Final Saga

Our own saga, written later, which plays only if canon is still fairly intact after Elbaf; otherwise Act III is the unscripted open sea. See [01](01-time-and-turns.md#act-iii-our-own-final-saga-or-the-open-sea).

---

## Divergence ranks

Each arc gets a **fidelity** from 0 to 100% (100 = as canon). It is computed from its milestones: each milestone starts at full weight, and loses its disruption value when it's altered, prevented or broken.

| Fidelity | Rank | Meaning |
|---|---|---|
| 100% | **Pristine** | Exactly as canon |
| 80–99% | **Rippled** | Details changed |
| 50–79% | **Shifted** | The arc happened, but differently |
| 20–49% | **Rewritten** | Barely recognizable |
| 0–19% | **Shattered** | The arc as you know it never happened, or it ended in disaster |

The **global divergence** is the weighted average across every arc that has happened so far, with keystones counting extra. It uses the same five ranks, from *Pristine* to *Shattered*, with a sixth state on top: **Severed**, when *Luffy is alive* breaks.

### Is "divergence" good or bad?

Neither. It's a record of what you did. A player who wants to live alongside canon aims for *Pristine*. A player who wants to tear it apart aims for *Shattered*. Both earn rewards:

- **Prestige** at the end of a life scales with divergence in either direction: +prestige for keeping canon intact (*Guardian of the Story*), and +prestige for changing it (*Breaker of Fate*, the existing `changed_*` world flags bonus).
- **Achievements** for specific changes (*Saved Ace*, *Saved Ace and Whitebeard*, *Alabasta Without Luffy*, *No Blackbeard*, *Canon Severed*).

---

## Foresight: your memory of the future

The reincarnated MC remembers the story. That knowledge is a mechanic, not just flavour.

- **The Foresight journal** lists upcoming canon beats: date, place, and what you remember happening. It's built from beat data, so it updates automatically.
- **Reliability:** each entry shows how sure you are. It starts *Certain*. As the arc's fidelity drops, or anything it depends on changes, entries become *Hazy*, then *Unreliable*. A *Severed* canon makes every entry after it *Unreliable*.
- **Knowledge checks:** some event choices are only offered because you know the future ("You remember what the refugee ship's fate will be"). Those choices check Foresight reliability, not just stats. If the entry is *Unreliable*, the choice is still there, but its outcome is uncertain: your memory might be wrong now.
- **Forgetting:** your past-life memories fade with age. Each year past 30 has a small chance to make a *minor* beat Hazy, unless you **write it down** (an activity: *Write down your memories*, one slot, keeps all current entries at full reliability for a few years; the notebook is an item that can be stolen or found by the wrong people).

---

## The canon tracker UI

A screen (and a small badge on the main screen) with:

1. **Global divergence:** rank, percentage and a short summary ("You saved Ace; Whitebeard died; Blackbeard holds both fruits").
2. **Arc list:** each arc with its rank, colour-coded, in calendar order. Future arcs show as *Pending* with a Foresight reliability marker.
3. **Arc detail:** every milestone, its state, and why ("*Prevented*: you exposed Baroque Works in 1520").
4. **Keystones:** a strip at the top showing each keystone's state.
5. **Straw Hat tracker:** for each Straw Hat: alive or dead, whether they've joined Luffy, current bounty, and location (if known).
6. **Changes timeline:** a log of every milestone you changed, with dates.

---

## How this fits the current engine

- Today, canon changes are recorded as `changed_*` world flags (`worldFlags`), and the meta prestige rewards them. Milestones replace this with typed state, and `changed_*` becomes a derived view.
- Beats are a new content type (`src/content/canon/*.md`), alongside events. A beat is an event with a fixed date, preconditions, an off-screen resolution and milestone effects.
- The Workshop gets a **Canon** tab: the calendar, every beat, every milestone, dependencies, and a simulated "run canon without the player" check that verifies the default timeline resolves fully *as canon*.

Full details in [11](11-build-plan.md#canon-engine).
