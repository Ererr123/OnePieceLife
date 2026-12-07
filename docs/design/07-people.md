# 07 · People and relationships

The MC is always an orphan (a decision already made): every relationship is earned in play. People are what turn a sandbox into a life: friends to protect, mentors to learn from, rivals to beat, crews to lead, and canon characters to save, or to kill.

## The NPC model

| Field | Meaning |
|---|---|
| `id` | e.g. `nico_robin`, or a generated id |
| `name`, `epithet` | "Nico Robin", "Devil Child" |
| `born` | Year (and month, if known) |
| `race`, `gender` | |
| `whereabouts` | A list of `{from, to, location}` entries: where they are in each period (see the roster below) |
| `fate` | Canon death or departure: date, place, cause, and the milestone it's tied to |
| `path` | Their allegiance over time (Robin: fugitive → Baroque Works → Straw Hat) |
| `power` | Power tier over time ([08](08-power.md)) |
| `teaches` | What they can teach as a mentor (styles, Haki, subjects) |
| `recruitable` | When and how they can join you |
| `tags` | `canon`, `film`, `generated`, `straw_hat`, `emperor`, `warlord`… |

**Generated NPCs** fill the world: a friend from your village, a rival recruit, a shopkeeper, a crewmate. They use the same model, with names from culture-based name lists (Wano names, Skypiean names, fishman names), and personalities from a small set of traits (brave, greedy, kind, proud, loyal, cowardly…).

## Bonds

Every NPC you know has a **bond** value from -100 to 100, plus optional flags.

| Bond | Tier | What it unlocks |
|---|---|---|
| -100 to -60 | **Nemesis** | They actively work against you; ambushes |
| -59 to -20 | **Enemy** | Hostile when you meet |
| -19 to 9 | **Stranger** | Neutral |
| 10 to 29 | **Acquaintance** | Small favours; they mention rumours |
| 30 to 59 | **Friend** | Help in a fight if nearby; teach basics |
| 60 to 84 | **Close friend** | Join you on dangerous quests; share secrets |
| 85 to 100 | **Nakama / family** | Will risk their life for you; can join your crew for good; their death is a major event |

**Special bonds** (flags on top of the number):

