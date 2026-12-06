import { parse } from 'yaml';
import { BIRTHPLACES_BY_ID } from './birthplaces';
import { DEVIL_FRUITS_BY_ID } from './devilFruits';
import { parseEventMarkdown } from './markdown';
import { PAST_LIVES_BY_ID } from './pastLives';
import { eventSchema, type Effects, type GameEvent } from './schema';

export interface EventSource {
  file: string;
  /** Line where the event starts (Markdown files only). */
  line?: number;
}

export interface Content {
  events: GameEvent[];
  eventsById: Map<string, GameEvent>;
  /** Where each event was written, for error messages and the Event Workshop. */
  sources: Map<string, EventSource>;
}

export interface ContentProblem {
  file: string;
  line?: number;
  eventId?: string;
  message: string;
}

export interface ContentReport {
  /** Every event that passed validation. */
  content: Content;
  /** Everything that didn't, with file and line where known. */
  problems: ContentProblem[];
}

/** "events/flevance.md:12" */
export function formatProblem(p: ContentProblem): string {
  const where = p.line ? `${p.file}:${p.line}` : p.file;
  return `${where}${p.eventId ? ` (${p.eventId})` : ''}: ${p.message}`;
}

/** Files in the events folder that aren't events (docs, drafts). */
function isEventFile(file: string): boolean {
  const name = file.split('/').pop() ?? file;
  return /\.(ya?ml|md)$/i.test(name) && !name.startsWith('_') && !/^readme\.md$/i.test(name);
}

/** Checks ids that the schema can't know about (birthplaces, fruits, past lives). */
function referenceProblems(event: GameEvent): string[] {
  const out: string[] = [];
  const choices = event.choices ?? [];
  const conds = [
    event.conditions,
    ...choices.flatMap((c) => [c.requires, c.check?.advantage, c.check?.disadvantage]),
  ];
  for (const id of conds.flatMap((c) => c?.birthplace ?? [])) {
    if (!BIRTHPLACES_BY_ID.has(id)) out.push(`Unknown birthplace "${id}"`);
  }
  for (const id of conds.flatMap((c) => c?.pastLife ?? [])) {
    if (!PAST_LIVES_BY_ID.has(id)) out.push(`Unknown past life "${id}"`);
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
    if (!DEVIL_FRUITS_BY_ID.has(id)) out.push(`Unknown devil fruit "${id}"`);
  }
  return out;
}

/** Raw (unvalidated) events from one file, with the line each starts on. */
function readFile(file: string, raw: string, problems: ContentProblem[]): { raw: unknown; line?: number }[] {
  if (/\.md$/i.test(file)) {
    const parsed = parseEventMarkdown(raw);
    for (const p of parsed.problems) problems.push({ file, line: p.line, message: p.message });
    return parsed.events;
  }
  let data: unknown;
  try {
    data = parse(raw) ?? [];
  } catch (e) {
    problems.push({ file, message: `YAML error: ${e instanceof Error ? e.message.split('\n')[0] : e}` });
    return [];
  }
  if (!Array.isArray(data)) {
    problems.push({ file, message: 'A YAML event file should be a list of events (each starting with "- id:")' });
    return [];
  }
  return data.map((raw) => ({ raw }));
}

/**
 * Parses and validates event files (YAML or Markdown). Invalid events are left
 * out and reported; the rest are usable. The Event Workshop shows the report.
 */
export function buildContentReport(files: Record<string, string>): ContentReport {
  const events: GameEvent[] = [];
  const eventsById = new Map<string, GameEvent>();
  const sources = new Map<string, EventSource>();
  const problems: ContentProblem[] = [];

  for (const [file, raw] of Object.entries(files)) {
    if (!isEventFile(file)) continue;
    for (const item of readFile(file, raw, problems)) {
      const id =
        item.raw && typeof item.raw === 'object' && typeof (item.raw as { id?: unknown }).id === 'string'
          ? (item.raw as { id: string }).id
          : undefined;
      const result = eventSchema.safeParse(item.raw);
      if (!result.success) {
        for (const i of result.error.issues) {
          problems.push({ file, line: item.line, eventId: id, message: `${i.path.join('.') || '(event)'}: ${i.message}` });
        }
        continue;
      }
      const event = result.data;
      const refs = referenceProblems(event);
      if (refs.length) {
        for (const message of refs) problems.push({ file, line: item.line, eventId: event.id, message });
        continue;
      }
      if (eventsById.has(event.id)) {
        const first = sources.get(event.id)!;
        problems.push({
          file,
          line: item.line,
          eventId: event.id,
          message: `Duplicate event id "${event.id}" (also in ${first.file}${first.line ? `:${first.line}` : ''})`,
        });
        continue;
      }
      eventsById.set(event.id, event);
      sources.set(event.id, { file, line: item.line });
      events.push(event);
    }
  }
  return { content: { events, eventsById, sources }, problems };
}

/** Like buildContentReport, but throws if anything is wrong (the game and tests use this). */
export function buildContent(files: Record<string, string>): Content {
  const { content, problems } = buildContentReport(files);
  if (problems.length) {
    throw new Error(`Invalid content:\n${problems.map((p) => `  ${formatProblem(p)}`).join('\n')}`);
  }
  return content;
}

export const rawEventFiles = import.meta.glob<string>('./events/**/*.{yaml,yml,md}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * While writing (the dev server), a broken event is skipped and reported in
 * the Event Workshop instead of crashing the game. Tests and the published
 * build stay strict: any problem is an error.
 */
const lenient = import.meta.env.DEV && import.meta.env.MODE !== 'test';

let cachedReport: ContentReport | null = null;
function report(): ContentReport {
  cachedReport ??= buildContentReport(rawEventFiles);
  return cachedReport;
}

export function getContent(): Content {
  const r = report();
  if (r.problems.length && !lenient) {
    throw new Error(`Invalid content:\n${r.problems.map((p) => `  ${formatProblem(p)}`).join('\n')}`);
  }
  return r.content;
}

/** Problems in the content folder (always empty outside the dev server, where they'd have thrown). */
export function getContentProblems(): ContentProblem[] {
  return report().problems;
}
