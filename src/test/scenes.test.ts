import { describe, expect, it } from 'vitest';
import { BIRTHPLACES } from '../content/birthplaces';
import { compatibleRaces } from '../content/compatibility';
import { DEVIL_FRUITS } from '../content/devilFruits';
import { buildContent, buildContentReport, getContent, type Content } from '../content/loader';
import { parseEventMarkdown } from '../content/markdown';
import {
  advance,
  eligibleEvents,
  emptyStats,
  forceScene,
  newLife,
  openingFor,
  resolveChoice,
  startOpening,
  visibleChoices,
} from '../engine/life';
import { Rng } from '../engine/rng';
import { GENDERS, type GameState, type MetaState, type NewLifeInput } from '../engine/types';
import { freshLife, lifeInput } from './fixtures';
import { SCENE_TEMPLATE, TEMPLATE } from '../workshop/templates';

const md = (src: string) => buildContent({ 'scene.md': src });
const problems = (src: string) => buildContentReport({ 'scene.md': src }).problems.map((p) => p.message);

/** One opening with a conditional first beat, a branch that rejoins, and an overlay scene. */
const SCENE = `
---
id: test_opening
title: Test Opening
scene: opening
when: { birthplace: [loguetown, zou] }
---
# Mink Wake
when: { race: mink }
You wake with fur.
## Get up
→ next: Middle

# Wake
You wake.
## Get up

# Middle
The middle.
## Go on
→ history +5
## Take the long way
→ next: Long Way

# Long Way
branch: true
A detour.
## Back to it
→ flag: took_long_way

# End
The end.
## Begin
Done.

---
id: test_overlays
title: Overlays
scene: overlay
---
# For Everyone
Everyone sees this.
## OK
→ flag: saw_overlay

# Minks Only
when: { race: mink }
Not for humans.
## OK
→ flag: saw_mink
`;

/** Plays the pending beats, always taking `choice` (or the first if there's no such choice); returns the titles seen. */
function playAll(s: GameState, content: Content, choice = 0): { state: GameState; seen: string[] } {
  const seen: string[] = [];
  for (let i = 0; s.pendingEvent && i < 50; i++) {
    const e = content.eventsById.get(s.pendingEvent.eventId)!;
    seen.push(e.title);
    s = resolveChoice(s, content, Math.min(choice, visibleChoices(s, e).length - 1));
  }
  return { state: s, seen };
}

describe('scene markdown', () => {
  it('splits a scene into beats, with their "when" and "branch" lines', () => {
    const { events, problems } = parseEventMarkdown(SCENE);
    expect(problems).toEqual([]);
    const beats = events[0]!.raw.beats as any[];
    expect(beats.map((b) => b.title)).toEqual(['Mink Wake', 'Wake', 'Middle', 'Long Way', 'End']);
    expect(beats[0].conditions).toEqual({ race: ['mink'] });
    expect(beats[3].branch).toBe(true);
    expect(beats[2].choices[1].result.next).toBe('Long Way');
  });

  it('reads "next:" as a beat title, to the end of the line', () => {
    const parsed = parseEventMarkdown(`---\nid: a\ntitle: A\nscene: opening\n---\n# One\nT.\n## Go\n→ flag: x, next: The Other One\n`);
    const choice = (parsed.events[0]!.raw.beats as any[])[0].choices[0];
    expect(choice.result).toEqual({ text: '', effects: { flags: { x: true } }, next: 'The Other One' });
  });

  it('refuses text before the first beat', () => {
    const parsed = parseEventMarkdown(`---\nid: a\ntitle: A\nscene: opening\n---\nStray text.\n# One\nT.\n## Go\n`);
    expect(parsed.problems[0]!.message).toMatch(/start it with "# Beat title"/);
  });

  it('reads subject and morale effects', () => {
    const parsed = parseEventMarkdown(`---\nid: a\ntitle: A\n---\nText.\n→ history +5, sea_lore +3, morale -10\n`);
    expect(parsed.events[0]!.raw.effects).toEqual({ subjects: { history: 5, sea_lore: 3 }, morale: -10 });
  });
});

