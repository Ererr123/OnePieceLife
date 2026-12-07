# 10 · Endings

A life ends in one of three ways: you **retire**, you **die**, or you **abandon** it. Each produces an epilogue, a score and prestige.

## The flow

```
Path goal completed ──► "Your legend is complete."  ──► Retire now  ──► Path ending + epilogue
                                                    └─► Continue   ──► (retire any time later)
Death ───────────────────────────────────────────────────────────────► Death epilogue
Age 50+ without the goal ────► Quiet retirement (optional, lesser ending)
Abandon (menu) ──────────────────────────────────────────────────────► No ending bonus
```

- **Completing your path goal** fires a big scene: *your legend is complete*. You choose **Retire** (the game ends with your path ending) or **Continue** (keep playing; the ending is banked, and a *Retire* button appears in the menu for the rest of your life).
- **After continuing**, anything further you achieve adds to the epilogue and score. Dying after completing the goal still gives the path ending, with a death coda ("…and died as they lived").
- **Quiet retirement** (from age 50, without the goal): a lesser ending, with a smaller score. See [Open question 1](README.md#open-questions).
- **Abandon:** end the life from the menu. No ending, minimal prestige.

## Path endings

| Path | Ending | Condition |
|---|---|---|
| Marine | **Absolute Victory** | Every Supernova and every Emperor defeated |
| Marine (alt) | *Fleet Admiral* · *Hero of the Marines* · *True Justice* | See [04](04-paths.md#marine) |
| Pirate | **Your dream** (King of the Pirates, World's Greatest Swordsman, All Blue…) | See [04](04-paths.md#pirate) |
| Civilian | **Billionaire** | Net worth 1,000,000,000 ฿ |
| Bounty Hunter | **Hunter of Legends** | 10,000,000,000 ฿ in captures, incl. an Emperor and a Supernova |
| Holy Knight | **Right Hand of God** | Supreme Commander, Imu's full trust |
| Holy Knight (alt) | **Deicide** | Overthrow Imu |
| Revolutionary | **Dawn of the World** | The World Government falls |
| Journalist | **The Great Disclosure** | All twelve truths published |
| Freeman | **A Life of My Own** | Five bucket-list goals, then retirement |

## Secret and special endings

Not tied to a path; they replace or crown the path ending when their conditions are met.

| Ending | Condition |
|---|---|
| **The New Joy Boy** | Find the One Piece and free the world (King of the Pirates, plus the WG falls) |
| **The Pirate Who Overthrew God** | A pirate who kills Imu |
| **Admiral of Peace** | A Marine who ends the Celestial Dragons' rule and keeps the Marines |
| **Canon Guardian** | Live to the end of Act II with divergence *Pristine* |
| **Breaker of Fate** | Global divergence *Shattered* |
| **The World Without Luffy** | Luffy dies, and you become the hero slot (see [05](05-canon.md#the-hero-slot)) and finish your path |
| **The Toy Who Remembered** | Turned into a toy in Dressrosa and freed, then complete your path |
| **Erased** | Be on Lulusia when the Mother Flame strikes (a death ending) |
| **Vessel** | A Holy Knight whose leash reaches maximum *without* consenting: Imu takes you over (a dark ending) |
| **Old Age** | Die of old age past 100 (giants and fishmen differ) |

## Death

Death is final (one save per life, as now; see [Open question 2](README.md#open-questions)). The death screen already exists (`DeathScreen.tsx`). It expands into a full epilogue:

- **Cause** ("Killed by Admiral Akainu at Marineford").
- **What you left behind**: your crew, friends, students, businesses, and what happened to them.
- **The canon tracker's verdict**: how the world turned out.

## The epilogue

Every ending generates an epilogue: a short sequence of cards.

1. **The ending itself**: a title card ("King of the Pirates") with a paragraph.
2. **Your life**: born, awakened, path, key moments (pulled from the log and milestones).
3. **The people**: what became of your closest bonds (written per NPC, with fallbacks: "Nico Robin lived to see the true history published").
4. **The world**: canon tracker summary; what changed and what that meant ("Alabasta is free, and Crocodile is in Impel Down. Vivi never left home.").
5. **The score**.

## Score and prestige

The existing meta system (prestige, achievements, best bounty, oldest age) carries on. The life's score adds up:

| Factor | Points |
|---|---|
| Path ending | Large; secret endings more |
| Path rank reached | Medium |
| Destiny outcome | Fulfilled > Changed > Witnessed > Ignored |
| Canon divergence | Points for either extreme: *Pristine* or *Shattered* (the existing `changed_*` bonus folds into this) |
| Bounty (earned beyond the starting bounty), fame, net worth | Scaled |
| Bonds | Nakama and close friends at the end |
| Achievements | Each new one |
| Age at death or retirement | Small |

Prestige converts from the score, capped per life as now (`MAX_PRESTIGE_POINTS`).

## How this fits the current engine

- `alive`, `causeOfDeath`, `DeathScreen.tsx` and the meta state (`engine/meta.ts`) exist.
- New state: `endingsBanked`, `retired`, `ending` (the id of the ending chosen).
- Endings are content (`src/content/endings/*.md`): conditions, title, epilogue templates.
