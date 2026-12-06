import { describe, expect, it } from 'vitest';
import { buildContent, buildContentReport } from '../content/loader';
import { parseEffectsLine, parseEventMarkdown, parseRange } from '../content/markdown';

const md = (s: string) => s.replace(/^\n/, '');
const load = (src: string) => buildContent({ 'test.md': md(src) });
const problems = (src: string) => buildContentReport({ 'test.md': md(src) }).problems;

describe('Markdown events: format', () => {
  it('reads a full event with a check, and joins paragraphs', () => {
    const [ev] = load(`
---
id: rumor
title: Rumors
tone: story
once: true
when: { year: 1520+, region: east_blue, flags: heard_of_arlong }
---
Sailors talk about a fish-man
who rules a village.

They say he collects tribute.

## Confront him
check: str DC 18
advantage: { devilFruit: titanoboa }

### Success
The Sawtooth falls.
→ xp +200, bounty +5,000,000, world: changed_arlong_park

### Failure
You barely escape.
→ health -40

## Leave it
Canon holds, for now.
`).events;
    expect(ev).toMatchObject({
      id: 'rumor',
      tone: 'story',
      once: true,
      text: 'Sailors talk about a fish-man who rules a village.\n\nThey say he collects tribute.',
      conditions: { year: { min: 1520 }, region: ['east_blue'], flags: { heard_of_arlong: true } },
      choices: [
        {
          text: 'Confront him',
          check: {
            stat: 'strength',
            dc: 18,
            advantage: { devilFruit: ['titanoboa'] },
            success: {
              text: 'The Sawtooth falls.',
              effects: { xp: 200, bounty: 5_000_000, worldFlags: { changed_arlong_park: true } },
            },
            failure: { text: 'You barely escape.', effects: { health: -40 } },
          },
        },
        { text: 'Leave it', result: { text: 'Canon holds, for now.' } },
      ],
    });
  });

  it('reads several events in one file, skipping notes before the first and comments', () => {
    const { events } = load(`
# Notes for myself
anything here is ignored
---
id: one
title: One
---
First. <!-- tweak this later -->
→ strength +1
---
id: two
title: Two
---
<!--
a multi-line
note
-->
Second.
`);
    expect(events.map((e) => [e.id, e.text])).toEqual([
      ['one', 'First.'],
      ['two', 'Second.'],
    ]);
    expect(events[0]!.effects).toEqual({ stats: { strength: 1 } });
  });

  it('supports requires on a choice, and the full YAML "effects:" form', () => {
    const [ev] = load(`
---
id: e
title: E
---
Text.
## Pay them off
requires: { berries: 1000+ }
You pay.
effects: { berries: -1000, flags: { paid_off: true } }
`).events;
    expect(ev!.choices![0]).toEqual({
      text: 'Pay them off',
      requires: { berries: { min: 1000 } },
      result: { text: 'You pay.', effects: { berries: -1000, flags: { paid_off: true } } },
    });
  });
});

describe('Markdown events: shorthands', () => {
  it('ranges', () => {
    expect(parseRange('1520+')).toEqual({ min: 1520 });
    expect(parseRange('7-12')).toEqual({ min: 7, max: 12 });
    expect(parseRange('1518 to 1522')).toEqual({ min: 1518, max: 1522 });
    expect(parseRange('<=1519')).toEqual({ max: 1519 });
    expect(parseRange(1512)).toEqual({ min: 1512, max: 1512 });
    expect(parseRange('100,000,000+')).toEqual({ min: 100_000_000 });
    expect(parseRange({ min: 3 })).toEqual({ min: 3 });
  });

  it('effects', () => {
    expect(
      parseEffectsLine(
        'str +1, agility -2, health −20, xp 50, ฿ +1,000, berries 500, bounty +5,000,000, pirates rep +5, marines rep -10',
        1,
      ),
    ).toEqual({
      stats: { strength: 1, agility: -2 },
      health: -20,
      xp: 50,
      berries: 1500,
      bounty: 5_000_000,
      reputation: { pirates: 5, marines: -10 },
    });
    expect(
      parseEffectsLine(
        'flag: met_shanks, flag: debt = 3, flag: rank = captain, !flag: hiding, world: changed_x, !world: y, fruit: bari_bari, hold fruit: un_un, give away fruit, death: Lost at sea, alone',
        1,
      ),
    ).toEqual({
      flags: { met_shanks: true, debt: 3, rank: 'captain', hiding: false },
      worldFlags: { changed_x: true, y: false },
      devilFruit: 'bari_bari',
      holdFruit: 'un_un',
      giveAwayFruit: true,
      death: 'Lost at sea, alone',
    });
  });

  it('condition shorthands: single values become lists, flag names become true', () => {
    const [ev] = load(`
---
id: e
title: E
when: { birthplace: flevance, race: human, notFlags: cured, worldFlags: [a, b], stats: { intellect: 15+ } }
---
Text.
`).events;
    expect(ev!.conditions).toEqual({
      birthplace: ['flevance'],
      race: ['human'],
      notFlags: ['cured'],
      worldFlags: { a: true, b: true },
      stats: { intellect: { min: 15 } },
    });
  });
});

