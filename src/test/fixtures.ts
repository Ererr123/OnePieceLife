import { stringify } from 'yaml';
import { buildContent, type Content } from '../content/loader';
import { availableActivities } from '../engine/activities';
import { advance, emptyStats, newLife, resolveChoice, setAction, visibleChoices } from '../engine/life';
import { blockedReason } from '../engine/activities';
import type { ActivityId } from '../engine/types';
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
    birthMonth: 1,
    birthDay: 1,
    seed: 1,
    ...over,
  };
}

export function freshLife(over: Partial<NewLifeInput> = {}): GameState {
  return newLife(lifeInput(over), INITIAL_META);
}

/**
 * Months until the next birthday (12 from a fresh life), stopping early for a
 * pending event or death: the old yearly turn, for tests about years.
 */
export function passYear(s: GameState, content: Content): GameState {
  const age = s.character.age;
  // A month can stop early (an event, an ASI), so allow for up to a turn each.
  for (let i = 0; i < 24 && s.character.alive && !s.pendingEvent && s.character.age === age; i++) s = playMonth(s, content, s.action);
  return s;
}

/**
 * Plays to the end of the month doing `first` in its first two weeks and
 * `second` in its second (from mid-month, just the second). Something you
 * can't do (too hurt) becomes rest, as a player would pick. Stops early for an
 * event, an ASI, death, and the like, as the Next button does.
 */
export function playMonth(s: GameState, content: Content, first: ActivityId, second: ActivityId = first): GameState {
  for (let i = 0; i < 2 && s.character.alive && !s.pendingEvent; i++) {
    s = choose(s, s.half === 0 ? first : second);
    const r = advance(s, content, { kind: 'turns', count: 1 });
    s = r.state;
    if (r.stop !== 'done' || s.half === 0) break;
  }
  return s;
}

/** Sets the action, or rest if it can't be done right now. */
export function choose(s: GameState, id: ActivityId): GameState {
  const pick = blockedReason(s.character, id) ? 'rest' : id;
  return s.action === pick ? s : setAction(s, pick);
}

/** A bot that plays a whole life with seeded random activities and decisions. */
export function playLife(
  content: Content,
  seed: number,
  maxYears = 150,
  over: Partial<NewLifeInput> = {},
): GameState {
  const bot = new Rng(seed ^ 0xabcdef);
  let s = freshLife({ seed, ...over });
  let plan: [ActivityId, ActivityId] = ['live', 'live'];
  const endAge = s.character.age + maxYears;
  // Up to a turn per step: a month can stop early for an event or an ASI.
  for (let i = 0; i < maxYears * 24 && s.character.alive && s.character.age < endAge; i++) {
    if (i % 6 === 0) {
      const options = availableActivities(s.character);
      const pick = () => options[bot.int(0, options.length - 1)]!.id;
      plan = [pick(), pick()];
    }
    s = playMonth(s, content, plan[0], plan[1]);
    while (s.pendingEvent) {
      const ev = content.eventsById.get(s.pendingEvent.eventId)!;
      const n = visibleChoices(s, ev).length;
      if (n === 0) throw new Error(`event ${ev.id} has no visible choices`);
      s = resolveChoice(s, content, bot.int(0, n - 1));
    }
  }
  return s;
}

/**
 * A state shaped like save v9 (yearly turns), for migration tests: the year
 * instead of a date, actions instead of a routine, event years, and none of
 * the v10 character fields. Typed as GameState only so migrateGame accepts it.
 */
export function asV9(s: GameState): GameState {
  const { date, half: _h, monthTrained: _mt, action: _ac, eventQueue: _q, eventStreak: _e, eventHistory, ...rest } = s;
  const {
    birthMonth: _b,
    birthDay: _bd,
    fatigue: _f,
    morale: _m,
    bedridden: _d,
    subjects: _s,
    momentum: _mo,
    teacher: _t,
    fights: _fi,
    appearance: _ap,
    ...character
  } = s.character;
  return {
    ...rest,
    version: 9,
    year: date.year,
    actionsLeft: 3,
    eventHistory: Object.fromEntries(Object.entries(eventHistory).map(([id, d]) => [id, d.year])),
    character,
  } as unknown as GameState;
}

export const freshV9 = (over: Partial<NewLifeInput> = {}) => asV9(freshLife(over));
