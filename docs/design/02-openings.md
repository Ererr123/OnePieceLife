# 02 · Reincarnation openings

Every life begins with an **awakening scene**: the moment, at six years old, when the memories of your past life flood back. It's a short interactive **scene** (a chain of events played back to back, with no time passing) that does three things:

1. **Shows where you are**: the place, the year, and what's happening there right now.
2. **Lets you react with what you know**: you remember the story, and the scene gives you a chance to act on that immediately.
3. **Sets you up**: starting flags, relationships, your destiny's first stage ([03](03-destinies.md)), and sometimes a wound, an item or a bounty.

Every birthplace has its own scene. **Overlays** then add extra beats for your race, past life, Will of D. and a starting Devil Fruit, so a Lunarian born in Loguetown gets a different opening from a human born there.

## Scene structure (for writers)

- **3–6 beats** per scene. Each beat is a short paragraph plus 2–4 choices.
- At least one choice per scene should **use your future knowledge** ("You remember what happens to the refugee ship…").
- **No game-over in the first scene.** The worst a bad choice can do is a lasting wound, a lost ally, a worse start, or a canon change you didn't want.
- The last beat always ends with an **orientation card**: where you are, who you know, what your memories tell you is coming (the first Foresight entries), and the destiny you've been handed.
- Overlay beats slot in right after the opening's first beat (format in [Writing events](../WRITING_EVENTS.md#scenes)).

Below, each birthplace lists its **setting**, **beats**, **flags and results**, and how it **hands off** to the destiny.