- **Rival:** competition counts as closeness. Rivals at high bond push each other's training (Zoro and Sanji).
- **Mentor:** someone teaching you. A mentor needs bond 30+ and their requirements met.
- **Sworn sibling:** the sake-cup ceremony (Ace, Sabo and Luffy). Permanent; a huge loss if broken.
- **Crewmate:** on your crew.
- **Partner:** a romantic relationship (see [Romance](#romance)).

**How bonds change:** *Socialize* (+), shared events, gifts, fighting side by side, saving them (++), betraying them (−−), your path (a Marine friend's bond falls if you become a pirate, unless they're Garp-like), absence (slow decay toward their tier's floor; Nakama never decay).

## Romance

Romance is in, **adults only**.

**The age rule.** Romance options exist only when **both** the MC and the other character are **18 or older on the game calendar**. The engine enforces this in one place: every romance condition and effect checks both ages, so no event can get around it by mistake. Before 18 a bond can only be friendship, rivalry or family, however high it goes.

**Canon characters become eligible when they turn 18 on the game calendar.** Because the calendar is stretched, that's often during canon itself:

| Character | Born | Eligible from (game calendar) |
|---|---|---|
| Monkey D. Luffy | 1505 | January 1523 (Act I, from the Jaya arc on) |
| Usopp | 1505 | 1523 |
| Nami | 1504 | 1522 |
| Nefertari Vivi | 1506 | 1524 (the Two Years) |
| Koby | 1506 | 1524 |
| Tony Tony Chopper | 1507 | Never (he's a reindeer with a child's heart; not a romance option) |
| Shirahoshi | 1508 | 1526 |
| Rebecca | 1508 | 1526 |
| Older canon characters (Zoro, Sanji, Robin, Law, Hancock, Smoker, Yamato…) | | Already adults when the MC turns 18 |

**Stages:** *Interested* → *Courting* → *Partners* → *Married* (optional). Each step needs a bond threshold (60 / 75 / 90), the other character's interest, and a scene. Both can say no.

**Character-true reactions.** Canon characters respond the way they would. Some are easy, some very hard, a few impossible:

- **Luffy** barely understands romance. Getting through takes a very high bond, a lot of patience, and special scenes. He'll also have Hancock's hostility to deal with.
- **Hancock** is devoted to Luffy, so she's unwinnable while that holds, and a serious rival if you pursue him.
- **Sanji** falls for everyone and commits to no one. Real romance needs his whole story first (Whole Cake Island).
- **Zoro** shrugs it off. Rivalry is the way in.

**Effects:** a partner is a Nakama-level bond with extra events: dates, jealousy, a partner in danger, a partner's dream colliding with yours, a partner on the other side of your path (a pirate in love with a Marine). Breakups and a partner's death are big events.

**Presentation:** non-explicit, fade to black. The romance is in the relationship, not the content rating.

**Canon impact:** a romance with a canon character can be a canon change (Luffy with a partner travels differently; Vivi married to a pirate is a scandal for Alabasta). These are tracked as small milestones.

## Mentors

Mentors are how you learn the special skills. Each has requirements and a location window.

| Mentor | Teaches | Where and when | Requirements |
|---|---|---|---|
| **Monkey D. Garp** | Fist of Love, Armament Haki, Marine fundamentals | Marine HQ; Foosha visits | Marine path or met in Foosha; bond 50 |
| **Silvers Rayleigh** | All three Haki, coating | Sabaody (Shakky's Bar) | Bond 60, *Paradise* tier, he must like you |
| **Dracule Mihawk** | Swordsmanship (master), Armament Haki | Kuraigana (after Marineford; or at sea) | A swordsman; *Supernova* tier; persistence |
| **Shimotsuki Koshiro** | Isshin-ryu (Zoro's dojo) | Shimotsuki Village | Childhood; a sword |
| **Zeff** | Black Leg style, cooking | Baratie (from 1513) | A cook; bond 40 |
| **Jinbe** | Fishman Karate, Fishman Jujutsu | Fish-Man Island, the Sun Pirates | Fishman/merfolk, or a deep bond for humans |
| **Koala** | Fishman Karate (human version) | The Revolutionary Army | Revolutionary |
| **Emporio Ivankov** | Horu-Horu hormone tricks, Okama Kenpo | Kamabakka; Impel Down | Revolutionary or met in Impel Down |
| **Kuja elders** | Kuja Haki, the bow | Amazon Lily | Kuja |
| **Gan Fall** | Mantra (Observation), Skypiean lance | Skypiea | Skypiean or friend |
| **Inuarashi / Nekomamushi** | Electro, Sulong control | Zou | Mink, or a friend |
| **Kozuki loyalists** (Kawamatsu, Denjiro) | Wano swordsmanship (Oden's style) | Wano | Wano native |
| **Ryuma's legend / Shimotsuki dojo** | Wano swordsmanship | Wano | |
| **Rob Lucci / CP9 trainers** | Rokushiki | Enies Lobby; CP9 | Marine or CP path; or as a prisoner (hard) |
| **Dr. Kureha** | Medicine (master) | Drum Island | Medicine 40; she has to tolerate you |
| **Tom / Iceburg** | Shipwrighting | Water 7 | Bond 30 |
| **Jaguar D. Saul / Clover** | History, Poneglyphs | Ohara (until 1502); Elbaf (Saul) | Ohara or Elbaf |
| **Sengoku / Zephyr (film)** | Marine instruction | Marine HQ | Marine; Zephyr is film content |
| **Generated masters** | Common styles | Many islands | Varies |

A mentor's lessons are an activity (*Train with [mentor]*, 1 slot) that adds progress far faster than training alone.

## The canon whereabouts roster

To meet canon characters, the game needs to know where they are and when. This is a first-pass roster of the most important people, in the canon or game calendar. Every NPC file needs its own whereabouts table; this is the summary.

| Character | Born | Whereabouts (canon/game dates) | Fate |
|---|---|---|---|
| **Monkey D. Luffy** | 1505 | Foosha Village; Mt. Colubo with Dadan (1512–1522); at sea from Feb 1522, following the arc calendar | — |
| **Portgas D. Ace** | Jan 1502 | Mt. Colubo with Dadan (to 1519); at sea from 1519; Whitebeard Pirates (2nd Division commander) from about 1520; chasing Teach from Jan 1522 | Marineford, Oct 1523 |
| **Sabo** | 1502 | Goa Kingdom (noble); Gray Terminal with Ace and Luffy; shot 1512; Revolutionary Army after | — |
| **Roronoa Zoro** | 1503 | Shimotsuki Village (to about 1517); wandering bounty hunter in East Blue; Shells Town (tied up, early 1522) | — |
| **Nami** | 1504 | Cocoyasi (from 1505); thief working for Arlong from 1514 | — |
| **Usopp** | 1505 | Syrup Village | — |
| **Sanji** | 1503 | Germa (to 1511); the Orbit; the rock (1513); Baratie (1513–1522) | — |
| **Tony Tony Chopper** | 1507 | Drum Island | — |
| **Nico Robin** | 1494 | Ohara (to 1502); on the run in the Blues (1502–1517); Grand Line (1517); Baroque Works (1518–1522) | — |
| **Franky (Cutty Flam)** | 1488 | Water 7; Tom's Workers; "dies" 1514; Franky Family from about 1514 | — |
| **Brook** | 1434 | Florian Triangle, alone on his ship (since about 1472); shadow stolen 1517 | — |
| **Jinbe** | 1478 | Fish-Man Island; Sun Pirates (1509); Warlord (about 1512–1523) | — |
| **Trafalgar Law** | 1498 | Flevance (to 1508); Donquixote Pirates (1508–1511); Heart Pirates from 1511 | — |
| **Koby** | 1506 | East Blue; Alvida's cabin boy (until Feb 1522); Marines after | — |
| **Smoker** | 1488 | Marine, Loguetown base (by 1522); G-5 later | — |
| **Monkey D. Garp** | 1446 | Marine HQ; visits Foosha and Mt. Colubo | — |
| **Shanks** | 1485 | Foosha Village (around 1511–1512); New World after; Emperor | — |
| **Edward Newgate (Whitebeard)** | 1450 | New World; the Moby Dick | Marineford, Oct 1523 |
| **Marshall D. Teach** | 1482 | Whitebeard Pirates (to Jan 1522); Blackbeard Pirates after; Hachinosu | — |
| **Charlotte Linlin (Big Mom)** | 1456 | Totto Land | — |
| **Kaido** | 1465 | Wano (Onigashima) | Defeated, Dec 1526 (canon) |
| **Donquixote Doflamingo** | 1483 | North Blue; Dressrosa (king from 1514) | Defeated and imprisoned, Apr 1526 (canon) |
| **Donquixote Rosinante (Corazon)** | 1485 | Donquixote Pirates (1507–1511), undercover Marine | Minion Island, 1511 |
| **Crocodile** | 1478 | Warlord (from about 1503); Alabasta (Rain Dinners, Rainbase) | Defeated Dec 1522 (canon) |
| **Boa Hancock** | 1493 | Amazon Lily; enslaved in Mary Geoise (1505–1509); Empress (about 1511) | — |
| **Bartholomew Kuma** | 1477 | South Blue (Sorbet Kingdom); Revolutionary; Warlord (1521); Pacifista conversion complete about 1525 | — |
| **Monkey D. Dragon** | 1467 | Revolutionary Army; Baltigo | — |
| **Emporio Ivankov** | — | Kamabakka; Impel Down Level 5.5 (hidden) | — |
| **Dracule Mihawk** | 1481 | At sea; Kuraigana | — |
| **Silvers Rayleigh** | 1446 | Sabaody (Shakky's Bar), working as a coater | — |
| **Nefertari Vivi** | Feb 1506 | Alabasta; Baroque Works (Miss Wednesday, about 1520–1522) | — |
| **Kohza** | 1498 | Alabasta (Yuba, then Katorea); rebel leader (1520–1522) | — |
| **Otohime** | — | Fish-Man Island | Gyoncorde Plaza, 1514 |
| **Fisher Tiger** | — | Fish-Man Island; Sun Pirates (1509–1512) | 1512 |
| **Hody Jones** | 1494 | Fish-Man District | Defeated, Jan 1526 (canon) |
| **Tom** | — | Water 7 | Executed, about 1514 (after his arrest) |
| **Rob Lucci** | 1494 | CP9; undercover at Galley-La (1517–1523) | — |
| **Enel** | 1492 | Birka; Skypiea (God, 1516–1523); the moon | Defeated Mar 1523 (canon) |
| **Gan Fall** | 1456 | Skypiea (God until 1516) | — |
| **Shimotsuki Yasuie** | — | Wano, Ebisu Town ("Tonoyasu") | Executed, Nov 1526 (game) |
| **Yamato** | 1496 | Onigashima | — |
| **Kozuki Hiyori** | 1498 | Wano (hidden; later Komurasaki the oiran) | — |
| **Kin'emon, Momonosuke, Kanjuro, Kiku, Raizo** | — | Time-jumped from 1504 → game 1526 (except Raizo: in Zou) | Kanjuro dies at Onigashima (canon) |
| **Dr. Vegapunk** | — | Egghead (and WG labs earlier) | Egghead, 1527 |
| **Jaguar D. Saul** | — | Ohara (to 1502), then Elbaf (hidden) | Alive (reveal in the Elbaf arc) |
| **Kuina** | 1502 | Shimotsuki Village | 1513 |
| **Bell-mère** | 1484 | Cocoyasi | Killed by Arlong, 1514 |
| **Dr. Hiriluk** | — | Drum Island | 1517 |
| **Thatch** | — | Whitebeard Pirates (4th Division commander) | Killed by Teach, Jan 1522 (game) |
| **Pedro** | — | Zou; Whole Cake Island | Whole Cake Island, Aug 1526 (game) |
| **Uta** *(film)* | 1503 | With the Red Hair Pirates (to 1512), incl. Foosha Village (about 1510–1512); Elegia with Gordon (1512 on) | Elegia, Feb 1527 (film) |
| **Shiki** *(film)* | — | Impel Down (to about 1502); Merveille, hidden in the sky | Defeated, Jul 1523 (film) |
| **Zephyr** *(film)* | — | Marine HQ, as an instructor; Neo Marines later | Jan 1526 (film) |
| **Gild Tesoro** *(film)* | — | Mary Geoise (as a slave); the Gran Tesoro | Defeated, May 1526 (film) |
| **Douglas Bullet** *(film)* | — | Roger Pirates; Impel Down Level 6 | Defeated, Sep 1526 (film) |

Birth years are from the Library of Ohara's timeline and the characters' stated ages (where the source didn't give one, it's derived from age at canon). Every entry in this table should be **checked against the Library of Ohara again when its NPC file is written**, since some of these are derived.

## Canon deaths you can prevent

Each canon death is a **milestone**. Saving the person is a destiny stage or a free action, and it changes canon. The table lists each death and what saving them takes.

| Death | When | Saving them needs | What it changes |
|---|---|---|---|
| Olvia | 1502, Ohara | (Ohara route) can't be saved; a goodbye is possible | — |
| Oden | 1504 | Before any MC awakens: can't be saved | — |
| Flevance's people | 1508 | Evacuation (Flevance destiny) | Law's story |
| Corazon | 1511 | Be on Minion Island; beat Doflamingo's crew | Law; Dressrosa |
| Fisher Tiger | 1512 | A blood donor he trusts | Arlong's grudge; Koala |
| Kuina | 1513 | Be at the dojo; a tumble down the stairs | Zoro's promise (weaker) |
| Bell-mère | 1514 | Be in Cocoyasi; fight Arlong's crew | Nami's story |
| Otohime | 1514 | Fish-Man Island destiny | Fish-Man Island's future |
| Tom | 1514 | Water 7 destiny | Franky |
| Scarlet | 1514 | Dressrosa destiny | Rebecca, Kyros |
| Hiriluk | 1517 | Get to Drum Island; cure his illness, or stop Wapol's trick | Chopper's motivation |
| Thatch | Jan 1522 | Be on the Moby Dick | Ace's fate, Blackbeard's power |
| Ace | Oct 1523 | Baterilla destiny, or any player who goes to war | Everything |
| Whitebeard | Oct 1523 | Survive Akainu, Teach, and the illness | Blackbeard's power |
| Pedro | Aug 1526 | Be at Whole Cake Island | Zou |
| Yasuie | Nov 1526 | Wano destiny | Wano |
| Kanjuro's victims | Dec 1526 | Expose Kanjuro early (you know he's a traitor) | Wano raid |
| Vegapunk | 1527 | Egghead | The broadcast |

And the reverse: you can **kill** canon characters (a pirate MC killing a Marine, a Marine killing Luffy). Every canon NPC has a fate entry; killing them sets their milestone to *broken*.

## Rivals

Each life gets one or two **generated rivals**, people from your birthplace or path with their own ambitions. They grow alongside you (power, rank, bounty), cross your path at intervals, and can become friends or enemies. Their outcome goes in your epilogue.

## How this fits the current engine

New state: `npcs: Record<NpcId, { bond, met, alive, flags }>`. NPC definitions live in content files (`src/content/npcs/*.md` or `.ts`). Conditions gain `npc: { id, bond: range, met, alive }`; effects gain `bond`, `meet`, `killNpc`, `recruit` ([11](11-build-plan.md)).
