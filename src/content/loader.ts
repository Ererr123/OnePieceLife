import { parse } from 'yaml';
import { BIRTHPLACES_BY_ID } from './birthplaces';
import { DEVIL_FRUITS_BY_ID } from './devilFruits';
import { PAST_LIVES_BY_ID } from './pastLives';
import { eventFileSchema, type Effects, type GameEvent } from './schema';

export interface Content {
  events: GameEvent[];
  eventsById: Map<string, GameEvent>;
}

/**
 * Parse and validate raw YAML files. Throws with the file name and the
 * failing path, so content mistakes surface at load/test time.
 */
export function buildContent(files: Record<string, string>): Content {
  const events: GameEvent[] = [];
  const eventsById = new Map<string, GameEvent>();

  for (const [file, raw] of Object.entries(files)) {
    const result = eventFileSchema.safeParse(parse(raw) ?? []);
    if (!result.success) {
      const issues = result.error.issues
        .map((i) => `  ${i.path.join('.')}: ${i.message}`)
        .join('\n');
      throw new Error(`Invalid content in ${file}:\n${issues}`);
    }
    for (const event of result.data) {
      const choices = event.choices ?? [];
      const conds = [
        event.conditions,
        ...choices.flatMap((c) => [c.requires, c.check?.advantage, c.check?.disadvantage]),
      ];
      for (const id of conds.flatMap((c) => c?.birthplace ?? [])) {
        if (!BIRTHPLACES_BY_ID.has(id)) {
          throw new Error(`Unknown birthplace "${id}" in event "${event.id}" (${file})`);
        }
      }
      for (const id of conds.flatMap((c) => c?.pastLife ?? [])) {
        if (!PAST_LIVES_BY_ID.has(id)) {
          throw new Error(`Unknown past life "${id}" in event "${event.id}" (${file})`);
        }
      }
      const effects: (Effects | undefined)[] = [
        event.effects,
        ...choices.flatMap((c) => [c.result?.effects, c.check?.success.effects, c.check?.failure.effects]),
      ];
      const fruitIds = [
        ...conds.flatMap((c) => c?.devilFruit ?? []),
        ...effects.flatMap((e) => [e?.devilFruit, e?.holdFruit].filter((id): id is string => !!id)),
      ];
      for (const id of fruitIds) {
        if (!DEVIL_FRUITS_BY_ID.has(id)) {
          throw new Error(`Unknown devil fruit "${id}" in event "${event.id}" (${file})`);
        }
      }
      if (eventsById.has(event.id)) {
        throw new Error(`Duplicate event id "${event.id}" in ${file}`);
      }
      eventsById.set(event.id, event);
      events.push(event);
    }
  }
  return { events, eventsById };
}

const rawFiles = import.meta.glob<string>('./events/*.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
});

let cached: Content | null = null;
export function getContent(): Content {
  cached ??= buildContent(rawFiles);
  return cached;
}
