# 15 · Growth: where power comes from

How a character gets stronger. Training is only one of five sources, and not the main one: in One Piece, people grow by fighting stronger people and learning from teachers. Push-ups come second. This document replaces "train one stat per slot" as the main engine of power. It keeps the ability scores, natural limits and the training wall from [08](08-power.md), and it is tuned to hit the targets in [14 · Power benchmarks](14-power-benchmarks.md).

Status: **step A (the growth core) is built** (save v12); see [What's built](#whats-built-step-a). Masters, legends, friendship training and training arcs wait for people (Phase 7); real fights for Phase 8.

## The problem, in numbers

With today's engine, one slot trains one stat. A point costs the score × 3 in progress below the natural limit (20 for a human), and the score × 8 past it. An adult makes about 4.5 progress a slot.

| Score | Slots for the next point | Slots from 10 |
|---|---|---|
| 12 | 8 | 22 |
| 15 | 10 | 50 |
| 19 | 13 | 97 |
| 20 | 36 | 132 |
| 22 | 39 | 209 |
| 24 | 43 | 292 |

- **One stat from 13 to 24 takes about 230 slots:** nearly ten years of *both* slots, every month.
- **The four combat stats** (Strength, Agility, Endurance, Willpower) **from 13 to 24 take about 38 years.** That's before Haki, a fighting style or a fruit get a single slot.
- So whatever the player does, the MC reaches the human peak late, and contending with high tiers is a late-game thing. Two more problems sit on top:
  - **Every slot does exactly one thing.** Work, study and friends are pure losses for power.
  - **Nothing outside a slot makes you stronger.** Fights, teachers and big moments don't exist yet, so they can't carry their share.

## What other games do

| Game | What it does | What we take from it |
|---|---|---|
| **Princess Maker 2** | You plan a month at a time. Jobs and classes each move several stats, some up and some down. Classes cost money, and stress turns into illness. | **Every activity should move several things.** |
| **Monster Rancher** | Weekly drills, plus *errantry*: a month away with a teacher that teaches techniques. Gains slow down as stats climb, and fatigue and mood matter. | **A committed training trip is worth more than its weeks** spent separately. |
| **Umamusume** | Training beside a bonded partner (*friendship training*) gives far bigger gains. Repeating the same training levels it up. Races give stats and skill points too. | **People multiply training, consistency pays, and competition makes you grow.** |
| **Kenshi** | *Stronger opponent logic:* combat skill gain depends on how strong your opponent is. A strong opponent teaches a lot; a weak one teaches almost nothing. | **Fights are the accelerator, and you can't farm weak opponents.** |
| **Oblivion / Skyrim** (and Raph Koster on use-based systems) | Skills grow by use, so players grind riskless actions: jumping on the spot, letting a weak enemy hit them. | **Big growth must come with risk.** Riskless sources get a ceiling. |
| **Cultivation games** | Long plateaus (bottlenecks) broken by a breakthrough. | **Plateaus are fine if something dramatic can break them.** That's our wall, plus breakthrough events. |
| **One Piece itself** | Luffy can't get future sight in training; the fight with Katakuri pushes him there. Two years with Rayleigh. Zoro with Mihawk. | **Fights and teachers are canon's growth engine.** |

## The decision: five sources of growth

| Source | What it gives | Limit | The cost |
|---|---|---|---|
| **1. Training** | A steady floor. Each regimen trains two stats. | Stops at the training wall (natural limit + 5) | Turns, morale (−1) |
| **2. Teachers** | A dojo gives sparring partners; masters and legends multiply training (×2 to ×2.5) and unlock styles and Haki. | Finding one; a bond | A relationship |
| **3. Fights** | **The accelerator.** Progress to every stat the fight used, plus most of your XP. | Opponents must be near or above you. Past the wall needs a stronger opponent from a high enough tier. | Injury, fatigue, sometimes death |
| **4. Events and breakthroughs** | Jumps: +1 past the wall, Haki stages, techniques | Content and conditions | Usually a choice with a price |
| **5. Training arcs** | Months away with a teacher, resolved in one click | Needs a teacher and time off | The world moves on without you |

A character who only trains reaches the human peak (about 20) by 15 and then flattens out. Training pays for itself early, then stops being enough. Past that, power comes from people and danger.

---

## 1. Training regimens

A training slot follows a **regimen**, not a single stat. The main stat gets full progress, and a second stat gets half.

| Regimen | Main (100%) | Also (50%) | Notes |
|---|---|---|---|
| **Strength drills** | Strength | Endurance | |
| **Speed drills** | Agility | Strength | |
| **Conditioning** | Endurance | Willpower | |
| **Meditation** | Willpower | Endurance | Also Observation Haki progress, once you have it |
| **Study** (any subject) | The subject | Intellect | As now |
| **Practise a style** | Style mastery | Both of the style's stats at 60% | Needs a style ([08](08-power.md#fighting-styles)); Brawling needs no teacher |
| **Train Haki** | Haki progress | Willpower at 50% | Once awakened |
| **Train your fruit** | Fruit mastery | The fruit's stat at 50% | Once eaten |

**Momentum.** Keeping the same regimen month after month builds momentum: +10% after 3 months, +20% after 6, +30% after 12. Missing a month drops it one step, not to zero. Keeping one action picked benefits naturally.

**Morale.** Below 25 morale training loses a point, as now. Above 75 it gets +10% (*inspired*).

**Life spills into the body.** Activities that aren't training still feed power a little, so a lived life isn't a pure loss:

| Activity | Also trains |
|---|---|
| Dock work | Strength and Endurance at 30% |
| Odd jobs | Agility and Endurance at 20% |
| Fishing, sailing work (later) | Endurance at 30%, Sea lore |
| Live a little | Nothing physical; restores morale, which feeds the *inspired* bonus |

## 2. Teachers

A teacher multiplies every training slot in their specialty, and they're the only way to learn most styles and to open Haki.

| Tier | Who | Training | How you get one |
|---|---|---|---|
| **Self-taught** | No one | ×1 | Default |
| **Dojo** | A local school (Shimotsuki dojo, a Marine base's drills, a port town's boxing hall) | ×1 on drills: a dojo's value is **sparring** (changed 2026-12-08, as with Zoro at Shimotsuki) | Free |
| **Master** | A named mentor you've bonded with (Zeff, Koshiro, Jinbe, a Marine vice admiral) | ×2 | A bond tier ([07](07-people.md)) and their agreement; usually a quest |
| **Legend** | Rayleigh, Garp, Mihawk, the Kuja's Gloriosa, Hyogoro | ×2.5 | Story only: a destiny, a path or a rare event |

- **Teaching from above.** A teacher's sparring counts as a **fight** against the teacher's rating (see below, with "spar" stakes). Fighting someone far stronger is what makes a master worth more than a dojo.
- **Friendship training.** A sparring partner you're close to (a rival, a crewmate) gives sparring +25%, as in Umamusume. Zoro and Sanji kept each other growing.
- **Teachers don't break the wall by themselves.** Their sparring can, because sparring with someone stronger is a fight.

## 3. Fights

This is the big change. **A fight gives progress to every stat it used, scaled by how strong the opponent was.**

```
fight progress per stat = 6 × opponent factor × stakes × stat weight
fight XP                = 40 × opponent factor × stakes
```

**Opponent factor** (gap = opponent's combat rating − yours, from [14](14-power-benchmarks.md#combat-rating)):

| Gap | Factor | What it means |
|---|---|---|
| 15 or more below you | 0 | Nothing left to learn. No farming the weak. |
| 10 below | 0.3 | |
| 5 below | 1 | |
| Even | 2 | A real fight |
| 5 above | 3 | |
| 10 or more above | 4 | The fight that changes you, if you live |

**Stakes** ([08](08-power.md#stakes)): spar ×0.5, brawl ×1, battle ×1.25, deathmatch ×1.5. Real danger teaches more.

**Stat weights:** the two stats of the style you fought with at 1, Endurance at 1, Willpower at 0.5. A swordsman's fights build Strength and Agility; a Fishman Karate user's build Strength and Endurance.

**Past the wall.** Fight progress can raise a stat above the training wall, **but only against an opponent at least as strong as you** (factor 2 or more), **and only as far as that opponent's tier allows.** You grow only as strong as the people you fight, and bodies past 25 only exist in the top tiers ([14](14-power-benchmarks.md#canon-benchmarks)):

| To reach | You must fight someone rated at least | About as strong as |
|---|---|---|
| 26 | 52 (New World veteran) | Doflamingo |
| 27 | 66 (Elite) | Marco, Katakuri |
| 28 | 75 (Emperor / Admiral) | Luffy on the Onigashima rooftop (83) |
| 29 | 86 | The Admirals, Mihawk, the Emperors; Garp and Rayleigh in their 70s |
| 30 | 98 (Peak) | Garp, Roger, Whitebeard |

The gate is the opponent's rating, not the gap. This matters: a lopsided build (Strength 25, everything else weak) has a low rating, so ordinary brawlers count as "stronger", but none of them is strong enough to open a 26.

**The price.** Injury chance rises with the gap and the stakes. A bad loss means bedridden turns, which cost far more time than the fight gave. Fights also add fatigue (+10 for street fights, +2 for sparring). Losing still teaches, as Luffy's losses to Crocodile and Lucci did, but losing a deathmatch can end the life.

**Learning from your opponent.** Fighting someone with a Haki stage you don't have gives progress toward that stage's breakthrough. That's Luffy and Katakuri's future sight.

### Where fights come from

Fights shouldn't wait for one per slot. They come from three places:

| Source | When | Examples |
|---|---|---|
| **Activities** | You choose them | *Street fights* (12+, generated opponents near your rating, a small purse); *Spar* (with a teacher or friend); *Hunt bounties*; path activities (raids, patrols) |
| **Events** | The world brings them | A bar brawl, pirates raiding your village, a rival's challenge |
| **Arcs** | Canon and destinies | Arlong Park, Alabasta, Enies Lobby: the big jumps |

How often fights happen depends on where you are. East Blue is quiet, the Grand Line is dangerous, the New World throws strong people at you. The New World making people stronger is exactly how it works in canon.

## 4. Events and breakthroughs

Events already change stats. Two additions:

- **`progress` effects:** an event can grant training progress (for example "+40 Strength progress") rather than a flat point, so it stays meaningful at any score.
- **Breakthroughs** are flat points that ignore the wall ("+1 Strength, even past your limit"), plus Haki stage awakenings and techniques. They're rare and usually come after a big fight or a choice with a price.

## 5. Training arcs

A **training arc** is the timeskip: Luffy's two years on Rusukaina, Zoro's with Mihawk.

- **Pick** a teacher, a place and a length (3, 6, 12 or 24 months).
- **One click** resolves the whole arc. A montage summary in the log says what you learned.
- **While away:** both slots train under the teacher (×teacher, ×1.25 for focus), and the teacher's sparring counts as fights.
  - Random events are skipped.
  - Forced canon scenes where you are still interrupt.
  - Canon beats elsewhere happen without you.
- **At the end:** a guaranteed breakthrough in the teacher's specialty, if you meet its conditions.
- **The price:**
  - Bonds with everyone else fade a little.
  - Your money doesn't grow.
  - You miss whatever canon did in that time.

Arcs answer "too much to do and not enough time." They compress a big stretch of growth into one choice and let the clock run fast on purpose.

---

## The resulting pace

A calibration simulation (default human, Str 15, no fruit; Haki and style left out) gives these combat stats (STR / AGI / END / WIL):

| Build | 12 | 15 | 17 | 20 | 23 |
|---|---|---|---|---|---|
| **Training only**, no teacher, no fights | 18 / 15 / 17 / 15 | 20 / 17 / 20 / 18 | 20 / 18 / 20 / 19 | 21 / 19 / 21 / 20 | 22 / 20 / 22 / 21 |
| **Teachers**, never fights | 18 / 15 / 17 / 15 | 20 / 18 / 20 / 19 | 21 / 19 / 21 / 20 | 22 / 20 / 23 / 22 | 24 / 21 / 25 / 23 |
| **Pure power fighter** (dojo and sparring from 12, a master and fights from 15) | 18 / 15 / 17 / 15 | 21 / 20 / 21 / 19 | 23 / 22 / 23 / 21 | **26 / 25 / 26 / 23** | 27 / 26 / 27 / 24 |
| **Balanced life** (half the slots on work and living, occasional fights) | 16 / 14 / 15 / 14 | 18 / 15 / 18 / 16 | 19 / 16 / 19 / 17 | 21 / 20 / 21 / 20 | 22 / 21 / 23 / 21 |
| **Balanced life + a 2-year arc at 18** | 16 / 14 / 15 / 14 | 18 / 15 / 18 / 16 | 19 / 16 / 19 / 17 | **24 / 23 / 24 / 21** | 25 / 24 / 25 / 22 |

What this gives:

- **The fighter is a little ahead of [14](14-power-benchmarks.md)'s target** (24s at 20). With Haki and a style, that's a real fight with Kaido at 19–20, as decided. (This simulation predates the tier gates below; as built, fights only go past 25 against opponents rated 52+.)
- **The trainer plateaus.** Training alone is never enough for the top tiers. You need people or danger.
- **A balanced life isn't a dead end.** One training arc puts a cook-turned-fighter back in the race, just as two years with Rayleigh did for Luffy.
- **Not at 10:** nobody is past 18 before 12.

Willpower trails in every build because fights weight it at half. Meditation, Haki training and Willpower events fill it in.

## Why not two-week turns

Growth is the number of activities × what each one gives. Two-week turns alone wouldn't change it: the game moved to two-week turns later (2026-12-08), but with one activity each, so a month is still two activities and the pace here holds. The fix for growth was what an activity produces ([01](01-time-and-turns.md)).

---

## Build order

The growth core is small and doesn't need the people or fight systems to exist first, so it should come **before Phase 2** ([11](11-build-plan.md#roadmap)). The rest plugs into later phases.

| Step | When | Builds | Tests |
|---|---|---|---|
| **A. Growth core** | Built (Phase 1b) | `combatRating` (stats and level for now); one `addProgress(stat, amount, source)` with the wall rules per source; regimens; momentum; the *inspired* bonus; life-activity spillover; dojos as a sparring-only teacher tier (free); *Street fights* (generated opponents, opponent factor, injuries, a purse) as a stand-in for real fights; the `progress` event effect; XP rebalanced around fights; save v12 | The pace table above as fixtures: a trainer plateaus around 21–22 by 20, a fighter reaches 24+ by 20; nothing passes 25 without a fight or an event; opponents 15+ below give nothing |
| **B. People** | Phase 7 | Named masters and legends as teachers; sparring partners and friendship training; **training arcs** | Arc resolution; bond decay while away |
| **C. Power** | Phase 8 | The fight resolver feeds the same `addProgress`; learning Haki from opponents; style and fruit mastery through the same multipliers; techniques | Fight fixtures give the expected growth |

## What's built (step A)

The code is in `engine/growth.ts` and `engine/activities.ts`, tested in `src/test/growth.test.ts`. Where it differs from the plan above:

- **Regimens for every score.** Besides the four combat regimens: *Study charts* (Intellect + Willpower) and *Talk to sailors* (Charisma + Intellect). Style, Haki and fruit practice wait for Phase 8.
- **A dojo is for sparring, not drills** (changed 2026-12-08). It's free and doesn't multiply training; joining opens *Spar at the dojo* (students a little stronger than you, up to rating 30). Masters (×2) and legends (×2.5) will multiply the combat scores when they arrive with people (Phase 7). **Who can teach you is whoever is on your current island and able to** (decided 2026-12-08): with islands (Phase 2) and people (Phase 7), the dojo choice becomes the island's actual dojo, master or nobody. Until then a generic local dojo is offered everywhere, and joining or leaving it lives on the Fight tab next to sparring, not under every tab.
- **Sparring partners** are a little stronger than you (+0 to +6), up to the teacher's level: a dojo's best is rated 30, so a dojo stops teaching much in sparring once you're about a Paradise rookie.
- **Street fights** (12+): opponents from 6 below to 8 above your rating, never tougher than the region holds:

  | Region | Toughest street fighter |
  |---|---|
  | East Blue | 30 |
  | North, West, South Blue | 35 |
  | Sky islands, Calm Belt | 45 |
  | Paradise | 55 |
  | Fishman Island | 60 |
  | Mary Geoise | 70 |
  | New World | 90 |

  East Blue runs out of worthy opponents once you're rated about 30 (combat scores around 23), which is the push to sail once travel exists (Phase 2). Until then, an East Blue fighter stops at the wall.
  - **Win chance:** 1 ÷ (1 + e^(gap/4)), from 5% to 95%.
  - **A win** pays a purse (500 to 2,000 ฿ × (1 + opponent ÷ 10)).
  - **Injury:** 10% after a win; after a loss, 30% + 2% per point of gap. 15 damage or more means a month in bed.
- **Fatigue only bites when you push** (changed 2026-12-08, so steady play never spends turns resting). Each action's fatigue is the **whole** change for its two weeks, and it is the number its card shows: nothing recovers on its own behind the scenes, so the bar never jumps. Drills, study and odd jobs 0; sparring +2; dock work +4; street fights +10; *Live a little* −20; *Rest* −40. At **85 fatigue, training gives a quarter** (half past 70). Nothing is swapped for you: keep pushing and you collapse at 100. Being badly hurt (health under 30) closes strenuous actions until you heal.
- **Children's fights** (under 12) give half the progress and a tenth of the XP. Without this, a dojo kid was level 7 by 8.
- **The combat rating** is the four combat modifiers plus half the level for now. Haki (stages and experience within them), styles (unarmed or a weapon discipline, plus a second style for the fruitless), weapon grades and fruit mastery join it in Phase 8 ([14](14-power-benchmarks.md#combat-rating)).
- **A fight record** (street fights won and lost) shows on the character sheet (Abilities tab) and in the autopilot summaries ("got into street fights, winning 3 of 5 fights").

**Measured pace** (seed 3, plenty of money, a new regimen every three months; STR / AGI / END / WIL, rating, level):

| Build | 12 | 15 | 20 | 23 |
|---|---|---|---|---|
| Training only, both slots | 18/14/16/16 · 14 · 4 | 19/15/19/18 · 16 | 20/17/21/20 · 21 | 21/18/21/20 · 22 |
| Dojo from 6, drills + sparring, street fights from 15 (Loguetown) | 20/19/20/18 · 20 · 5 | 22/21/22/20 · 26 · 8 | 25/24/25/22 · 33 · 12 | 25/25/25/23 · 34 (East Blue's limit) |
| The same in Wano (New World) | 21/17/18/16 · 17 · 5 | 22/20/21/20 · 25 · 8 | 25/24/25/22 · 33 · 13 | At the wall (25s) · about 36 · 15 |

**Nobody passes 25 on street fights yet.** That takes opponents rated 52+, and without Haki (Phase 8) no one generated near your rating gets there. Until then only events go past the wall. The placeholder `example_random` event used to give a flat `strength +1` every couple of years, which carried a test character to 30. It now gives `strength progress +20`.

## Open questions

- **Dojo access:** for now every region has a dojo. When islands arrive (Phase 2), should only some have one?
- **East Blue's ceiling:** street fights there top out at rating 30. Is that the right push to leave, or should events bring stronger visitors (a Marine captain, a pirate crew passing through)?
- **Should momentum be shown?** A small "Strength drills: month 7, +20%" line in the turn panel makes consistency feel rewarded. (Built: the turn panel shows it.)

## Sources

- [Princess Maker 2 (Wikipedia)](https://en.wikipedia.org/wiki/Princess_Maker_2) and the [Princess Maker 2 stats guide](https://www.arrpeegeez.com/2023/12/princess-maker-2-walkthrough-stats-guide.html)
- [Monster Rancher training (fan wiki)](https://mymonsterrancher.fandom.com/wiki/Training) and [Alma's guide to raising monsters](https://almarsguides.com/Retro/Walkthroughs/Ps1/Games/MonsterRancher/Misc/HowToRaiseMonster/)
- [Umamusume URA training guide (Prydwen)](https://www.prydwen.gg/umamusume/guides/ura-training-guide) and [Siliconera's training guide](https://www.siliconera.com/how-to-train-and-build-umamusume-pretty-derby-characters/)
- [Kenshi martial arts and stronger opponent logic (fan wiki)](https://kenshi.fandom.com/wiki/Martial_Arts) and [a Kenshi combat levelling guide](https://gameplay.tips/guides/7339-kenshi.html)
- [Raph Koster, "Use-based systems"](https://www.raphkoster.com/?p=592) and [UESP: Skyrim levelling](https://en.uesp.net/wiki/Skyrim:Leveling)
- [Luffy's future sight against Katakuri (ComicBook)](https://comicbook.com/anime/news/one-piece-luffy-sees-the-future-anime) and [One Piece Wiki: Episode 869](https://onepiece.fandom.com/wiki/Episode_869)
