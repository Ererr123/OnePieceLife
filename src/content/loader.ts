import { parse } from 'yaml';
import { BIRTHPLACES_BY_ID } from './birthplaces';
import { eventFileSchema, type GameEvent } from './schema';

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
      const conds = [event.conditions, ...(event.choices ?? []).map((c) => c.requires)];
      for (const id of conds.flatMap((c) => c?.birthplace ?? [])) {
        if (!BIRTHPLACES_BY_ID.has(id)) {
          throw new Error(`Unknown birthplace "${id}" in event "${event.id}" (${file})`);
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