**Built (placeholders).** Every opening below is one scene in `src/content/events/openings/`, one file per birthplace, plus one overlay scene (`overlays.md`). Beats flow down the file; branches rejoin the main line ([format](../WRITING_EVENTS.md#scenes)). The text is placeholder, to be rewritten in the Workshop. Bonds aren't built yet (Phase 7), so "bond +N" is a flag for now (`met_kohza`, `law_friend`…). Each opening also has one choice that uses a starting Devil Fruit.

### Timeline review (2026-12-08)

Checked against the stretched calendar in [01](01-time-and-turns.md#the-stretched-canon-calendar). Fixed in the text below and in the placeholders:

- **Openings play in your birth month** (any month of 1506, or 1502 for Ohara). Beats tied to a date were reworded. Loguetown's night is an ordinary night, not the anniversary of Roger's execution. Water 7's Aqua Laguna is talked about, not happening. Alabasta has a separate first beat for January, before Vivi is born on 2 February.
- **Ohara:** Kuzan is a **Vice Admiral** in 1502; he becomes Admiral Aokiji later.
- **Alabasta:** the Suna Suna Clan forms around **1511** (Vivi's flashback is 11 years before 1522, when she's about 5), so in 1506 Kohza is a small child and there's no clan yet. Toto digs at Yuba only once the drought comes.
- **Skypiea:** Conis is about **2** in 1506 (19 in 1523) and Wyper about **5** (22 in 1523). The Dial girl is unnamed; Wyper is a boy your age among the Shandia.
- **Fish-Man Island:** Fisher Tiger has been away for years before his 1509 raid, so the district talks about him instead of meeting him.
- **Wano:** no **Gifters** in 1506. SMILEs come decades later, so the Beast Pirates are ordinary pirates.
- **The MC is an orphan:** "your carer" (Flevance), "the old woman who raised you" (Baterilla) and "your guardian" (Mary Geoise) became a doctor, an old woman from the village, and the noble house that took you in.

**Still unconfirmed** (kept, but worth checking before the real text is written): Smoker in Loguetown at 18; the year of Otohime's visit to the Fish-Man District; the Flevance festival; everything in Elbaf (when Saul arrived and whether he teaches, whether King Harald is alive in 1506).

**Decided (2026-12-08):**
- **Robin's friendship lasts** even if you part ways at the end of the Ohara opening: `robin_ally` stays, and parting sets `ohara_parted_from_robin`.
- **A Tontatta born in Dressrosa has their own start:** they wake on Green Bit and go on a night supply run into town, then join the human scene at the Colosseum.

---

## Ohara · West Blue · 1502 (Ohara MC born 1496)

**Setting.** The Buster Call has begun. Warships ring the island, the Tree of Knowledge is burning, and the scholars are throwing books into the lake to save them. Nico Robin is eight. You are six, and you have just remembered everything.

**Beats.**
1. **Smoke.** You wake on the floor of a library annex, coughing, with the roof on fire. Memories crash in: your old life, your death, and *this* place. You know the name Ohara, and you know what today is.
   - *Run for the door.*
   - *Grab the nearest book.* (+1 History; flag `ohara_book_saved`; you are slower to get out)
   - *Shout for help.* (draws a scholar, who carries you out; or a Marine, if unlucky)
2. **The girl.** Outside, a dark-haired girl grabs your wrist: "Don't just stand there!" It's Robin. She is dragging you toward the shore.
   - *Go with her.*
   - *Pull her toward the Tree of Knowledge: "Your mother's in there."* Olvia is inside with Professor Clover. You know she dies, and that Robin never sees her again. (Charisma or Willpower check: Robin gets one last glimpse of her mother; bond with Robin +20. It costs time: Marines close in, and you take a burn, health -10.)
   - *Break away and run on your own.* (Robin's canon escape plays out without you; bond with Robin starts at 0.)
3. **The giant.** At the beach, Jaguar D. Saul, the giant ex-Vice Admiral, shields Robin, laughing his "dereshishi" laugh to calm her. Then Vice Admiral Kuzan (the future Admiral Aokiji) arrives.
   - *Hide behind the rocks.*
   - *Stand next to Saul.* (Kuzan notices you; later, he lets you go along with Robin. Flag `aokiji_spared_you`.)
   - *Warn Saul, "He'll freeze you!"* Saul fights anyway, as in canon, but your warning gives him a split second. Flag `saul_warned`, which feeds a later Elbaf reveal (Saul survives in canon too; see the Elbaf destiny).
4. **The refugee ship.** Civilians are crowding onto an evacuation ship. You remember that Vice Admiral Sakazuki destroys it, because one scholar *might* be aboard.
   - *Warn them off the ship* (Charisma, DC 15): a handful of families flee into the hills and survive. Flag `ohara_refugees_saved` (+2 small canon change). They become NPCs: Ohara survivors who later help a Journalist or Revolutionary.
   - *Say nothing and keep running.*
   - *Try to board it anyway* (your memories scream at you not to): a very hard Agility check, DC 25. On failure you're thrown into the water as it sinks: health -40, but alive, and you wash up with Robin.
5. **Adrift.** Kuzan lets a small boat drift free with Robin in it.
   - *Go with Robin.* Flags `robin_ally` and `robin_on_the_run_together`. Your next 20 years are tied to hers: shared bounty pressure, betrayals, shelters. This is the hardest and richest route.
   - *Let her go alone, and hide on Ohara's far shore until the fleet leaves.* Robin's canon plays out. You keep `ohara_survivor`, and Robin stays your friend (`robin_ally`) wherever she goes. Flag `ohara_parted_from_robin`. A lower-profile start, with a lower bounty pressure modifier.
6. **Orientation card.** A 79,000,000 ฿ bounty on a six-year-old. The World Government wants you dead. You can read Poneglyphs (with *History* study). Foresight entries: *Robin joins Baroque Works (1518)*, *Crocodile falls (late 1522)*, *Enies Lobby (1523)*.

**Destiny handed off:** *The Light of Ohara* ([03](03-destinies.md#ohara-the-light-of-ohara)).

---

## Flevance · North Blue · 1506

**Setting.** The White City, two years before it burns. The amber lead that made it rich is poisoning everyone. White patches are showing on your skin. Trafalgar Law is eight; his father is the city's best doctor; his little sister Lami is already sick.

**Beats.**
1. **White.** You wake in a hospital bed. A doctor with tired eyes is checking the white patches on your arm. He calls them "probably nothing." The memories come, and you know exactly what it is, and that Flevance is quarantined and burned in two years.
2. **The doctor's son.** A sharp-eyed boy with a spotted hat is reading medical books by the window. Law.
   - *Talk to him about the sickness.* (Bond with Law +10; Intellect check: he's impressed that you know symptoms most adults don't. Flag `law_friend`.)
   - *Ask the doctor what amber lead does.* (He doesn't know yet, and the government doctors keep telling him not to worry.)
   - *Stay quiet. Nobody will believe a six-year-old.*
3. **The festival.** Flevance celebrates the founding of the White City. Everything is white and beautiful. Lami gives you a flower.
   - *Tell Law's father the truth: the government knows and will seal the border.* (Hard Charisma check, DC 20. Success: he starts quietly writing to doctors abroad. Flag `trafalgar_warned`, which opens the destiny branch to evacuate the Trafalgar family before 1508.)
   - *Start saving money for an escape boat.* (Flag `flevance_escape_plan`)
   - *Enjoy the festival. You're six.* (Morale +, and a calmer start)
4. **Orientation card.** Amber Lead Syndrome: fatal at 13 unless cured. Flevance falls in 1508, when you are 8. Foresight entries: *Corazon dies on Minion Island (1511)*, *the Op-Op Fruit (1511)*.

**Destiny handed off:** *The White City* ([03](03-destinies.md#flevance-the-white-city)).

---

## Loguetown · East Blue · 1506

**Setting.** Six years after Gold Roger's execution, the town still lives off it. Pirate fans come to see the platform. A young Marine named Smoker (about 18) is already making a name for himself chasing them.

**Beats.**
1. **The platform.** You wake up sweeping the steps of a weapons shop facing the execution square, Ipponmatsu's. The memories hit you mid-sweep: Roger, the lightning, the One Piece.
2. **The barrel.** In the bargain barrel sits a sword the owner calls cursed: the Sandai Kitetsu.
   - *Pick it up.* (A Willpower check against its curse: on success, flag `kitetsu_touched`; Ipponmatsu says "come back when you're older." On failure, a cut, health -5.)
   - *Leave it. You know who it belongs to.* (Flag `kitetsu_left_for_zoro`)
3. **The chase.** A pirate barrels through the square with Smoker behind him.
   - *Trip the pirate.* (Agility check: Smoker nods at you. Bond with Smoker +10; marine affinity +.)
   - *Help the pirate hide.* (Pirate affinity +, and a friend in the pirate underworld)
   - *Stay out of it.*
4. **The tavern.** That night, drunks argue over what Roger meant. An old man claims he was there.
   - *Ask about Roger's last words.* (Lore, and a small chance of meeting someone who knew the Roger Pirates)
   - *Climb the platform in the dark.* (Flag `stood_on_the_platform`, which pays off when Luffy is nearly executed there)
5. **Orientation card.** Foosha Village is a short voyage away. Luffy leaves in February 1522. Foresight entries: *Buggy's execution attempt and the lightning (August 1522)*, *Smoker vs. Luffy*, *Dragon in Loguetown*.

**Destiny handed off:** *The Town of the Beginning and the End* ([03](03-destinies.md#loguetown-the-town-of-the-beginning-and-the-end)).

---

## Baterilla · South Blue · 1506

**Setting.** A quiet island with a terrible recent past. After Roger's death the Marines combed it for his child and killed newborns and pregnant women. You were born in 1500, right in that hunt. Your mother hid your birth and did not survive it.

**Beats.**
1. **The grave.** You wake beside a small grave on a cliff above the sea. An old woman from the village says it belongs to "a brave woman named Rouge, who carried her child for twenty months." The memories come. You know whose child that was.
2. **The hunt.** The old woman shows you your mother's hiding place: a cellar under the floorboards.
   - *Ask about your mother.* (Morale -, Willpower +1; flag `mother_hid_you`)
   - *Ask about Rouge's son.* ("Taken away by a Marine with a fist like a cannonball." Garp. Flag `knows_ace_with_garp`.)
3. **A Marine visit.** A Marine patrol stops at the village, still asking about the hunt years later.
   - *Lie convincingly* (Charisma DC 12).
   - *Hide.*
   - *Spit at them.* (Marine reputation -5, pirate affinity +, and a talk from the old woman about anger)
4. **Orientation card.** Ace lives with Garp's mountain bandits on Dawn Island in East Blue, four years old. He sets sail in 1519 and dies at Marineford in October 1523. Foresight entries: *Sabo shot by a Celestial Dragon (1512)*, *Thatch killed by Teach (January 1522)*, *Marineford (October 1523)*.

**Destiny handed off:** *Fire Fist's Fate* ([03](03-destinies.md#baterilla-fire-fists-fate)).

---

## Alabasta · Paradise · 1506

**Setting.** A peaceful desert kingdom. On 2 February the royal family celebrates the birth of Princess Nefertari Vivi. Crocodile is a Warlord, and a hero in waiting.

**Beats.**
1. **Fireworks.** You wake on a rooftop in Alubarna; the capital is in love with its new princess. (Born in January, you wake while it's still waiting for her.) The memories come: this princess, this kingdom, and the drought that will nearly kill it.
2. **The boy.** A boy about your age named Kohza is shouting at a palace guard. (The Suna Suna Clan, his gang with Vivi, comes around 1511.)
   - *Make friends with him.* (Flag `kohza_friend`. Kohza later leads the rebellion: this friendship can stop it.)
   - *Head to the palace gates for a look at the King.* (Meet Captain Chaka or Pell; marine-style affinity +)
3. **The water seller.** In a market, an old man (Toto, Kohza's father) talks about the canals and the rain.
   - *Ask him how the kingdom gets its rain.* (Intellect: you learn how normal rainfall looks, which matters later when it stops.)
   - *Tell him to dig deeper wells "in case."* (He laughs, but remembers.)
4. **Orientation card.** Crocodile's Baroque Works starts stealing Alabasta's rain with Dance Powder in 1519. The Nanohana incident is in 1520. Foresight entries: *Robin joins Baroque Works (1518)*, *Vivi infiltrates Baroque Works (around 1520)*, *Alabasta's climax (November–December 1522)*.

**Destiny handed off:** *Stop Crocodile* ([03](03-destinies.md#alabasta-the-sand-and-the-rain)).

---

## Water 7 · Paradise · 1506

**Setting.** Tom's Workers' shipyard. Tom, the fishman who built Roger's ship, is serving a suspended death sentence while he finishes the Sea Train. His apprentices are Iceburg and a reckless young Cutty Flam, the future Franky (about 18).

**Beats.**
1. **Sawdust.** You wake under an upturned hull with a hammer in your hand. The memories come: Tom, the Sea Train, Enies Lobby.
2. **Tom.** A huge fishman laughs: "Don! Another stray!"
   - *Ask to be his apprentice.* (Bond with Tom +15; Shipwrighting study unlocked; flag `tom_apprentice`)
   - *Ask about the Oro Jackson.* (Tom winks. Flag `heard_of_oro_jackson`.)
3. **The battleship boy.** Cutty Flam is building battleships and selling them to anyone who pays.
   - *Help him.* (Bond with Franky +10; engineering)
   - *Warn him: one of those ships will be used to frame Tom.* (He doesn't believe you. Flag `franky_warned`, which matters in 1514.)
4. **Aqua Laguna.** Marks on the shipyard wall show where the yearly tidal wave reached. Iceburg is planning how to get the townspeople to high ground next time.
   - *Help Iceburg with the plan.* (Flag `met_iceburg`)
   - *Ride it out in the shipyard with Tom.* (Tom tells you about "a ship that sails to the end of the world.")
5. **Orientation card.** In 1514 Spandam frames Tom and he is sent to Enies Lobby. CP9 goes undercover in Galley-La in 1517. Foresight entries: *Pluton's blueprints*, *Enies Lobby (May–June 1523)*.

**Destiny handed off:** *Tom's Trial* ([03](03-destinies.md#water-7-toms-trial)).

---

## Skypiea · Sky island · 1506 (Skypiean)

**Setting.** Angel Island, 10,000 meters up. God Gan Fall rules kindly. The Shandia warriors fight to reclaim Upper Yard, the land taken from them 400 years ago.

**Beats.**
1. **Cloud.** You wake on the soft cloud of Angel Beach. The memories come, and you know who conquers this sky in 1516.
2. **The Dial.** A girl about your age shows you how a Tone Dial records the sound of the sea.
   - *Learn about Dials.* (Engineering subject; flag `has_dial` already set)
   - *Ask about the Blue Sea.* (Lore)
3. **Upper Yard.** From the edge of the cloud you see the giant forest, and Shandia warriors slipping into it.
   - *Sneak into Upper Yard.* (Agility check: Shandia warriors catch you and let you go; Wyper, a boy your age, is with them. Flag `met_wyper`.)
   - *Visit God Gan Fall's temple.* (He's riding Pierre, his winged horse. Flag `met_gan_fall`.)
4. **The war.** You overhear adults say the Shandia are "savages."
   - *Argue with them.* (Charisma: a seed of reconciliation. Flag `skypiea_peace_seed`.)
   - *Keep quiet.*
5. **Orientation card.** In 1516 Enel arrives from Birka, overthrows Gan Fall, and starts taking the island apart. Foresight entries: *Enel's Maxim*, *the Golden Bell of Shandora*.

**Destiny handed off:** *Stop Enel* ([03](03-destinies.md#skypiea-the-god-of-the-sky)).

---

## Amazon Lily · Calm Belt · 1506 (Kuja)

**Setting.** The Island of Women. A year ago, three sisters, Hancock, Sandersonia and Marigold, wandered too far and were taken by slavers. Nobody knows they are slaves in Mary Geoise. You do.

**Beats.**
1. **The arena.** You wake in a Haki class: a Kuja instructor is having children fire arrows blindfolded. The memories come.
2. **Haki.** Your first arrow flies wide. The instructor says *feel* the target.
   - *Concentrate.* (Willpower check: flag `haki_glimpse`, which gives a head start on Observation Haki)
   - *Peek under the blindfold.* (The instructor knows. Detention.)
3. **The missing sisters.** The adults speak of the vanished sisters in whispers.
   - *Tell them the sisters are in Mary Geoise.* (Nobody believes a child, but the former Empress Gloriosa (Elder Nyon) hears of it. Flag `nyon_noticed`.)
   - *Keep it to yourself and swear to free them.*
4. **Orientation card.** In 1509 Fisher Tiger scales the Red Line and frees the slaves, the sisters among them. Hancock becomes Empress around 1511. Foresight entries: *Luffy lands on Amazon Lily (September 1523)*, *Hancock and Impel Down*.

**Destiny handed off:** *The Gorgon Sisters* ([03](03-destinies.md#amazon-lily-the-gorgon-sisters)).

---

## Fish-Man Island · 1506 (Fishman or Merfolk)

**Setting.** The Ryugu Kingdom. Queen Otohime visits even the poorest district, the Fish-Man District, to win hearts for her dream of moving to the surface. Hody Jones is twelve and already hates humans. Fisher Tiger is planning something that will shake the world.

**Beats.**
1. **The district.** You wake in a dark alley of the Fish-Man District (or, as a merfolk child, in the Mermaid Cove's nursery). The memories come.
2. **The queen.** Otohime arrives to speak to the district. Someone throws a rock.
   - *Shield the queen.* (Endurance check: you take the rock. Otohime cries for you, as she does. Bond with Otohime +20; flag `otohime_shielded`.)
   - *Find the thrower.* (It's a boy with sharp teeth: Hody. Flag `hody_marked`.)
   - *Watch.* (She falls and keeps talking anyway. Your memories put a date on her death: 1514.)
3. **Fisher Tiger.** The older kids brag about the district's hero, an adventurer who hasn't come home in years.
   - *Ask where he went.* (Nobody knows. Flag `heard_of_fisher_tiger`.)
   - *Say he'll come back a hero.* (You know he will, in 1509.)
4. **Orientation card.** Fisher Tiger raids Mary Geoise in 1509 and dies in 1512, refusing human blood. Otohime is shot in 1514. That same year Arlong takes Cocoyasi in East Blue. Foresight entries: *Hody's coup (January 1526)*, *Shirahoshi is born (1508)*.

**Destiny handed off:** *Sun and Sea* ([03](03-destinies.md#fish-man-island-sun-and-sea)).

---

## Mary Geoise · Red Line · 1506 (Celestial Dragon)

**Setting.** The Holy Land. You are a World Noble, a Celestial Dragon. You wake in silk, and a collared slave is fanning you.

**Beats.**
1. **Silk.** The memories come, and with them horror: you know what you are.
   - *Recoil from the slave.* (Your household notices; a whisper starts about the "odd child." Celestial affinity -.)
   - *Play the part.* (Nothing happens. For now.)
2. **The household.** The noble house that took you in shows off a recent "purchase": three sisters from an island of warrior women. The Boa sisters. *(Half the time it's a neighbouring family that owns them instead, rolled at birth. The choices below still work, with harder checks.)*
   - *Be secretly kind to them.* (Bond with Hancock +15, a hidden flag, and a terrible risk: being caught triggers punishment events.)
   - *Ignore them.* (Canon)
   - *Order them treated well, as the noble you are.* (Charisma: it works, oddly. Your guardian thinks it's a whim. Flag `kind_master`.)
3. **The Empty Throne.** On a tour of Pangaea Castle, a guide points out the "Empty Throne" that no one may sit on.
   - *Stare at it.* (A chill. Hidden flag `imu_noticed_you`: a very low chance of something watching.)
   - *Ask why it's empty.* (A guard's face goes blank. Flag `asked_about_the_throne`.)
4. **Orientation card.** In 1509 Fisher Tiger scales the Red Line. Reveries in 1508, 1512, 1516, 1520, and the postponed Reverie of 1526. Foresight entries: *St. Charlos at Sabaody (August 1523)*, *the God Valley secret*.

**Destiny handed off:** *The Holy Land* ([03](03-destinies.md#mary-geoise-the-holy-land)).

---

## Dressrosa · New World · 1506

**Setting.** A kingdom of love, passion and flowers under the gentle Riku family. Kyros, the undefeated gladiator, is the Colosseum's hero. The little people who steal from the townsfolk are, you know, real dwarves.

**Beats.**
1. **Flowers.** You wake in a field of sunflowers. A tiny figure is running away with your bread. The memories come.
   *A Tontatta instead wakes under a leaf on Green Bit, and beat 2 becomes **the bread run**: the older Tontatta cross to Dressrosa at night to "borrow" from the humans. Go (Agility: flag `tontatta_raider`), or leave a gift for what you take (flag `tontatta_gift`).*
2. **The thief.** A Tontatta dwarf.
   - *Follow it.* (Agility check: you find the dwarves' route to Green Bit. Flag `tontatta_friend`.)
   - *Leave it a gift.* (They leave you one back. Flag `tontatta_gift`.)
3. **The Colosseum.** Kyros wins again and gives his prize to children.
   - *Cheer for him.* (Bond with Kyros +10)
   - *Sneak into the training yard.* (Strength check: he teaches you a stance. Flag `kyros_lesson`.)
4. **The king.** King Riku walks among his people. You know what Doflamingo will do in 1514.
   - *Try to warn the king* (very hard; Charisma DC 22): flag `riku_warned`, which opens the "prevent the coup" branch.
   - *Remember the date.*
5. **Orientation card.** In 1514 Doflamingo tricks King Riku into "burning" his own kingdom, and Sugar turns people into forgotten toys. Foresight entries: *Dressrosa (March–April 1526)*.

**Destiny handed off:** *The Toy House* ([03](03-destinies.md#dressrosa-the-toy-house)).

---

## Elbaf · New World · 1506 (Giant)

**Setting.** The warrior homeland of the giants, under King Harald. The cursed Prince Loki is the island's problem child. *Tentative:* the Elbaf arc is still running in the manga, so details here should be checked against the latest chapters before they're written.

**Beats.**
1. **Adam.** You wake among the roots of a great treasure tree. The memories come.
2. **School.** A giant teacher with a familiar laugh ("dereshishi!") runs a children's class: Jaguar D. Saul, who survived Ohara.
   - *Join his lessons.* (Bond with Saul +15; History study. Flag `saul_student`.)
   - *Skip class to see the warriors train.* (Strength)
3. **The prince.** Children whisper that Prince Loki is cursed.
   - *Talk to Loki.* (Tentative: bond with Loki; flags to be defined as the arc resolves)
   - *Avoid him.*
4. **Orientation card.** Giants live long; your youth is long too. Foresight entries: *Dorry and Brogy are still duelling on Little Garden*, *Shanks near Elbaf (April 1527)*, *the Elbaf arc (mid-1527)*.

**Destiny handed off:** *The Warriors of Elbaf* ([03](03-destinies.md#elbaf-the-warriors-of-elbaf)).

---

## Zou · New World · 1506 (Mink)

**Setting.** The Mokomo Dukedom on the back of the thousand-year-old elephant Zunesha. Duke Inuarashi rules by day and Master Nekomamushi by night, and the two refuse to see each other. Both served Kozuki Oden, who died two years ago.

**Beats.**
1. **Tremor.** The whole island tilts as Zunesha takes a step. You wake in the Whale Tree forest. The memories come.
2. **Day and night.** You meet Duke Inuarashi's guards by day.
   - *Ask why the Duke and the Master won't meet.* ("Ask the night." A hook for a reconciliation quest.)
   - *Sneak out after dark to see Nekomamushi.* (Bond with Nekomamushi; flag `night_child`)
3. **Electro.** A rabbit mink a little older than you shows off her sparks.
   - *Practice Electro with her.* (Flag `electro_practice`)
4. **The secret.** Guards protect something in the Whale Tree.
   - *Peek.* (A Road Poneglyph. Flag `saw_road_poneglyph`.)
5. **Orientation card.** Jack of the Beasts Pirates attacks Zou in 1526, looking for Raizo. The minks refuse to talk. Foresight entries: *Pedro*, *the Kozuki retainers*.

**Destiny handed off:** *Guardians of the Elephant* ([03](03-destinies.md#zou-guardians-of-the-elephant)).

---

## Wano Country · New World · 1506

**Setting.** Two years after Oden's execution. Orochi is shogun, Kaido's Beast Pirates guard him, and the borders are closed. Kuri is turning into a wasteland. People who speak the Kozuki name disappear.

**Beats.**
1. **Hunger.** You wake in a back street of Okobore Town (later Ebisu Town), where the poorest people live. The memories come.
2. **The kind man.** A cheerful, ragged man gives you rice. He's Shimotsuki Yasuie, the disgraced lord, living as "Tonoyasu."
   - *Thank him.* (Bond with Yasuie +15; flag `yasuie_friend`. You know Orochi executes him in 1526.)
   - *Ask why a lord lives here.* (He laughs and changes the subject.)
3. **The Beast Pirates.** Beast Pirates swagger through town. (No Gifters yet: SMILEs come much later.)
   - *Hide.*
   - *Steal from them.* (Agility check: berries and a flag `beast_pirate_grudge`)
4. **The Kozuki name.** An old woman whispers that Oden's family will return in twenty years.
   - *"They will."* (Flag `kozuki_believer`; loyalists notice you)
   - *Say nothing.*
5. **Orientation card.** Wano's water is poisoned by Kaido's factories, and the SMILE trade comes later. Foresight entries: *the Kozuki return (game 1526)*, *the Onigashima raid (December 1526)*, *Yamato on Onigashima*.

**Destiny handed off:** *Dawn of Wano* ([03](03-destinies.md#wano-dawn-of-wano)).

---

## Overlays

Overlays insert beats into any birthplace scene. A scene can take several (race + past life + Will of D. + fruit). Writers should keep each overlay to **one beat**, so stacked openings don't drag.

### Race overlays

Only races that can be born outside their homeland need an overlay. Forced/homeland-locked races (Skypiean, Kuja, Celestial Dragon, Giant, Mink, Fishman, Merfolk, Dwarf) are covered by their birthplace scene; the "outside homeland" rows below are kept as hooks if non-homeland starts are ever opened.

| Race | Overlay beat | Starting flags and hooks |
|---|---|---|
| **Fishman** (outside Fish-Man Island) | People stare at your gills and teeth; a shopkeeper refuses to serve you. *Snarl back / walk away / win them over.* | `surface_fishman`; the human-prejudice track; a hook to Fish-Man Island's destiny as a secondary goal |
| **Merfolk** (outside Fish-Man Island) | You wake in a tank. Slavers caught you, and Sabaody's auction house is your destination. *Escape* (Agility) *or wait for rescue.* | `slaver_target`; the Sabaody auction house is a lifelong threat; escape with help from the Fish-Man Island network |
| **Mink** (outside Zou) | Children call you a pet. A full moon is coming, and you have never controlled Sulong. | `sulong_untrained`; a full-moon event in the first year |
| **Dwarf** (outside Green Bit) | You're tiny and alone among humans. A human child finds you and keeps you secret. | `tontatta_lost`; a quest to find Green Bit |
| **Three-eye** | Your third eye opens in your sleep, and someone sees. Collectors, and Big Mom's people, start asking questions. | `third_eye_seen`; collectors arc; awakened third eye → Poneglyph reading ([08](08-power.md)) |
| **Buccaneer** | Your size gives you away. The Marines have a standing order about your people. | `buccaneer_hidden`; Kuma connection; slavery and God Valley hooks |
| **Oni** | Your horns grow overnight. The village calls you a demon. | `oni_feared`; Wano legends; Kaido's interest later |
| **Lunarian** | You wake with fire on your back and black wings. Your race is supposed to be extinct, and the World Government wants specimens. | `lunarian_hunted`; *Last of the Lunarians* secondary destiny (below) |
| **Human, giant, skypiean** (outside their homeland) | Usually none. Giants outside Elbaf get a "too big for this town" beat; Skypieans on the Blue Sea get a "your wings are fake?" beat. | |

### Past-life overlays

One line in the first beat ("Your old hands knew…"), and one later perk or hook. They're light, because the past life already sets stats.

| Past life | Awakening line | Later hook |
|---|---|---|
| Unemployed | "You never did much with your last life. This time…" | Morale bonus from Live; a "second chance" story event at 18 |
| Office worker | "Spreadsheets. Commutes. Never again." | Business and accounting edge for Civilian |
| Student | "You crammed for exams; now you cram for survival." | Faster Study |
| Musician | "The music of this world is strange, and wonderful." | Music subject; Brook; the Entertainer job; (film content) Uta |
| Teacher | "You've handled thirty kids at once; you can handle this." | Mentoring NPCs; recruiting |
| Writer | "You know how stories go. This one is real." | Journalist head start |
| Chef | "Your knife hand remembers." | Cooking subject; Baratie; the All Blue dream |
| Construction worker | "You know load-bearing walls." | Shipwrighting; Water 7 |
| Soldier | "Old drills, new body." | Marine affinity; combat training edge |
| Athlete | "This body is weak. Not for long." | Training bonus |
| Aristocrat | "Old money, old manners." | Charisma checks with nobles; Mary Geoise navigation |
| Maid / Butler | "You notice things the powerful ignore." | Infiltration, Cipher Pol hooks, eavesdropping events |

### Will of D. overlay

A beat right after waking: you look in a puddle and know, somehow, that your name carries a hidden letter. Later on, Celestial Dragons react to the D. (some fear it, some hunt it), and Conqueror's Haki odds go up ([08](08-power.md#conquerors-haki-haoshoku)).

### Starting Devil Fruit overlay

A beat at the start: you remember eating a strange, swirled fruit just before your memories came back. The power shows up during the scene, at the worst moment (you go intangible in the burning library, sprout fur in Okobore Town). One extra choice per scene uses the power.

---

## Secondary destinies from race

Some races carry a story big enough to need a second destiny alongside the birthplace's. Each is shorter (3–4 stages).

- **Last of the Lunarians:** you're hunted. A Lunarian named Alber (the future King of the Beast Pirates) was held in a World Government lab, and Kaido freed him. Find your people's history on the Red Line, avoid capture, or be captured and meet Alber there. Ties into Enel's moon story and Egghead.
- **The Third Eye:** awaken it, keep it from collectors and Big Mom, read a Poneglyph.
- **Buccaneer Blood:** learn what was done to your people at God Valley; Kuma's story.
- **A Fishman on the Surface:** survive prejudice; Fisher Tiger's dream vs. Arlong's.
