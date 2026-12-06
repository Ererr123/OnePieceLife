# Flevance

Amber Lead Syndrome kills at AMBER_LEAD_DEATH_AGE (13, in engine/timeline.ts)
unless an event clears the amber_lead_syndrome flag. This event is the cure
attempt: it comes back every year until it works.

---
id: amber_lead_treatment
title: Amber Lead Syndrome
tone: story
priority: true
when: { flags: amber_lead_syndrome, age: 7-12 }
---
The white patches are spreading. Flevance's doctors call it an incurable plague, but you remember
what the World Government buried: amber lead isn't contagious. It's poisoning, and your last life
knew a thing or two about drawing lead out of a body.

## Work out a treatment from what you remember
check: intellect DC 18

### Success
Weeks of foul-tasting remedies and careful dosing, and the patches finally start to fade.
You've cured yourself of a disease the whole world thinks is incurable.
→ health +20, xp +50, !flag: amber_lead_syndrome, flag: cured_amber_lead

### Failure
The remedy makes you sick for a month, and the white keeps spreading.
→ health -5

## Hide the patches and hope
You pull your sleeves down and say nothing. The poison doesn't care.
