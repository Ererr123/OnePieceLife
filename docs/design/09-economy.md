# 09 · Money, fame and bounty

## Berries

Berries (฿) already exist. With monthly turns they need a real economy: income, upkeep and things worth buying.

### Monthly upkeep

Every month you pay **living costs** based on where you are and how you live:

| Lifestyle | Cost per month (guide) | Effect |
|---|---|---|
| **Destitute** | 0 | Health and morale drain; crime events |
| **Poor** | 3,000 ฿ | Small morale drain |
| **Modest** | 10,000 ฿ | Neutral |
| **Comfortable** | 40,000 ฿ | Morale +; better recovery |
| **Lavish** | 200,000 ฿+ | Morale ++; fame +; attracts thieves |

Islands multiply costs: Mary Geoise ×5, Sabaody ×2, Water 7 ×1.5, East Blue villages ×0.5. At sea, costs are **supplies** for the crew (food, water, repairs) instead.

**Children** (under 12) have no upkeep: they live with whoever's raising them, and the opening scene sets up a carer (an orphanage, a guardian, Dadan's bandits).

### Income

| Source | Typical monthly income | Notes |
|---|---|---|
| Odd jobs | 1,000–5,000 ฿ | From 8 |
| Jobs (dockhand, waiter, fisherman) | 5,000–20,000 ฿ | From 10–12 |
| Skilled jobs (shipwright, cook, doctor) | 20,000–100,000 ฿ | Need the subject |
| Marine salary | By rank: 5,000 ฿ (Chore Boy) to 2,000,000 ฿ (Admiral) | Monthly |
| Bounty rewards | The target's bounty | Bounty Hunters (and anyone who captures a pirate) |
| Raids and treasure | Highly variable | Pirates |
| Business profit | Varies | Civilians |
| Story fees | 10,000–10,000,000 ฿ per scoop | Journalists |
| Revolutionary stipend | Small | Revolutionaries |

## Net worth

**Net worth** = berries + business value + property + ships + treasure + carried Devil Fruits at market value. It's what the Civilian's billionaire goal measures, and it's shown on the character sheet.

## Businesses

Civilians (and anyone else with the money) can **buy or found** businesses.

| Business | Cost (guide) | Monthly profit | Needs |
|---|---|---|---|
| Food stall | 200,000 ฿ | 10–30,000 ฿ | Cooking 20 |
| Bar or restaurant | 2,000,000 ฿ | 50–300,000 ฿ | Cooking 40 or a cook |
| Shop | 1,000,000 ฿ | 30–150,000 ฿ | Charisma |
| Clinic | 5,000,000 ฿ | 100–500,000 ฿ | Medicine 50 |
| Shipyard | 50,000,000 ฿ | 1–5,000,000 ฿ | Shipwrighting 60, a port city |
| Trading company | 100,000,000 ฿ | 2–20,000,000 ฿ | Trade routes, ships |
| Casino (Rain Dinners-style) | 500,000,000 ฿ | 10–50,000,000 ฿ | A big city; underworld connections |

**Risks:** pirate raids (unless the island has protection), taxes from rulers, a tyrant taking over the island (Arlong, Doflamingo), Emperors demanding tribute, market events. **Protection:** pay the Marines, pay an Emperor (their flag protects you), or defend it yourself.

**Managing** a business is an activity (1 slot). Neglected businesses slowly lose value.

## Bounty

The **bounty** already exists (and shows on the wanted poster). In canon, a bounty isn't a price for crimes: it's the **World Government's measure of how dangerous you are**. Robin was worth 79,000,000 ฿ at eight because she could read Poneglyphs.

**What raises it:**

- Defeating famous people (a Warlord's defeat is worth a lot).
- Defying the World Government (Enies Lobby, punching a Celestial Dragon).
- Knowing forbidden things (Poneglyphs, Ohara).
- Your crew's notoriety.
- Big canon events you were part of.

**When it changes:** after an arc you were involved in, or after a notable act, the bounty is reviewed at the end of that month. A new poster is issued, shown with a toast.

**Wanted posters:** the existing poster shows "Dead or Alive". Some posters say **"Only Alive"** when the World Government wants the target alive (Sanji's post-Whole Cake Island poster did). The poster component should support this as a flag.

**Effects:** bounty hunters and Marines come looking. Higher bounties draw stronger hunters. Bounty also counts as **fame** among pirates.

## Fame

Separate from bounty: **fame** (0–100) is how widely known you are, by anyone, for anything. A famous cook, journalist, or Marine hero all have fame. It opens doors (audiences, recruits, prices) and closes others (you can't hide, and assassins find you).

## Factions

The game already has three reputation tracks (`marines`, `pirates`, `revolutionaries`). The full game needs more, because the world is more than three sides.

| Faction | Who | Notes |
|---|---|---|
| **Marines** | The Navy | Existing |
| **World Government** | CP agents, Five Elders, the WG's bureaucracy | Separate from the Marines: a SWORD Marine can be loved by the Marines and distrusted by the WG |
| **Celestial Dragons** | The World Nobles | Holy Knight path; Mary Geoise |
| **Revolutionaries** | Dragon's army | Existing |
| **Pirates (general)** | Pirate culture at large | Existing |
| **Whitebeard Pirates** | Until Marineford, then the remnants | Per-crew standing for Emperors |
| **Big Mom Pirates** | | |
| **Beasts Pirates** | Kaido | |
| **Red Hair Pirates** | Shanks | |
| **Blackbeard Pirates** | From Jan 1522 | |
| **Cross Guild** | From January 1527 | |
| **Straw Hat Pirates** | From Feb 1522 | Tracks Luffy's crew's view of you |
| **Underworld** | Doflamingo's brokers, black markets, Baroque Works | |
| **Citizens** | Ordinary people | Builds from good deeds; feeds fame |

Faction standing runs from -100 to 100. Many choices affect several factions at once. Saving Ace is +Whitebeard, +Straw Hats, -Marines, -WG.

## How this fits the current engine

- `berries`, `bounty`, `startingBounty` and `reputation` exist. `reputation` widens from 3 factions to the list above, with a migration that maps the old values across.
- New state: `fame`, `lifestyle`, `businesses`, `assets`, `ship`.
- Conditions gain `fame`, `netWorth`, a wider `reputation`; effects gain `fame`, `buyBusiness`, `posterOnlyAlive`.
- Monthly upkeep runs in the month tick ([01](01-time-and-turns.md#anatomy-of-a-month)).
