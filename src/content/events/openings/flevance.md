<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
The birthplace already sets amber_lead_syndrome. Law is 8; the city falls in 1508.
-->

---
id: opening_flevance
title: Flevance, 1506
scene: opening
tone: story
when: { birthplace: flevance }
---

# White
You wake in a hospital bed. A doctor with tired eyes checks the white patches on your arm and calls
them "probably nothing." Then the memories come, and you know exactly what they are, and that
Flevance is quarantined and burned in two years.

## Look around the ward

# The Doctor's Son
A sharp-eyed boy in a spotted hat is reading medical books by the window: Trafalgar Law, the
doctor's son.

## Talk to him about the sickness
check: intellect DC 12

### Success
He's impressed that you know symptoms most adults don't.
→ flag: law_friend

### Failure
You get the words wrong, and he goes back to his book.
→ flag: met_law

## Ask the doctor what amber lead does
He doesn't know yet. The government doctors keep telling him not to worry.
→ flag: met_law

## Stay quiet
Nobody believes a six-year-old anyway.

# The Festival
Flevance is celebrating. Everything is white and beautiful, and Law's little sister Lami presses a
flower into your hand.

## Tell Law's father the truth
check: charisma DC 20

### Success
He goes quiet, then starts writing to doctors abroad.
→ flag: trafalgar_warned

### Failure
He pats your head and tells you not to worry.

## Start saving for an escape boat
→ flag: flevance_escape_plan

## Enjoy the festival. You're six.
→ morale +10

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
You show Lami a trick no one else in the city can do. She laughs until she coughs.
→ morale +5

# Flevance, 1506
Amber Lead Syndrome: fatal at 13 unless cured. Flevance falls in 1508, when you are 8.

What your memories say is coming: Corazon dies on Minion Island (1511). The Op-Op Fruit (1511).

## Begin
Your new life starts now.