describe('Markdown events: mistakes are reported with the line', () => {
  it('an unknown effect', () => {
    expect(problems(`
---
id: e
title: E
---
Text.
→ healht -5
`)).toEqual([{ file: 'test.md', line: 6, message: 'Don’t understand the effect "healht -5"'.replace('’', "'") }]);
  });

  it('a check without Success/Failure, and Success without a check', () => {
    expect(problems(`
---
id: e
title: E
---
Text.
## Try
check: strength DC 10
`)[0]).toMatchObject({ line: 6, message: expect.stringMatching(/needs "### Success" and "### Failure"/) });
    expect(problems(`
---
id: e
title: E
---
Text.
## Try
### Success
yes
### Failure
no
`)[0]).toMatchObject({ message: expect.stringMatching(/no "check:" line/) });
  });

  it('a badly written check, and an unknown section', () => {
    expect(problems('---\nid: e\ntitle: E\n---\nT\n## Try\ncheck: strength 10\n')[0]!.message).toMatch(/strength DC 15/);
    expect(problems('---\nid: e\ntitle: E\n---\nT\n## Try\ncheck: strength DC 10\n### Win\nx\n')[0]).toMatchObject({
      line: 8,
      message: expect.stringMatching(/Unknown section/),
    });
  });

  it('schema mistakes point at the event header', () => {
    expect(problems('\n\n---\nid: e\ntitle: E\nwieght: 3\n---\nT\n')[0]).toMatchObject({
      line: 2, // md() drops the first blank line
      eventId: 'e',
      message: expect.stringMatching(/wieght/),
    });
    expect(problems('---\nid: e\ntitle: E\nwhen: { birthplace: atlantis }\n---\nT\n')[0]!.message).toMatch(
      /Unknown birthplace "atlantis"/,
    );
  });

  it('an unclosed header, broken YAML, and effects in the intro of an event with choices', () => {
    expect(problems('---\nid: e\ntitle: E\n')[0]!.message).toMatch(/never closed/);
    expect(problems('---\nid: e\ntitle: [oops\n---\nT\n')[0]!.message).toMatch(/Couldn't read the header/);
    expect(problems('---\nid: e\ntitle: E\n---\nT\n→ xp +5\n## Go\nok\n')[0]).toMatchObject({
      line: 6,
      message: expect.stringMatching(/under each choice/),
    });
  });

  it('good events still load when another one in the file is broken', () => {
    const report = buildContentReport({
      'mixed.md': '---\nid: good\ntitle: G\n---\nFine.\n---\nid: bad\ntitle: B\n---\n→ nonsense\n',
    });
    expect(report.content.events.map((e) => e.id)).toEqual(['good']);
    expect(report.problems).toHaveLength(1);
    expect(report.content.sources.get('good')).toEqual({ file: 'mixed.md', line: 1 });
  });

  it('README.md and _drafts are not loaded as events', () => {
    const report = buildContentReport({ 'README.md': '---\nnot: an event\n---\n', '_draft.md': '---\nid: x\n---\n' });
    expect(report.problems).toEqual([]);
    expect(report.content.events).toEqual([]);
  });

  it('parseEventMarkdown keeps going after a broken event', () => {
    const parsed = parseEventMarkdown('---\nid: a\n---\n→ ???\n---\nid: b\ntitle: B\n---\nok\n');
    expect(parsed.events.map((e) => e.raw.id)).toEqual(['b']);
    expect(parsed.problems).toHaveLength(1);
  });
});
