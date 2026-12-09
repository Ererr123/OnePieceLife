# One Piece Life: Game Loop Design

This folder is the design for the full game loop: monthly turns, the reincarnation openings, birthplace destinies, the eight life paths, the canon tracker, the world, people, power, money, endings, and the major films. Every system in it is described in enough detail to build, and each one ends with a note on how it maps onto the current engine.

Status: **proposal**. Nothing here is implemented yet, except where a section says it already exists. Your decisions so far are recorded under [Decisions](#decisions); what's still open is in [Open questions](#open-questions).

| # | Document | What it covers |
|---|---|---|
| 01 | [Time and turns](01-time-and-turns.md) | Monthly turns with two half-month slots, activities, autopilot, the stretched canon calendar |
| 02 | [Reincarnation openings](02-openings.md) | The awakening scene for every birthplace, plus overlays for race, past life, Will of D. and a starting fruit |
| 03 | [Destinies](03-destinies.md) | The big goal tied to each birthplace (stop Crocodile, stop Enel…), with stages, deadlines, and what happens if you ignore it |
| 04 | [Life paths](04-paths.md) | Marine, Pirate, Civilian, Bounty Hunter, Holy Knight, Revolutionary, Journalist, Freeman: how you are drawn in, how you commit, ranks, endings, exceptions |
| 05 | [Canon and the tracker](05-canon.md) | The canon timeline as data, arcs and milestones, how canon resists change, the Foresight journal, divergence ranks |
| 06 | [World and sailing](06-world.md) | Islands, regions, Grand Line navigation rules, ships, crews, travel |
| 07 | [People and relationships](07-people.md) | NPC model, bonds, mentors, crews, the whereabouts roster, canon deaths you can prevent |
| 08 | [Power and combat](08-power.md) | Power tiers, Haki, fighting styles, devil fruit mastery and awakening, fruit rebirth, how fights resolve |
| 09 | [Money, fame and bounty](09-economy.md) | Berries, jobs, businesses, net worth, bounties, fame, factions |
| 10 | [Endings](10-endings.md) | Path endings, retirement, death, secret endings, the epilogue |
| 11 | [Build plan](11-build-plan.md) | Engine and schema changes, the Markdown format additions, Workshop tools, phased roadmap, content budget |
| 12 | [The films](12-films.md) | Strong World (Shiki), Z (Zephyr), Gold (Tesoro), Stampede (Bullet) and Red (Uta) as film arcs on the calendar |
| 13 | [Butterfly effects](13-butterfly-effects.md) | The canon catalogue: every changeable canon event, how the MC can change it, and the chain of consequences (e.g. saving Kuina) |
| 14 | [Power benchmarks](14-power-benchmarks.md) | Canon characters on our scales (Kaido without his fruit, Shanks, the Admirals…), a combat rating, and how fast the MC can catch up |
| 15 | [Growth](15-growth.md) | Where power comes from: training regimens, teachers, fights against stronger opponents, breakthroughs and training arcs (proposal) |

---

## The pitch in one paragraph

You die, and wake up as a six-year-old orphan somewhere in the One Piece world, years before Luffy sets sail. You remember the story. The opening scene throws you into whatever was happening where you were born: Ohara burning, Flevance's white sickness, a desert kingdom celebrating a newborn princess. From then on you live month by month. You train, study, work, explore, make friends, and eventually sail. Your birthplace hands you a destiny, the tragedy you know is coming, and you can fight it or walk away. Sooner or later life pulls you onto a path (Marine, Pirate, Revolutionary, and five more), and that path becomes who you are, with its own ranks and its own ending. Canon keeps happening around you on its own schedule unless you stop it. Every change you make ripples forward, and the canon tracker shows how far you have bent the story, or broken it.

## Design pillars

1. **The world moves without you.** Canon events fire on their dates whether or not you're there. Ignoring Alabasta is a real choice with real consequences: Crocodile wins unless someone stops him, and that someone has always been Luffy.
2. **Your knowledge is your first superpower, and it decays.** You know the future, until you change it. The more you bend canon, the less your memories can be trusted. (See *Foresight* in [05](05-canon.md).)
3. **Choices that stick.** Paths lock. Deaths are permanent. A broken canon milestone never repairs itself. The game asks for big decisions and holds you to them.
4. **Room to just live.** A playthrough as a cook on Water 7 who never throws a punch is a valid life, and it ends with its own ending.
5. **No two lives alike.** Fourteen birthplaces, twelve races, twelve past lives, eight paths, hundreds of canon branch points, and random events in between.
6. **The protagonist can outclass canon.** Power has soft caps, not hard limits. A player who trains well and takes risks can become stronger than Luffy, and the game should let that happen and react to it.
7. **Content is data.** Every scene, destiny stage, canon beat, NPC and ending lives in Markdown or data files that you can write without touching engine code, and the Event Workshop can test all of it.

## Decisions

Confirmed by you:

- **Turn length:** two weeks per turn, **one action** each (two a month). Long tasks (a voyage, a job, a mission) take several turns. An *autopilot* (in the engine, hidden for now) can run months for you, so 16 years of childhood needn't mean 384 manual clicks. ([01](01-time-and-turns.md))
- **Stretched canon:** backstory dates before 1522 stay exactly canon. From Luffy's departure (February 1522) the arcs spread out: Act I runs about 21 months to Marineford in October 1523; then come **the Two Years** (the manga's timeskip), which the player lives month by month like any other time, never skipped; Act II runs from November 1525, with Wano at the end of 1526. **Luffy is 18 at Marineford (a year and some months older than in the manga) and 21 at Wano (two years older).** The 1524 Reverie is postponed by the war, so it still lands alongside Wano. ([01](01-time-and-turns.md#the-stretched-canon-calendar))
- **Committing to a path:** you lean toward paths through your choices, and *Crossroads* scenes ask you to commit. Committing is permanent apart from the listed *transfers*. **At 18 the game makes you choose.** Actions before then can **close** paths (a bounty closes the Marines). ([04](04-paths.md#closed-doors-what-you-did-before-18-counts))
- **Holy Knights for outsiders:** rare, but a powerful, loyal non-noble can be summoned, start at the lowest rank, and climb. ([04](04-paths.md#holy-knight))
- **Romance:** in, adults only. Both characters must be 18+ on the game calendar; canon characters become eligible when they turn 18 there (Luffy from January 1523). ([07](07-people.md#romance))
- **Power pace:** the MC grows at their own pace. A balanced life (the intended way to play) reaches Akainu's level (91) at 22–23, so Marineford is the major event it should be; a pure power build (no fruit) is a real fight for Kaido at about 20; a social, story-first life lags to around 30. Conqueror's Haki isn't required but without it the top tier comes later and lower. Training stops at a wall (natural limit + 5); ability score points stop there too. The MC can surpass every canon character, Imu included. ([14](14-power-benchmarks.md))
- **Films:** the five major films (Strong World, Z, Gold, Stampede, Red) are in, on by default, with Shiki, Zephyr, Tesoro, Bullet and Uta. ([12](12-films.md))
- **Beyond the manga:** we write our own Final Saga, but it only plays if canon is still fairly intact after Elbaf. If canon is badly broken, Act III is an unscripted open sea driven by the world you left. ([01](01-time-and-turns.md#act-iii-our-own-final-saga-or-the-open-sea))
- **Endings:** finishing your path's goal unlocks retirement (end the game with that ending) or continuing. Once you continue, you can retire at any time. Dying ends the life with a death epilogue. ([10](10-endings.md))

## Glossary

| Term | Meaning |
|---|---|
| **Turn** | One month. |
| **Slot** | Half a month. Each turn has two; activities fill them. |
| **Activity** | Something you do with a slot: train, study, work, explore, socialize, sail, rest, or a path or destiny action. |
| **Scene** | A chain of events played back to back without time passing (openings, arc climaxes). |
| **Canon beat** | A dated event in the canon timeline that fires on its own unless its preconditions are broken. |
| **Milestone** | A tracked canon outcome (e.g. *Crocodile defeated by Luffy*). Its state can be *pending*, *as canon*, *altered*, *prevented* or *broken*. |
| **Arc** | A canon story arc (Arlong Park, Alabasta…). Each arc has a fidelity score built from its milestones. |
| **Divergence** | How far you've moved the story overall; ranked from *Pristine* to *Shattered*. |
| **Destiny** | The overarching goal your birthplace (or race) gives you, broken into stages with deadlines. |
| **Path** | Your life's allegiance: Marine, Pirate, Civilian, Bounty Hunter, Holy Knight, Revolutionary, Journalist or Freeman. |
| **Affinity** | Hidden points that pull you toward a path. |
| **Crossroads** | A scene that asks you to commit to a path. |
| **Transfer** | One of the few allowed ways to change path after committing (e.g. Marine into SWORD, Pirate into Warlord). |
| **Foresight** | Your memory of the future: a journal of upcoming canon beats that grows unreliable as canon breaks. |
| **Power tier** | A ranking of combat strength from *Civilian* to *Peak*, derived from stats, Haki, style, fruit and level. |
| **Fate's pull** | Canon's tendency to repair small changes over time. Big changes don't repair. |

## Open questions

1. **Early retirement:** should a player be allowed to retire before finishing their path goal, with a lesser ending? This design allows it from age 50 as a "quiet retirement".
2. **Saves:** keep one save per life (permadeath, as now), or allow manual saves?
3. **Smaller films:** add the older standalone films later, or leave them out?
