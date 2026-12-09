# Example events

Placeholder content showing the Markdown event format. The full guide is in
docs/WRITING_EVENTS.md. Anything above the first `---` (like this note) is
ignored, and so are <!-- comments -->.

---
id: example_story
title: Example Story Event
tone: story
priority: true
once: true
when: { year: 1512 }
---
Story events fire ahead of random ones in the year they become eligible.

## Try to change canon (stat check)
check: agility DC 12

### Success
You changed the story.
→ world: changed_example

### Failure
Canon holds.
→ health -10

## Let it play out
Nothing changes.

---
id: example_random
title: Example Random Event
weight: 10
cooldown: 2
---
Choiceless events apply their effects right away.
→ strength progress +20
