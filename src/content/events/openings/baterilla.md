<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
You were born in 1500, during the Marine hunt for Roger's child. Ace was born here on
1 January 1502 and is 4 now, on Dawn Island in East Blue.
-->

---
id: opening_baterilla
title: Baterilla, 1506
scene: opening
tone: story
when: { birthplace: baterilla }
---

# The Grave
You wake beside a small grave on a cliff above the sea. An old woman from the village tells you it
belongs to "a brave woman named Rouge, who carried her child for twenty months." The memories come.
You know whose child that was.

## Listen

# The Hunt
The old woman shows you where your own mother hid you from the Marines: a cellar under the
floorboards.

## Ask about your mother
→ morale -5, willpower +1, flag: mother_hid_you

## Ask about Rouge's son
"Taken away by a Marine with a fist like a cannonball." Garp.
→ flag: knows_ace_with_garp

# A Marine Visit
A Marine patrol stops in the village, still asking questions about the hunt years later.

## Lie to them
check: charisma DC 12

### Success
They move on.

### Failure
They take your name down before they leave.
→ flag: baterilla_marines_noticed

## Hide

## Spit at them
The old woman gives you a long talk about anger afterwards.
→ marines rep -5, pirates rep +3

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You use your power to slip out of sight before they reach your door.

# Baterilla, 1506
Ace lives with Garp's mountain bandits on Dawn Island in East Blue. He's four. He sets sail in 1519
and dies at Marineford in October 1523.

What your memories say is coming: Sabo shot by a Celestial Dragon (1512). Thatch killed by Teach
(January 1522). Marineford (October 1523).

## Begin
Your new life starts now.
