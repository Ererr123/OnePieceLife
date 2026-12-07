# 06 · World and sailing

The world is a **map of islands** connected by sea routes, and the Grand Line has its own rules. Where you are decides which activities, events, jobs, people and canon scenes you can reach.

## Location model

- **Current island:** the character has a `location` (an island id), separate from their birthplace. The region is derived from the island.
- **Islands** have: region, a population size (village, town, city, kingdom), services (shipyard, doctor, library, Marine base, black market, bar), jobs, notable NPCs (by date), an exploration % and its discoveries, local danger, cost of living, and a controlling faction that can change over time (Arlong over Cocoyasi from 1514; Doflamingo over Dressrosa from 1514; Big Mom's or Kaido's territory in the New World).
- **Regions:** the existing `REGIONS` list (`east_blue`, `west_blue`, `north_blue`, `south_blue`, `paradise`, `new_world`, `sky_island`, `calm_belt`, `red_line`, `fishman_island`).

## Island roster

A first list of islands for the map, grouped by region. **★** marks the current birthplaces. Each needs a data entry; content can be added to each over time.

| Region | Islands |
|---|---|
| **East Blue** | Dawn Island (Foosha Village, Goa Kingdom, Mt. Colubo, the Gray Terminal) · Shells Town · Orange Town · Gecko Islands (Syrup Village) · Baratie (a floating restaurant) · Conomi Islands (Cocoyasi, Arlong Park) · Loguetown ★ · Shimotsuki Village · Mirror Ball Island · Organ Islands |
| **West Blue** | Ohara ★ (destroyed 1502) · Ilusia Kingdom · Kano Country · Toroa Island |
| **North Blue** | Flevance ★ (destroyed 1508) · Minion Island · Spider Miles · Germa Kingdom (its fleet moves) · Lvneel Kingdom · Swallow Island |
| **South Blue** | Baterilla ★ · Sorbet Kingdom · Karate Island · Briss Kingdom · Kutsukku Island · St. Briss |
| **Paradise** | Reverse Mountain (Twin Capes, Crocus's lighthouse) · Cactus Island (Whiskey Peak) · Little Garden · Drum Island · Alabasta ★ · Jaya (Mock Town) · Long Ring Long Land · Water 7 ★ · Enies Lobby · St. Poplar · Pucci · San Faldo · Thriller Bark (moves in the Florian Triangle) · Sabaody Archipelago · Marineford |
| **Calm Belt** | Amazon Lily ★ · Impel Down · Rusukaina · Kuraigana Island (Mihawk's) |
| **Red Line** | Mary Geoise ★ · Red Port (Marine/WG crossing) |
| **Fish-Man Island** | Ryugu Kingdom ★ · Fish-Man District · Mermaid Cove · Sea Forest |
| **Sky islands** | Skypiea ★ (Angel Island, Upper Yard) · Birka (destroyed 1516) · Weatheria |
| **New World** | Punk Hazard · Dressrosa ★ · Green Bit · Zou ★ · Totto Land (Whole Cake Island and its islands) · Wano Country ★ (Flower Capital, Kuri, Ebisu Town, Onigashima) · Egghead · Elbaf ★ · Hachinosu (Blackbeard's base, after Marineford) · Sphinx (Whitebeard's home island) · Foodvalten · Raijin Island (Kaido-era battles) · Mogaro Kingdom · Marine New World HQ (former G-1, after the war) · Laugh Tale (endgame) |
| **Special** | Baltigo (Revolutionary HQ; abandoned after Blackbeard attacks it during the Two Years) · Momoiro Island / Kamabakka Kingdom (Revolutionary HQ later) · Boin Archipelago · Karakuri Island · Lulusia Kingdom (erased December 1526) · God Valley (erased 1486, gone) |

**Mobile islands:** Zou (Zunesha walks; you can't sail to Zou without a Vivre Card or a mink's guide), Thriller Bark (drifts in the Florian Triangle), the Germa fleet.

**Destroyed islands:** Ohara (after 1502), Flevance (after 1508; a ruin, quarantined), Birka (after 1516), God Valley (gone), Lulusia (after December 1526). Their entries change state on those dates.

## Navigation rules

The One Piece world's geography is a navigation puzzle, and the game keeps it.

| Rule | In game |
|---|---|
| **The four Blues** | Sail freely between islands within a Blue. Crossing to another Blue means crossing the Red Line or the Calm Belt. |
| **The Calm Belt** | No wind, and full of Sea Kings. Crossing needs a **seastone-coated hull** (Marine ships), **Sea King escort** (the Kuja's Yuda snakes, or a fishman crew), or a big risk (Sea King attack check every month). |
| **Entering the Grand Line** | From the four Blues: climb **Reverse Mountain** (needs a decent ship and a Navigation check). Marines use the Calm Belt with seastone hulls instead. |
| **The Log Pose (Paradise)** | Paradise is crossed by island-hopping with a Log Pose. Each island's magnetic field "sets" the Log Pose in a number of days, then it points to the next island. Seven routes from Reverse Mountain all converge on Sabaody (Fish-Man Island). **Eternal Poses** (bought or found) point to one island forever, and allow jumping. |
| **Going back** | Sailing "back" in the Grand Line needs an Eternal Pose or a Vivre Card. |
| **The Red Line** | Cross via **Fish-Man Island** (a coated ship from Sabaody descends to 10,000 m and comes up in the New World) or via **Mary Geoise** (the Red Port: WG and Marines only, or Celestial Dragons; pirates are refused). |
| **The New World Log Pose** | Three needles pointing to three islands. The strongest-pointing needle is the most dangerous. |
| **Sky islands** | Reached by the **Knock Up Stream** (Jaya; timing, a good ship, and luck) or with sky-island help. |
| **Laugh Tale** | Needs the four Road Poneglyphs read and a capable ship. Pirate King endgame. |
| **The Sea Train** | Water 7 ↔ Enies Lobby ↔ St. Poplar ↔ Pucci ↔ San Faldo. Fast and cheap, but only on its line. |
| **Gates of Justice** | Marine-only: the Tarai Current lets Marine ships move between Enies Lobby, Impel Down and Marineford. |

## Travel

**Setting sail:** choose a destination reachable from here under the rules above. The game shows:

- **Duration** (in months): base distance × the ship's speed × the crew's navigation.
- **Risk:** weather, Sea Kings, pirates or Marines (depending on your standing), getting lost.
- **Supplies needed:** food and water per crew member per month.

**At sea:** voyage months are still played. Both slots are filled with **shipboard activities** (train on deck, study, spar, fish, crew bonding, navigation practice), and sea events fire at a higher rate (storms, Sea Kings, other ships, castaways, drifting treasure, a ghost ship). Autopilot stops on any event.

**Durations (guide):**

| Leg | Months |
|---|---|
| Within a Blue (island to island) | 0.5–1 (one slot to one month) |
| Across a Blue | 1–2 |
| Reverse Mountain from the Blues | 1–2 |
| Island to island in Paradise (by Log Pose) | 0.5–1 |
| Paradise end to end | 6–9 |
| Sabaody → Fish-Man Island → the New World | 1 |
| New World island to island | 1–2 |
| Across the Calm Belt | 0.5 (with protection) |

Other ways to travel: passage on a merchant ship (pay; no control over route; can be raided), a Marine posting (free, with orders), stowing away (cheap and risky), Kuma's paw (one-way, to somewhere he chooses; a canon event, not a choice).

## Ships

| Ship | Crew | Notes |
|---|---|---|
| Rowboat | 1–2 | Blues only, in calm weather |
| Fishing boat | 2–4 | Blues; cheap |
| Caravel (Going Merry-class) | 4–12 | Can enter the Grand Line |
| Brig | 10–30 | Sturdy; standard pirate and merchant ship |
| Galleon | 30–200 | Big crew, slow, very sturdy |
| Adam-wood ship (Thousand Sunny-class) | Any | Legendary; needs Adam wood and a master shipwright |
| Marine warship | 100+ | Marines only; seastone hull |

**Upgrades:** cannons, figurehead, coating (for Fish-Man Island), Calm Belt seastone hull, sail quality, storage, a kitchen, an infirmary, a library, a Dial engine (Skypiea tech).

**Ship condition:** damaged in storms and fights; repaired by a shipwright (crew or in port). A ship at 0 condition sinks: a big scene.

## Crew

A crew is a group of NPCs who sail with you, from canon or generated. Each member has a **role**, **bond** with you, **loyalty** to the crew, and their own dream (which can drive events).

| Role | What they do |
|---|---|
| Captain | You (or someone else, if you joined their crew) |
| Navigator | Faster, safer voyages; reads Grand Line weather |
| Shipwright | Repairs at sea; upgrades |
| Cook | Supplies last longer; morale; food buffs |
| Doctor | Heals injuries faster; treats illness |
| Fighters (swordsman, brawler, sniper) | Combat strength |
| Musician | Morale |
| Archaeologist | Poneglyphs; ruins |
| Helmsman | Faster in rough seas |
| Lookout | Fewer surprise attacks |

**Recruiting:** generated recruits appear in ports (bars, job boards). Canon characters can be recruited when their story lets them (Usopp after Kaya, Chopper after Drum, Brook after Thriller Bark, etc.). Recruiting a canon Straw Hat before Luffy does breaks that milestone.

**Crew events:** mutinies, crewmates' backstories coming due, dreams achieved, deaths in battle.

## How this fits the current engine

- `character.region` exists today and is set from the birthplace. A new `character.location` (an island id) becomes the source of truth, and region derives from it.
- Islands become a content data file (`src/content/islands.ts`), and the existing `WorldMap.tsx` UI can show the current island and voyage.
- Conditions gain `location` and `atSea`; effects gain `moveTo` and `startVoyage` ([11](11-build-plan.md)).
