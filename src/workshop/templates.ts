/** Skeleton for a new event, copied to the clipboard. */
export const TEMPLATE = `---
id: new_event_id
title: New Event
when: { year: 1510-1515 }
---
What happens. Blank lines start a new paragraph.

## First choice
check: strength DC 15

### Success
It works.
→ xp +20

### Failure
It doesn't.
→ health -10

## Second choice
Something else happens.
`;

/** Skeleton for a new scene: beats flow down the file; a branch rejoins by itself. */
export const SCENE_TEMPLATE = `---
id: new_scene_id
title: New Scene
scene: opening
tone: story
when: { birthplace: loguetown }
---

# First Beat
What happens first.

## A choice
It leads on to the next beat.

## A choice that branches off
→ next: Side Path

# Side Path
branch: true
Only reached through "next:". Afterwards the scene carries on below.

## Back to the story

# Last Beat
How it ends.

## Begin
`;
