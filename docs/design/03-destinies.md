# 03 · Destinies

A **destiny** is the overarching goal your birthplace hands you: the tragedy you know is coming. It's a quest in stages, each with a window (a game date range) and a deadline. Miss a deadline and canon happens without you. Win, and canon bends.

Destinies are **optional**. You can ignore yours completely and do your own thing. Canon then plays out exactly as written, and the destiny closes as *Witnessed* or *Ignored*. Nothing punishes you for ignoring it, apart from what canon itself does (and canon can be cruel: stay in Flevance in 1508 and you burn with it).

## How a destiny works

- **Stages** unlock in order. Each has a *window* (when it can be worked on), a *deadline* (when canon resolves it without you), *objectives* (what you need to do or have), and *outcomes*.
- **Objectives** are made of things the game already tracks: being in a place in a date range, a stat or power tier, a relationship, a flag, money, or winning a scene.
- **Partial success is normal.** Most stages have three or four outcomes, not two. Saving Otohime but not stopping Hody is a different world from saving neither.
- **Each outcome sets canon milestones** ([05](05-canon.md)), which feed the tracker and reshape later arcs.
- **Destiny journal:** the UI shows the active stage, its window and deadline, what you know (from Foresight), and hints toward the objectives.
- **A destiny can change hands.** If you leave your birthplace and adopt another island's cause (by spending a lot of time there, or befriending its central NPC), that island's destiny can become a **secondary destiny**. You can only have one secondary destiny at a time.
- **Outcome tiers** for the whole destiny: **Fulfilled** (main goal achieved), **Changed** (some canon changed for the better, main goal missed), **Witnessed** (you were there, canon played out), **Ignored** (you weren't involved), **Worsened** (things went worse than canon because of you).

Stage windows below are game dates (see [01](01-time-and-turns.md#the-stretched-canon-calendar)).

---

## Ohara: The Light of Ohara

**Goal:** keep Ohara's knowledge alive and bring the true history to light, protecting Robin along the way (if you went with her).

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Survive the hunt** | 1502–1510 | Avoid capture through eight years of bounty hunters, betrayals and safe houses (scene chain); with Robin, keep her bond above 0 | *Survived together* (Robin's trust deepens and she's less broken in canon) · *Separated* (Robin is betrayed at 16 as canon; you lose track of her) · *Captured* (taken to Enies Lobby; an escape scene chain; very hard) |
| 2 | **The scholar's craft** | Any time | History 60+; read your first Poneglyph | Unlocks reading Poneglyphs; the Journalist truths open; the WG's hunt intensifies |
| 3 | **Robin's darkest years** | 1517–1522 | Reach Robin before she joins Baroque Works (1518), or within it | *Robin never joins Baroque Works* (big change to Alabasta) · *You join Baroque Works with her* (an insider for the Alabasta destiny) · *Canon* |
| 4 | **"I want to live!"** | Enies Lobby, May–Jun 1523 | Be at Enies Lobby, or prevent CP9 from taking Robin in the first place | *Robin rescued by you* · *Rescued by the Straw Hats (canon)* · *Robin taken* (if the Straw Hats are absent and you don't act; canon broken) |
| 5 | **The true history** | Act II onward | Read a Rio Poneglyph, or collect the Void Century truths ([04](04-paths.md#journalist)) | **Fulfilled**: the truth is known (to you, or to the world if you broadcast it) |

**Ignore it:** the Ohara survivor lives quietly. The World Government never stops hunting you, so ignoring it still means bounty hunters for life. Robin's canon is untouched.

**Secret branch:** *Saul is alive.* With `saul_warned` or by reaching Elbaf, you learn that Saul survived. Bringing Robin to him is a huge bond moment for her (tentative, depends on how the Elbaf arc uses this reunion).

---

## Flevance: The White City

**Goal:** survive Amber Lead Syndrome, and save who you can from the purge.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Warnings** | 1506–1507 | Convince Law's father (`trafalgar_warned`), save for a boat (`flevance_escape_plan`), or find a smuggler | Unlocks the evacuation choices in stage 2 |
| 2 | **The fall of Flevance** | 1508 (deadline: end of 1508) | Escape before the border closes, and decide whom to take | *Trafalgar family saved* (Law never joins Doflamingo; huge canon change, see below) · *Lami saved only* · *Escaped alone* · *Hid in the corpse pile with Law (canon)*: you end up with Law at the Donquixote Pirates · *Stayed*: you die in the purge (a death scene, but you are told clearly before choosing) |
| 3 | **A cure** | 1508–1513 (deadline: your 13th birthday) | One of: **Op-Op route** (be with Law and Corazon on Minion Island in 1511, so Law can cure you after eating the fruit) · **Kureha route** (reach Drum Island with 50,000,000 ฿ or a huge favour, plus Medicine 40) · **Self-cure** (Medicine 80 and rare ingredients from three islands) | *Cured* · *Death at 13* (already implemented as `AMBER_LEAD_DEATH_AGE`) |
| 4 | **Corazon** | 1511 | Be on Minion Island in 1511 | *Corazon survives* (a big change: Law's grudge against Doflamingo weakens; Corazon can become a Marine mentor or ally) · *Canon* |
| 5 | **The heart of the matter** | Dressrosa, Mar–Apr 1526 | See Doflamingo answer for Flevance's secret and Corazon's death | **Fulfilled** |

**What saving the Trafalgars does:** Law never meets Doflamingo, so he never has a reason to topple him. The Punk Hazard alliance doesn't happen, and Dressrosa needs someone else to set it off. The canon tracker marks *Law's story* as **broken**, and a new NPC fate opens: Dr. Trafalgar Law, a free doctor who might join *your* crew.

**Ignore it:** you can't really ignore this one. Staying in Flevance means death in 1508, and Amber Lead kills at 13. At minimum you have to escape and get cured.

---

## Loguetown: The Town of the Beginning and the End

**Goal:** Loguetown is a crossroads, not a tragedy. Its destiny is to *be there when the era begins.* It's the gentlest destiny, for players who want freedom.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Roger's echo** | 1506–1515 | Learn who in town remembers the Roger Pirates; collect three stories | Lore; a chance to learn Rayleigh lives on Sabaody |
| 2 | **The smoke and the sword** | 1515–1521 | Earn Smoker's respect, or his enmity; Kitetsu choice | Marine route hook (Smoker as mentor) or pirate route hook (Smoker as rival) |
| 3 | **The lightning** | Aug 1522 | Be in Loguetown when Buggy tries to execute Luffy | *Canon: lightning saves him* · *You save Luffy yourself* (the lightning still strikes; Dragon notices you) · *You stop Luffy from ever reaching the platform* · *You help Buggy* (big change: Luffy dies, or is saved by Dragon earlier, depending on the scene) |
| 4 | **The Grand Line** | After Aug 1522 | Enter the Grand Line | **Fulfilled**: *you followed the era out to sea* |

**Ignore it:** nothing bad happens. Loguetown is your home port.

---

## Baterilla: Fire Fist's Fate

**Goal:** save Portgas D. Ace from Marineford.

This is the most branching destiny in the game. Ace's death in canon sits at the end of a chain of causes, and you can break any link in that chain.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Find him** | 1506–1517 | Reach Dawn Island in East Blue; befriend Ace (and Sabo and Luffy) on Mt. Colubo | Bond with Ace; flag `asl_friend`. *Sworn sibling* (if you share the sake cups at the right scene) |
| 2 | **The Gray Terminal fire** | 1512 | Be in Goa Kingdom when the Gray Terminal is burned and Sabo sets sail | *Sabo is never shot* (Dragon never takes him; the Revolutionary chief of staff changes; Sabo stays with Ace) · *Canon*: Sabo "dies", rescued by Dragon |
| 3 | **Teach** | 1520–Jan 1522 | Be on the Whitebeard Pirates' ship, or warn Whitebeard, or deal with Teach yourself before he kills Thatch | *Thatch survives* (Ace never chases Teach; the whole Marineford chain is cut) · *Teach exposed and killed* (huge: no Blackbeard Pirates) · *Canon* |
| 4 | **Banaro Island** | May–Jun 1523 | Be with Ace when he fights Blackbeard | *Ace wins / escapes* · *You're captured with him* (Impel Down chain) · *Canon* |
| 5 | **Impel Down** | Sep 1523 | Break into Impel Down | *Ace rescued before Marineford* (no war, but the world changes; Whitebeard lives longer) · *Joined Luffy's breakout* |
| 6 | **Marineford** | Oct 1523 | Fight in the war | *Ace survives* · *Whitebeard survives* · *Both* · *Canon* · *You die in the war* |

**What saving Ace does:** keystone milestone *Ace dies at Marineford* becomes **prevented**. Luffy never breaks down, the 3D2Y message and two-year training are motivated differently, Jinbe joins Luffy for other reasons, and Blackbeard still takes the Tremor-Tremor Fruit if Whitebeard dies. If you save **both**, Blackbeard never gets the Tremor-Tremor, and Act II changes from top to bottom.

**Ignore it:** Ace dies in October 1523, as in canon.

---

## Alabasta: The Sand and the Rain

**Goal:** stop Crocodile.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **The hero of the desert** | 1506–1515 | Watch Crocodile become Alabasta's darling; collect clues about Rain Dinners and Baroque Works (Explore, Socialize, Investigate) | `baroque_works_suspected` |
| 2 | **Dance Powder** | 1519–1520 (deadline: the Nanohana incident) | Find and prove the Dance Powder plot (Intellect checks, infiltration); get evidence to Cobra, or to an honest Marine (Smoker) | *Exposed early* (the rebellion never forms; Crocodile flees or fights; huge change) · *Rumours only* · *Canon* |
| 3 | **Kohza** | 1520–1522 | Keep the rebellion from going to war (bond with Kohza, a convincing argument, or evidence) | *Rebellion stays peaceful* · *Canon* |
| 4 | **Vivi** | 1520–1522 | Protect Vivi in Baroque Works (if she infiltrates), or stop her needing to | *Vivi safe* · *Canon* · *Vivi exposed by you* (Worsened) |
| 5 | **Operation Utopia** | Nov–Dec 1522 | Defeat Crocodile (Sand-Sand Logia: needs water, Haki, or a power tier above his), or let the Straw Hats do it and help | **Fulfilled** (you beat him, or he's arrested on your evidence) · *Canon* (Luffy beats him) · *Crocodile wins* (if the Straw Hats are absent and you don't act: Alabasta falls, Cobra dies, Crocodile controls the kingdom; see [05](05-canon.md#absent-hero-outcomes)) |

**What stopping him early does:** Vivi never joins Baroque Works and never meets Luffy at Whiskey Peak. Robin is loose without a base. Luffy's first 100,000,000 ฿ bounty comes from somewhere else, or not at all. The canon tracker marks the *Alabasta* arc as **prevented**.

**Ignore it:** Crocodile is beaten by Luffy in December 1522, as in canon, if the Straw Hats are on track.

---

## Water 7: Tom's Trial

**Goal:** save Tom, and keep Pluton's blueprints out of the government's hands.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Apprentice** | 1506–1513 | Shipwrighting 40; bond with Tom, Iceburg, Franky | Shipwright training; an inside view of the blueprints |
| 2 | **Spandam's frame** | 1514 | Stop the battleship attack on Spandam's ship (Franky's ship is used to frame Tom), or get witnesses to the trial | *Tom acquitted* (Tom lives; Franky never becomes Franky; Iceburg's story changes) · *Tom taken, Franky saved from the Sea Train* · *Canon* |
| 3 | **CP9** | 1517–1523 | Discover CP9's infiltration (Lucci at Galley-La with his pigeon, Kaku, Kalifa as Iceburg's secretary, Blueno at the bar) | *Exposed* (Enies Lobby never happens as written) · *Canon* |
| 4 | **Enies Lobby** | May–Jun 1523 | Be at Enies Lobby; or destroy the blueprints yourself; or keep them safe | **Fulfilled** (the blueprints are safe or destroyed by your hand) · *Canon* (Franky burns them) · *Blueprints taken* (if the Straw Hats are absent: the WG gets Pluton's design; a very bad divergence) |

**Ignore it:** canon. Tom is executed after the Sea Train work. Franky rebuilds himself as a cyborg.

---

## Skypiea: The God of the Sky

**Goal:** stop Enel, and end the 400-year war between Skypieans and Shandia.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Mantra** | 1506–1515 | Train Observation Haki (called Mantra here); bond with Gan Fall, Wyper or both | Prepares you for Enel's Mantra |
| 2 | **The fall of Birka** | 1516 | Enel destroys Birka and comes down to Skypiea with his priests | *You stop Enel at the stairs* (very hard: Rumble-Rumble Logia; rubber, insulation, or Haki needed) · *Gan Fall warned*: a longer fight, and Gan Fall escapes · *Canon* |
| 3 | **Six years of God** | 1516–1522 | Survive Enel's rule; protect the Shandia from Enel's ordeals; build an alliance between the sides | Reconciliation progress |
| 4 | **Maxim** | Mar 1523 | Stop Enel's departure for the "endless Vearth" | **Fulfilled** (you beat him, or help Luffy) · *Canon* (Luffy beats him) · *Enel leaves* (if Luffy is absent: Skypiea is destroyed, Enel reaches the moon early) |
| 5 | **The Golden Bell** | After Enel | Ring the bell of Shandora; make the peace | **Fulfilled+** (Skypiea's peace) |

**Ignore it:** canon. Luffy beats Enel in March 1523 and the war ends.

---

## Amazon Lily: The Gorgon Sisters

**Goal:** free the Boa sisters, and become someone the Empress trusts.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **A Kuja warrior** | 1506–1512 | Train Haki (Kuja start); earn a place in the Kuja Pirates | Haki head start |
| 2 | **Mary Geoise** | 1506–1509 | Reach Mary Geoise (extremely hard from the Calm Belt) and free the sisters before Fisher Tiger, or be there for his raid | *Freed by you* (the sisters' bond becomes huge; Hancock's trust in the world is less broken) · *Canon* (freed by Fisher Tiger) |
| 3 | **The secret** | 1509–1511 | Keep the sisters' slave brands secret (Hancock's stone gaze, the "Gorgon" lie) | *Secret kept* |
| 4 | **Empress** | 1511+ | Rise in the Kuja Pirates; become one of the Empress's trusted | **Fulfilled** (Kuja commander) |
| 5 | **The man who came** | Sep 1523 | When Luffy arrives (or doesn't), decide whether Amazon Lily helps him reach Impel Down | Feeds *Fire Fist's Fate* and Impel Down |

**Ignore it:** canon.

---

## Fish-Man Island: Sun and Sea

**Goal:** fulfil Otohime's dream of fishmen and humans living together.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **The queen's signatures** | 1506–1514 | Help Otohime gather signatures (activity: *Gather signatures*; Charisma) | Signature count (feeds stage 3) |
| 2 | **The Sun Pirates** | 1509–1512 | Join or help Fisher Tiger; be at his deathbed in 1512 | *Tiger accepts blood* (only if a human he trusts offers it, and only with a very high bond; very rare) · *Canon* |
| 3 | **Gyoncorde Plaza** | 1514 (deadline) | Stop Otohime's assassination (Hody's plot, disguised as a human) | **Fulfilled (part 1)**: Otohime survives. A huge change: the petition reaches the Reverie early; Hody is exposed early · *Canon* |
| 4 | **Arlong** | 1513–1514 | Stop Arlong leaving for East Blue, or stop him taking Cocoyasi | *Arlong stopped* (Nami's backstory is erased; she may never become a thief, and the *Arlong Park* arc is prevented) · *Canon* |
| 5 | **Hody** | Jan 1526 | Stop Hody's coup | **Fulfilled (part 2)** |
| 6 | **The surface** | Act II | Get the petition accepted at the Reverie (1526) | **Fulfilled**: Otohime's dream |

**Ignore it:** canon.

---

## Mary Geoise: The Holy Land

**Goal:** this one is a choice, not a single goal. A Celestial Dragon can **embrace** the Holy Land (Holy Knight path), **reform** it from within, or **betray** it.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Childhood among gods** | 1506–1509 | How you treat your household's slaves; what you learn of the Empty Throne | Affinity toward embrace/reform/betray |
| 2 | **Fisher Tiger** | 1509 | During the raid: *help the slaves escape · defend your household · run* | *Helped* (betrayal track; Hancock's bond if you freed her) · *Defended* (Holy Knight affinity) |
| 3 | **Reveries** | 1512, 1516, 1520 | Attend; learn the politics; notice the Gorosei and the Empty Throne | Political standing; secrets |
| 4 | **The fork** | By age 18 | Choose: **Embrace** (Holy Knight path), **Reform** (a reformer noble; rare and dangerous), or **Fall** (renounce like Homing Donquixote; you lose everything and become hunted) | Path set |
| 5 | **Imu** | Act II onward | Learn the truth of the Empty Throne | **Fulfilled** (embrace: Imu's trust · reform: change the Holy Land's laws · betray: expose or overthrow Imu) |

**Ignore it:** you live as a pampered noble. That's the Civilian path in silk, and a hollow ending.

---

## Dressrosa: The Toy House

**Goal:** save Dressrosa from Doflamingo.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **The Riku kingdom** | 1506–1513 | Friends among the dwarves, Kyros, the royal family | Allies |
| 2 | **The night of the coup** | 1514 (deadline) | Warn Riku (needs `riku_warned` plus proof), resist Doflamingo's puppet strings, protect Scarlet | *Coup prevented* (Doflamingo needs another kingdom; huge change) · *Scarlet survives* · *Canon* |
| 3 | **Toys** | 1514+ | Avoid being turned into a toy by Sugar | *Free* · *Turned into a toy*: a special state in which you are forgotten by everyone, your relationships freeze, and you play a reduced toy life until Sugar is beaten. Endured with Kyros and the Tontatta. |
| 4 | **The SOP plan** | 1520–1526 | Organise the dwarves, Kyros, Rebecca's protection | Readiness for stage 5 |
| 5 | **The birdcage** | Mar–Apr 1526 | Defeat Doflamingo or help Luffy and Law do it | **Fulfilled** · *Canon* · *Doflamingo wins* (if the Straw Hats and Law are absent: Dressrosa stays his; the SMILE trade with Kaido continues forever) |

**Ignore it:** canon. You can be turned into a toy, which is canon's cruelty for a Dressrosa native.

---

## Elbaf: The Warriors of Elbaf

*Tentative: the Elbaf arc is still running, and this destiny needs revisiting when it ends.*

**Goal:** be a true warrior of Elbaf, and stand with the giants when the World Government comes for them.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Saul's pupil** | 1506–1520 | History and strength; the Elbaf warrior code | Lore; Saul bond |
| 2 | **The cursed prince** | To be defined | Loki's story (to be filled in from the manga) | |
| 3 | **Dorry and Brogy** | Any time | Visit Little Garden; end or honour their hundred-year duel | Elbaf honour |
| 4 | **The Holy Knights** | Mid-1527 | Defend Elbaf when the Holy Knights strike (tentative) | **Fulfilled** |

---

## Zou: Guardians of the Elephant

**Goal:** protect Zou, its Road Poneglyph and its people.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Day and night** | 1506–1520 | Reconcile Inuarashi and Nekomamushi (bonds with both; a joint scene) | *Reconciled* (Zou is stronger against Jack) |
| 2 | **Sulong** | Any time | Control Sulong form | Power |
| 3 | **Jack** | Late May 1526 (shortly before the Zou arc) | Fight off Jack's attack | **Fulfilled (part 1)**: Zou spared the poison gas · *Canon* (Zou devastated) |
| 4 | **Pedro** | Whole Cake Island, Jul–Aug 1526 | Save Pedro from his sacrifice at Whole Cake Island | **Fulfilled (part 2)** |
| 5 | **The Kozuki promise** | Wano, Dec 1526 | Fight at Onigashima under the full moon | **Fulfilled** |

---

## Wano: Dawn of Wano

**Goal:** overthrow Orochi and Kaido and open Wano's borders.

| # | Stage | Window | Objectives | Outcomes |
|---|---|---|---|---|
| 1 | **Okobore Town** | 1506–1514 | Survive; befriend Yasuie and Kozuki loyalists; train in the sword | Allies |
| 2 | **The raid of 1514** | 1514 | The failed samurai raid on Onigashima. Join, warn or prevent it | *Prevented* (loyalists survive for 1526) · *Canon* |
| 3 | **Yamato** | 1514–1526 | Reach Onigashima and meet Yamato, chained after declaring himself Oden | Bond with Yamato; insider knowledge |
| 4 | **Smiles and poison** | 1516–1526 | Sabotage the SMILE factory; expose the poisoned rivers | *Sabotaged* (fewer Gifters at Onigashima) |
| 5 | **Tonoyasu** | Nov 1526 (deadline) | Save Yasuie from execution | *Saved* |
| 6 | **The raid** | Dec 1526 | Fight at Onigashima | **Fulfilled** (Orochi and Kaido fall) · *Canon* (Luffy beats Kaido) · *Kaido wins* (if Luffy and the Kozuki allies are absent: Wano stays shut forever) |

**Ignore it:** canon. Wano is freed in December 1526.

---

## Writing new destinies

Any island can have a destiny: the template is the same. Good candidates for later: **Cocoyasi** (Nami's village; stop Arlong), **Syrup Village** (Kuro's plot), **Drum Island** (Hiriluk, Wapol), **Goa Kingdom** (the Gray Terminal fire), **Sabaody** (the auction house), **Punk Hazard** (Caesar's experiments on children), **Germa** (the Vinsmoke children), **Totto Land** (Big Mom's children), **Egghead** (Vegapunk), **Baltigo** (the Revolutionaries). The format is in [11](11-build-plan.md#destinies-and-quests).
