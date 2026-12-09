<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
Hody is 12. Fisher Tiger has been away from the island for years (he raids Mary Geoise in 1509),
so the district talks about him instead of meeting him. The year of Otohime's visit to the
Fish-Man District isn't confirmed. Merfolk wake in Mermaid Cove; Fish-Men in the district.
-->

---
id: opening_fishman_island
title: Fish-Man Island, 1506
scene: opening
tone: story
when: { birthplace: fishman_island }
---

# The Cove
when: { race: merfolk }
You wake in the nursery of Mermaid Cove, your tail tangled in the blankets. The memories come.

## Swim out
→ next: The Queen

# The District
You wake in a dark alley of the Fish-Man District. The memories come.

## Get up

# The Queen
Queen Otohime has come to speak to the poorest part of the island about her dream of living on the
surface. Someone in the crowd throws a rock.

## Shield the queen
check: endurance DC 10

### Success
The rock hits you instead. Otohime cries for you, the way she always does for other people's pain.
→ health -5, flag: otohime_shielded

### Failure
You're too slow. She falls, and keeps talking anyway.

## Find the thrower
It's a boy with sharp teeth: Hody Jones.
→ flag: hody_marked

## Watch
She falls, and keeps talking anyway. Your memories put a date on her death: 1514.

## Use your Devil Fruit power
requires: { hasDevilFruit: true }
Your power catches the rock in the air. The crowd goes quiet.
→ flag: otohime_shielded

# The District's Hero
The older kids brag about Fisher Tiger, the adventurer who grew up here and hasn't come home in years.

## Ask where he went
Nobody knows.
→ flag: heard_of_fisher_tiger

## Say he'll come back a hero
They laugh. You know he will, in 1509.
→ flag: heard_of_fisher_tiger

# Fish-Man Island, 1506
Fisher Tiger raids Mary Geoise in 1509 and dies in 1512, refusing human blood. Otohime is shot in
1514. That same year Arlong takes Cocoyasi in East Blue.

What your memories say is coming: Shirahoshi is born (1508). Hody's coup (January 1526).

## Begin
Your new life starts now.
