<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
Two years after Oden's execution (1504). There are no Gifters yet: SMILEs come much later, so
the Beast Pirates here are ordinary pirates.
-->

---
id: opening_wano
title: Wano Country, 1506
scene: opening
tone: story
when: { birthplace: wano }
---

# Hunger
You wake in a back street of Okobore Town, where the poorest people in Wano live. The memories come.

## Get up

# The Kind Man
A cheerful, ragged man gives you a ball of rice. He calls himself Tonoyasu. You know he's Shimotsuki
Yasuie, the disgraced lord, and that Orochi executes him in 1526.

## Thank him
→ flag: yasuie_friend

## Ask why a lord lives here
He laughs and changes the subject.
→ flag: met_yasuie

# The Beast Pirates
Beast Pirates swagger through town, taking whatever they like.

## Hide

## Steal from them
check: agility DC 12

### Success
You get away with a purse.
→ berries +200, flag: beast_pirate_grudge

### Failure
They catch you and throw you in the gutter.
→ health -5

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You keep your power hidden. In Wano, the wrong people would want it.

# The Kozuki Name
An old woman whispers that Oden's family will return in twenty years.

## "They will."
→ flag: kozuki_believer

## Say nothing

# Wano, 1506
Kaido's factories are poisoning Wano's water.

What your memories say is coming: the Kozuki return (1526). Yasuie's execution (November 1526). The
Onigashima raid (December 1526). Yamato on Onigashima.

## Begin
Your new life starts now.
