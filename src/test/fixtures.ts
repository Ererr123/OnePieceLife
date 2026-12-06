import { stringify } from 'yaml';
import { buildContent, type Content } from '../content/loader';
import { ACTIONS, ageUp, doAction, emptyStats, newLife, resolveChoice, visibleChoices } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { Rng } from '../engine/rng';
import type { GameState, NewLifeInput } from '../engine/types';

/** Build validated Content from plain objects (goes through the real YAML + schema path). */
export function fixtureContent(events: unknown[]): Content {
  return buildContent({ 'fixture.yaml': stringify(events) });
}

export const EMPTY_CONTENT = fixtureContent([]);

export function lifeInput(over: Partial<NewLifeInput> = {}): NewLifeInput {
  return {
    name: 'Test Tester',
    gender: 'male',
    birthplace: 'loguetown',
    race: 'human',
    allocation: emptyStats(),
    seed: 1,
    ...over,
  };
}

export function freshLife(over: Partial<NewLifeInput> = {}): GameState {
  return newLife(lifeInput(over), INITIAL_META);
}

/** A bot that plays a whole life with seeded random decisions. */
export function playLife(
  content: Content,
  seed: number,
  maxYears = 150,
  over: Partial<NewLifeInput> = {},
): GameState {
  const bot = new Rng(seed ^ 0xabcdef);
  let s = freshLife({ seed, ...over });
  for (let i = 0; i < maxYears && s.character.alive; i++) {
    while (s.actionsLeft > 0) {
      const options = ACTIONS.filter((a) => s.character.age >= a.minAge);
      s = doAction(s, options[bot.int(0, options.length - 1)]!.id);
    }
    s = ageUp(s, content);
    if (s.pendingEvent) {
      const ev = content.eventsById.get(s.pendingEvent.eventId)!;
      const n = visibleChoices(s, ev).length;
      if (n === 0) throw new Error(`event ${ev.id} has no visible choices`);
      s = resolveChoice(s, content, bot.int(0, n - 1));
    }
  }
  return s;
}
