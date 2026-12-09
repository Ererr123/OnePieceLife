<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
King Riku rules; Doflamingo takes the country in 1514. Kyros is still the Colosseum's champion.
A Tontatta (dwarf) starts on Green Bit with their own two beats, then joins everyone else at
the Colosseum.
-->

---
id: opening_dressrosa
title: Dressrosa, 1506
scene: opening
tone: story
when: { birthplace: dressrosa }
---

# Green Bit
when: { race: dwarf }
You wake under a leaf the size of a blanket, in the Tontatta Kingdom on Green Bit. The memories come,
and with them a strange feeling: the whole world used to be much bigger than you. No, smaller.

## Climb out from under the leaf

# The Bread Run
when: { race: dwarf }
Tonight the older Tontatta are crossing to Dressrosa to "borrow" from the humans, who think you're
fairies. They say you're old enough to come.

## Go, and be quick about it
check: agility DC 12

### Success
You're back across the water before dawn with a whole loaf on your back.
→ flag: tontatta_raider, next: The Colosseum

### Failure
A dog nearly catches you. You come home with nothing but a story.
→ health -5, next: The Colosseum

## Leave the humans a gift for what you take
The next night there's a gift waiting for you in return.
→ flag: tontatta_gift, next: The Colosseum

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
Your power gets the bread home easily. The others can't stop talking about it.
→ flag: tontatta_raider, next: The Colosseum

# Flowers
You wake in a field of sunflowers. A tiny figure is running away with your bread. The memories come.

## Watch it go

# The Thief
It's a Tontatta, one of the little people everyone in town calls fairies.

## Follow it
check: agility DC 12

### Success
You find their secret route toward Green Bit.
→ flag: tontatta_friend

### Failure
It vanishes into the flowers.

## Leave it a gift
The next morning, there's one waiting for you in return.
→ flag: tontatta_gift

# The Colosseum
Kyros, the undefeated gladiator, wins again and hands his prize to the children by the gate.

## Cheer for him
→ flag: met_kyros

## Sneak into the training yard
check: strength DC 12

### Success
He catches you, laughs, and shows you how to stand.
→ flag: kyros_lesson, strength progress +20

### Failure
A guard throws you out.

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
Kyros sees what you can do and tells you to keep it secret from the wrong sort of people.
→ flag: met_kyros

# The King
King Riku walks among his people. You know what Doflamingo does to him in 1514.

## Try to warn the king
check: charisma DC 22

### Success
He listens. He really listens.
→ flag: riku_warned

### Failure
He thanks you kindly and walks on.

## Remember the date

# Dressrosa, 1506
In 1514 Doflamingo tricks King Riku into turning on his own people, and Sugar turns people into
forgotten toys.

What your memories say is coming: Dressrosa (March to April 1526).

## Begin
Your new life starts now.