describe('scene checks', () => {
  const scene = (beats: string, kind = 'opening') => `---\nid: s\ntitle: S\nscene: ${kind}\n---\n${beats}`;

  it('accepts the example and the Workshop templates', () => {
    expect(problems(SCENE)).toEqual([]);
    expect(problems(SCENE_TEMPLATE)).toEqual([]);
    expect(problems(TEMPLATE)).toEqual([]);
  });

  it('reports a "next:" that matches no beat, and one outside a scene', () => {
    expect(problems(scene('# One\nT.\n## Go\n→ next: Nowhere\n'))).toContainEqual(expect.stringMatching(/doesn't match any beat/));
    expect(problems(`---\nid: e\ntitle: E\n---\nT.\n## Go\n→ next: One\n`)).toContainEqual(expect.stringMatching(/only works inside a scene/));
  });

  it('reports a branch nothing leads to, twin beat titles, a beat with no choices, and an overlay that jumps', () => {
    expect(problems(scene('# One\nT.\n## Go\n# Side\nbranch: true\nT.\n## Back\n'))).toContainEqual(
      expect.stringMatching(/never reached/),
    );
    expect(problems(scene('# One\nT.\n## Go\n# One\nT.\n## Go\n'))).toContainEqual(expect.stringMatching(/Two beats are called/));
    expect(problems(scene('# One\nT.\n'))).toContainEqual(expect.stringMatching(/at least one choice/));
    expect(problems(scene('# One\nT.\n## Go\n→ next: Two\n# Two\nT.\n## OK\n', 'overlay'))).toContainEqual(
      expect.stringMatching(/can't use "next:"/),
    );
  });

  it('keeps scenes out of the turn-by-turn events, but can look up their beats', () => {
    const content = md(SCENE);
    expect(content.events).toEqual([]);
    expect(content.scenes.map((s) => s.id)).toEqual(['test_opening', 'test_overlays']);
    expect(content.eventsById.get('test_opening/long_way')?.title).toBe('Long Way');
  });
});

describe('scenes in play', () => {
  const content = md(SCENE);

  it('flows beat to beat, skipping beats whose "when" fails, with overlays after the first beat', () => {
    const { state, seen } = playAll(startOpening(freshLife(), content), content);
    expect(seen).toEqual(['Wake', 'For Everyone', 'Middle', 'End']);
    expect(state.character.subjects.history).toBe(5);
    expect(state.character.flags.saw_overlay).toBe(true);
    expect(state.date).toEqual(freshLife().date);
  });

  it('shows what a choice did above the beat that follows it', () => {
    let s = startOpening(freshLife(), content);
    s = resolveChoice(s, content, 0); // Wake: "Get up" says and does nothing
    expect(s.pendingEvent?.previous).toBeUndefined();
    s = resolveChoice(s, content, 0); // overlay: sets a flag, which describeEffects doesn't show
    s = resolveChoice(s, content, 0); // Middle: "Go on", history +5
    expect(s.pendingEvent?.eventId).toBe('test_opening/end');
    expect(s.pendingEvent?.previous).toMatchObject({ choice: 'Go on', effects: expect.stringContaining('History') });
    s = resolveChoice(s, content, 0); // End: the scene is over, so the last outcome goes to the log only
    expect(s.pendingEvent).toBeNull();
    expect(s.log.at(-1)?.text).toContain('Done.');
  });

  it('takes a branch and rejoins the main line', () => {
    let s = startOpening(freshLife(), content);
    s = resolveChoice(s, content, 0); // Wake
    s = resolveChoice(s, content, 0); // overlay
    const { state, seen } = playAll(resolveChoice(s, content, 1), content); // Middle: the long way
    expect(seen).toEqual(['Long Way', 'End']);
    expect(state.character.flags.took_long_way).toBe(true);
  });

  it('gives a conditional first beat to the character it fits, and jumps on with "next:"', () => {
    const { seen } = playAll(startOpening(freshLife({ birthplace: 'zou', race: 'mink' }), content), content);
    expect(seen).toEqual(['Mink Wake', 'For Everyone', 'Minks Only', 'Middle', 'End']);
  });

  it('starts nothing when no opening fits', () => {
    expect(startOpening(freshLife({ birthplace: 'baterilla' }), content).pendingEvent).toBeNull();
  });

  it('keeps time still until the scene is over', () => {
    const s = startOpening(freshLife(), content);
    const r = advance(s, content, { kind: 'turns', count: 1 });
    expect(r.turns).toBe(0);
    expect(r.state).toBe(s);
  });

  it('never fires a scene beat as a turn\'s event', () => {
    let g = freshLife();
    expect(eligibleEvents(g, content)).toEqual([]);
    for (let i = 0; i < 48; i++) g = advance(g, content, { kind: 'turns', count: 1 }).state;
    expect(Object.keys(g.eventHistory)).toEqual([]);
  });

  it('lets the Workshop play any scene, ignoring its conditions', () => {
    const elsewhere = freshLife({ birthplace: 'baterilla' });
    expect(playAll(forceScene(elsewhere, content, 'test_opening'), content).seen[0]).toBe('Wake');
    expect(playAll(forceScene(elsewhere, content, 'test_overlays'), content).seen).toEqual(['For Everyone']);
  });
});

// ── The real openings ────────────────────────────────────────────

const RICH: MetaState = { prestige: 0, totalPrestigeEarned: 10_000, livesLived: 0, achievements: [], bestBounty: 0, oldestAge: 0 };

/** Every playable start: birthplace × race × gender, plus one with a fruit, the D. and a past life. */
function starts(): NewLifeInput[] {
  const out: NewLifeInput[] = [];
  for (const b of BIRTHPLACES) {
    for (const race of compatibleRaces(b.id)) {
      for (const gender of GENDERS) out.push(lifeInput({ birthplace: b.id, race, gender, allocation: emptyStats() }));
      out.push(lifeInput({ birthplace: b.id, race, devilFruit: DEVIL_FRUITS[0]!.id, willOfD: true, pastLife: 'chef' }));
    }
  }
  return out;
}

function tryLife(input: NewLifeInput): GameState | null {
  try {
    return newLife(input, RICH);
  } catch {
    return null; // a combination creation doesn't allow (forced gender, cost)
  }
}

/** Plays a whole scene with random choices and forced check results. */
function playRandomly(s: GameState, content: Content, rng: Rng): { state: GameState; beats: string[] } {
  const beats: string[] = [];
  for (let i = 0; s.pendingEvent && i < 50; i++) {
    beats.push(s.pendingEvent.eventId);
    const event = content.eventsById.get(s.pendingEvent.eventId)!;
    const n = visibleChoices(s, event).length;
    s = resolveChoice(s, content, rng.int(0, n - 1), rng.chance(0.5) ? 'success' : 'failure');
  }
  return { state: s, beats };
}

describe('the openings', () => {
  const content = getContent();
  const lives = starts().map(tryLife).filter((s): s is GameState => s !== null);

  it('has exactly one opening scene per birthplace, plus one overlay scene', () => {
    const openings = content.scenes.filter((s) => s.kind === 'opening');
    for (const b of BIRTHPLACES) {
      expect(openings.filter((s) => s.conditions?.birthplace?.includes(b.id)).map((s) => s.id), b.id).toEqual([`opening_${b.id}`]);
    }
    expect(openings).toHaveLength(BIRTHPLACES.length);
    expect(content.scenes.filter((s) => s.kind === 'overlay')).toHaveLength(1);
  });

  it('starts every birthplace, race and gender on its birthplace\'s opening', () => {
    const wrong = lives.filter((s) => openingFor(s, content)?.id !== `opening_${s.character.birthplace}`);
    expect(wrong.map((s) => `${s.character.birthplace}/${s.character.race}`)).toEqual([]);
  });

  it('always plays through to the last beat: alive, nothing pending, no time passed', () => {
    for (const life of lives) {
      const scene = openingFor(life, content)!;
      for (let seed = 1; seed <= 6; seed++) {
        const { state, beats } = playRandomly(startOpening(life, content), content, new Rng(seed));
        expect(state.pendingEvent, beats.join(' → ')).toBeNull();
        expect(state.eventQueue).toEqual([]);
        expect(state.character.alive).toBe(true);
        expect(state.date).toEqual(life.date);
        expect(beats.at(-1), `${scene.id} should end on its last beat`).toBe(scene.beats.at(-1)!.id);
      }
    }
  });

  it('plays the overlays for the past life, the D., a fruit and race, in that order', () => {
    const life = tryLife(
      lifeInput({ birthplace: 'loguetown', race: 'lunarian', devilFruit: DEVIL_FRUITS[0]!.id, willOfD: true, pastLife: 'chef' }),
    )!;
    let s = resolveChoice(startOpening(life, content), content, 0); // the first beat
    const seen: string[] = [];
    while (s.pendingEvent?.eventId.startsWith('opening_overlays/')) {
      seen.push(content.eventsById.get(s.pendingEvent.eventId)!.title);
      s = resolveChoice(s, content, 0);
    }
    expect(seen).toEqual(['Your Last Life (chef)', 'A Hidden Letter', 'A Strange Taste', 'Fire on Your Back']);
  });

  it('gives a Tontatta born in Dressrosa their own start, joining everyone at the Colosseum', () => {
    const dwarf = playAll(startOpening(tryLife(lifeInput({ birthplace: 'dressrosa', race: 'dwarf' }))!, content), content).seen;
    const human = playAll(startOpening(tryLife(lifeInput({ birthplace: 'dressrosa', race: 'human' }))!, content), content).seen;
    expect(dwarf.slice(0, 2)).toEqual(['Green Bit', 'Your Last Life (office worker)']);
    expect(dwarf).toContain('The Bread Run');
    expect(dwarf).not.toContain('Flowers');
    expect(human).not.toContain('Green Bit');
    expect(dwarf.slice(dwarf.indexOf('The Colosseum'))).toEqual(human.slice(human.indexOf('The Colosseum')));
  });

  it('keeps Robin your friend even if you part ways at Ohara', () => {
    let s = startOpening(tryLife(lifeInput({ birthplace: 'ohara' }))!, content);
    while (s.pendingEvent && s.pendingEvent.eventId !== 'opening_ohara/adrift') s = resolveChoice(s, content, 0);
    const adrift = content.eventsById.get('opening_ohara/adrift')!;
    const part = visibleChoices(s, adrift).findIndex((c) => c.result?.effects?.flags?.ohara_parted_from_robin);
    s = resolveChoice(s, content, part);
    expect(s.character.flags).toMatchObject({ ohara_parted_from_robin: true, robin_ally: true });
  });
});
