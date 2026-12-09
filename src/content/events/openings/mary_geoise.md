<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
You're an orphan, so the noble house here is the one that took you in. The Boa sisters were
taken in 1505. The design doc's "half the time a neighbouring family owns them" isn't built.
-->

---
id: opening_mary_geoise
title: Mary Geoise, 1506
scene: opening
tone: story
when: { birthplace: mary_geoise }
---

# Silk
You wake in silk, with a collared slave fanning you. The memories come, and with them horror: you
know what you are.

## Recoil from the slave
Your household notices. A whisper starts about the odd child.
→ flag: odd_child

## Play the part
Nothing happens. For now.

# The Household
The noble whose house took you in shows off a recent "purchase": three sisters from an island of
warrior women. The Boa sisters.

## Be secretly kind to them
Being caught would be dangerous for all of you.
→ flag: secretly_kind_to_the_sisters

## Ignore them

## Order them treated well, as the noble you are
check: charisma DC 12

### Success
It works, oddly. Everyone thinks it's a whim.
→ flag: kind_master

### Failure
Nobody takes orders from a six-year-old, noble or not.

# The Empty Throne
On a tour of Pangaea Castle, a guide points out the Empty Throne that no one may sit on.

## Stare at it
A chill runs down your back.
→ flag: imu_noticed_you

## Ask why it's empty
A guard's face goes blank.
→ flag: asked_about_the_throne

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You keep your power hidden, and your hands still, until the tour is over.

# Mary Geoise, 1506
In 1509 Fisher Tiger scales the Red Line. There are Reveries in 1508, 1512, 1516 and 1520; the next
is postponed by the war and held in November 1526.

What your memories say is coming: Saint Charlos at Sabaody (August 1523). The God Valley secret.

## Begin
Your new life starts now.
