<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
Vivi is born on 2 February 1506, so a January start wakes to a city still waiting for her.
Kohza is a small child here: the Suna Suna Clan forms around 1511, when Vivi is 5.
-->

---
id: opening_alabasta
title: Alabasta, 1506
scene: opening
tone: story
when: { birthplace: alabasta }
---

# Waiting for a Princess
when: { month: 1 }
You wake on a rooftop in Alubarna. The whole capital is waiting on the queen's child, due any day.
The memories come: this princess, this kingdom, and the drought that will nearly kill it.

## Climb down to the street
→ next: The Boy

# Fireworks
You wake on a rooftop in Alubarna. The capital is still in love with its new princess, Nefertari
Vivi, born on 2 February. The memories come: this princess, this kingdom, and the drought that will
nearly kill it.

## Climb down to the street

# The Boy
A boy about your age is shouting at a palace guard about something only he thinks is unfair. His
name is Kohza.

## Make friends with him
→ flag: kohza_friend

## Head to the palace gates for a look at the King
You catch sight of Captain Chaka and Pell on the walls.
→ flag: saw_the_royal_guard

# The Water Seller
In the market, an old man named Toto, Kohza's father, talks about the canals and the rain.

## Ask him how the kingdom gets its rain
You learn what a normal year's rain looks like, which will matter when it stops.
→ intellect progress +20, flag: knows_alabasta_rain

## Tell him to dig deeper wells, "just in case"
He laughs, but he remembers.
→ flag: toto_warned

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You show him a trick with your power. He laughs and gives you water for free.

# Alabasta, 1506
Crocodile is a Warlord, and soon to be the desert's hero. His Baroque Works starts stealing
Alabasta's rain with Dance Powder in 1519. The Nanohana incident is in 1520.

What your memories say is coming: Robin joins Baroque Works (1518). Vivi infiltrates Baroque Works
(around 1520). Alabasta's climax (November to December 1522).

## Begin
Your new life starts now.
