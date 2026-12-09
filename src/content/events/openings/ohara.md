<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
Kuzan is a Vice Admiral here; he becomes Admiral Aokiji later.
The birthplace already sets robin_ally, the 79,000,000 bounty and poneglyph_reading.
Robin stays your friend (robin_ally) even if you part ways at the end.
-->

---
id: opening_ohara
title: Ohara, 1502
scene: opening
tone: story
when: { birthplace: ohara }
---

# Smoke
You wake on the floor of a library annex, coughing, with the roof on fire. Memories crash in: your
old life, your death, and this place. You know the name Ohara, and you know what today is.

## Run for the door
You stumble out into the smoke.

## Grab the nearest book
You clutch it to your chest and run, slower than you should.
→ history +5, flag: ohara_book_saved

## Shout for help
check: charisma DC 10

### Success
A scholar hears you and carries you out.

### Failure
A Marine hears you first. You twist out of his grip and run.
→ health -5

# The Girl
Outside, a dark-haired girl grabs your wrist. "Don't just stand there!" It's Nico Robin, eight years
old, and she's pulling you toward the shore.

## Go with her

## "Your mother's still in there"
check: willpower DC 12

### Success
You drag her back toward the Tree of Knowledge, and she sees her mother one last time through the
smoke. The fire catches your arm on the way out.
→ health -10, flag: robin_last_glimpse

### Failure
Marines close in before you get near. You burn your arm, and Robin pulls you away.
→ health -10

## Break away and run on your own
Robin's escape plays out without you.
→ flag: ohara_ran_alone

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
Your new power answers, clumsy and strange, and clears a way through the burning street. Robin stares.
→ flag: robin_saw_your_power

# The Giant
At the beach, Jaguar D. Saul, the giant ex-Vice Admiral, shields Robin, laughing his "dereshishi"
laugh to calm her. Then Vice Admiral Kuzan walks out of the smoke.

## Hide behind the rocks

## Stand next to Saul
Kuzan looks at you for a long moment.
→ flag: aokiji_spared_you

## Warn Saul: "He'll freeze you!"
Saul fights anyway, but your warning gives him a split second.
→ flag: saul_warned

# The Refugee Ship
Civilians are crowding onto an evacuation ship. You remember what happens to it: Vice Admiral
Sakazuki sinks it, because one scholar might be aboard.

## Warn them off the ship
check: charisma DC 15

### Success
A handful of families believe you and flee into the hills instead.
→ flag: ohara_refugees_saved, world: changed_ohara_refugees

### Failure
Nobody listens to a crying six-year-old.

## Say nothing and keep running

## Try to board it anyway
check: agility DC 25

### Success
You scramble aboard and over the far rail again just before the magma hits.

### Failure
The deck tilts under you.
→ next: In the Water

# In the Water
branch: true
The ship goes down with you on it. Cold water, fire on the surface, and no way to tell which way is up.

## Swim
You wash up, half-drowned, next to Robin.
→ health -40

# Adrift
Kuzan lets a small boat drift free with Robin in it.

## Go with Robin
Whatever comes for her now comes for you too.
→ flag: robin_on_the_run_together

## Let her go, and hide on the far shore until the fleet leaves
Robin's story plays out as you remember it, and you keep a lower profile. Wherever she goes, she's
still your friend.
→ flag: ohara_parted_from_robin

# Ohara, 1502
A 79,000,000 ฿ bounty on a six-year-old. The World Government wants you dead. You can read
Poneglyphs, and History study will sharpen it.

What your memories say is coming: Robin joins Baroque Works (1518). Crocodile falls (late 1522).
Enies Lobby (1523).

## Begin
Your new life starts now.
