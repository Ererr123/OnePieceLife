<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
The opening plays in your birth month, so the night scene is an ordinary night, not the
anniversary of Roger's execution.
-->

---
id: opening_loguetown
title: Loguetown, 1506
scene: opening
tone: story
when: { birthplace: loguetown }
---

# The Platform
You're sweeping the steps of Ipponmatsu's weapon shop, facing the execution square, when the
memories hit you mid-sweep: Roger, the lightning, the One Piece.

## Keep sweeping

# The Barrel
In the bargain barrel sits a sword the owner calls cursed: the Sandai Kitetsu.

## Pick it up
check: willpower DC 12

### Success
The blade feels hungry, but it doesn't bite. Ipponmatsu says, "Come back when you're older."
→ flag: kitetsu_touched

### Failure
It cuts you before you even draw it.
→ health -5

## Leave it. You know who it belongs to.
→ flag: kitetsu_left_for_zoro

# The Chase
A pirate barrels through the square with a young Marine named Smoker on his heels.

## Trip the pirate
check: agility DC 12

### Success
The pirate goes down. Smoker gives you a nod.
→ flag: met_smoker, marines rep +3

### Failure
You miss, and the pirate is gone.

## Help the pirate hide
He owes you one.
→ pirates rep +3, flag: pirate_friend_loguetown

## Stay out of it

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
Your power stops the pirate cold. Half the square saw it.
→ flag: met_smoker, flag: fruit_seen_loguetown

# The Tavern
That night, drunks in a tavern argue over what Roger meant. An old man swears he was there.

## Ask about Roger's last words
He tells it like he's told it a thousand times.
→ flag: heard_roger_story

## Climb the platform in the dark
The whole town is spread out below you.
→ flag: stood_on_the_platform

# Loguetown, 1506
Foosha Village is a short voyage away. Luffy sets out in February 1522.

What your memories say is coming: Buggy's execution attempt and the lightning (August 1522). Smoker
against Luffy. Dragon in Loguetown.

## Begin
Your new life starts now.
