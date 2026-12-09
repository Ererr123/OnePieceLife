<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
Conis is about 2 in 1506 and Wyper about 5, so the Dial girl is unnamed and Wyper is a boy your
age. The birthplace already sets has_dial.
-->

---
id: opening_skypiea
title: Skypiea, 1506
scene: opening
tone: story
when: { birthplace: skypiea }
---

# Cloud
You wake on the soft cloud of Angel Beach, 10,000 meters above the sea. The memories come, and you
know who conquers this sky in 1516.

## Sit up

# The Dial
A girl about your age shows you how a Tone Dial records the sound of the waves.

## Learn how Dials work
→ engineering +5

## Ask her about the Blue Sea
She's never seen it. Neither has anyone she knows.
→ sea_lore +5

# Upper Yard
From the edge of the cloud you can see the giant forest of Upper Yard, and Shandia warriors slipping
into it.

## Sneak into Upper Yard
check: agility DC 12

### Success
Shandia warriors catch you, and let you go. A boy your age among them glares at you the whole time:
Wyper.
→ flag: met_wyper

### Failure
You don't get past the edge of the forest.

## Visit God Gan Fall's temple
He's out riding Pierre, his winged horse, and waves to you.
→ flag: met_gan_fall

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You test your power where no one can see you, out on the edge of the cloud.

# The War
You overhear adults calling the Shandia "savages."

## Argue with them
check: charisma DC 12

### Success
One of them goes quiet and thinks about it.
→ flag: skypiea_peace_seed

### Failure
They laugh and send you home.

## Keep quiet

# Skypiea, 1506
In 1516 Enel arrives from Birka, overthrows Gan Fall and starts taking the island apart.

What your memories say is coming: Enel's Maxim. The Golden Bell of Shandora. Skypiea's climax
(March 1523).

## Begin
Your new life starts now.
