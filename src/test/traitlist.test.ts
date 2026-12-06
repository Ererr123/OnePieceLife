import { describe, expect, it } from 'vitest';
import { BIRTHPLACES } from '../content/birthplaces';
import { DEVIL_FRUITS } from '../content/devilFruits';
import { PAST_LIVES } from '../content/pastLives';
import { RACES_DATA } from '../content/races';
import { WILL_OF_D } from '../content/willOfD';
import { withSign } from '../ui/TraitList';

describe('creation option lines', () => {
  it('adds a sign only to lines that don’t already have one', () => {
    expect(withSign('+', 'Breathes underwater')).toBe('+ Breathes underwater');
    expect(withSign('+', '+1 Agility')).toBe('+1 Agility');
    expect(withSign('−', '-1 Strength')).toBe('−1 Strength');
    expect(withSign('−', '−2 Charisma')).toBe('−2 Charisma');
    expect(withSign('•', 'Forced race: Mink')).toBe('• Forced race: Mink');
    expect(withSign('−', 'Hated: -30 pirate rep, -50 revolutionary rep')).toBe('− Hated: −30 pirate rep, −50 revolutionary rep');
    expect(withSign('+', 'Fish-Man Karate access')).toBe('+ Fish-Man Karate access');
  });

  // Every option, with its upsides and downsides, so the colours match the signs.
  const options: { id: string; advantages: readonly string[]; drawbacks?: readonly string[] }[] = [
    ...BIRTHPLACES,
    ...RACES_DATA,
    ...RACES_DATA.flatMap((r) => r.variants ?? []),
    ...DEVIL_FRUITS,
    ...PAST_LIVES,
    { id: 'will_of_d', ...WILL_OF_D },
  ];

  it.each(options.map((o) => [o.id, o] as const))('%s: no upside starts with a minus, no downside with a plus', (_, o) => {
    for (const a of o.advantages) expect(a, a).not.toMatch(/^[-−]\d/);
    for (const d of o.drawbacks ?? []) expect(d, d).not.toMatch(/^\+\d/);
  });
});
