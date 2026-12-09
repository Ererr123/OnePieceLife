<!--
Placeholder text from docs/design/02-openings.md, to be rewritten in the Workshop.
An overlay scene's beats slot into every opening, right after its first beat. Each beat whose
"when" passes plays once, in the order written: past life, the Will of D., a starting fruit, race.
-->

---
id: opening_overlays
title: Opening overlays
scene: overlay
tone: story
---

# Your Last Life
when: { pastLife: unemployed }
You never did much with your last life. This time...

## This time will be different
→ morale +5

# Your Last Life (office worker)
when: { pastLife: office_worker }
Spreadsheets. Commutes. Never again.

## Never again

# Your Last Life (student)
when: { pastLife: student }
You crammed for exams. Now you'll cram for survival.

## Start cramming

# Your Last Life (musician)
when: { pastLife: musician }
The music of this world is strange, and wonderful.

## Listen
→ music +5

# Your Last Life (teacher)
when: { pastLife: teacher }
You've handled thirty kids at once. You can handle this.

## Handle it

# Your Last Life (writer)
when: { pastLife: writer }
You know how stories go. This one is real.

## Turn the page

# Your Last Life (chef)
when: { pastLife: chef }
Your knife hand remembers.

## Flex your fingers
→ cooking +5

# Your Last Life (construction worker)
when: { pastLife: construction_worker }
You know load-bearing walls when you see them.

## Look around
→ shipwrighting +5

# Your Last Life (soldier)
when: { pastLife: soldier }
Old drills, new body.

## Fall in

# Your Last Life (athlete)
when: { pastLife: athlete }
This body is weak. Not for long.

## Not for long

# Your Last Life (aristocrat)
when: { pastLife: aristocrat }
Old money, old manners.

## Straighten up

# Your Last Life (maid or butler)
when: { pastLife: maid_butler }
You notice things the powerful ignore.

## Keep your eyes open

# A Hidden Letter
when: { willOfD: true }
You catch your reflection in a puddle and know, somehow, that your name carries a hidden letter: D.

## Keep it to yourself
→ flag: knows_own_d

# A Strange Taste
when: { hasDevilFruit: true, flags: fruit_from_creation }
Your mouth still tastes horrible. Just before the memories came, you ate a strange, swirled fruit.
Something inside you has changed, and it wants out.

## Hold it in
→ flag: knows_own_fruit

## Let it out, just a little
Your power flickers, clumsy and new.
→ flag: knows_own_fruit

# The Third Eye
when: { race: three_eye }
Your third eye opened in your sleep, and someone saw. Collectors, and Big Mom's people, start
asking questions.

## Cover it
→ flag: third_eye_seen

# Too Big to Hide
when: { race: buccaneer }
Your size gives you away. The Marines have a standing order about your people.

## Keep your head down
→ flag: buccaneer_hidden

# Horns
when: { race: oni }
Your horns grew overnight. The village is calling you a demon.

## Face them
→ flag: oni_feared

# Fire on Your Back
when: { race: lunarian }
You wake with fire on your back and black wings. Your race is supposed to be extinct, and the World
Government wants specimens.

## Cover the flame
→ flag: lunarian_hunted
