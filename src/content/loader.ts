import { parse } from 'yaml';
import { BIRTHPLACES_BY_ID } from './birthplaces';
import { DEVIL_FRUITS_BY_ID } from './devilFruits';
import { parseEventMarkdown } from './markdown';
import { PAST_LIVES_BY_ID } from './pastLives';
import { eventSchema, sceneSchema, type Conditions, type Effects, type GameEvent, type Outcome, type SceneDef, type SceneKind } from './schema';

export interface EventSource {
  file: string;
  /** Line where the event starts (Markdown files only). */
  line?: number;
}

/**
 * One beat of a scene, ready to play like an event. Its id is
 * `<scene id>/<title in snake_case>`, and its choices' `next` hold beat ids.
 */
export interface Beat extends GameEvent {
  scene: string;
  /** Only reached through a `next:`; the scene's flow passes it by. */
  branch: boolean;
}

export interface Scene {
  id: string;
  title: string;
  kind: SceneKind;
  tone?: GameEvent['tone'];
  conditions?: Conditions;
  /** In the order written: the order the scene flows in. */
  beats: Beat[];
}

export interface Content {
  /** Events that fire on turns of their own (not scene beats). */
  events: GameEvent[];
  /** Every event and every scene beat, by id (a pending event can be either). */
  eventsById: Map<string, GameEvent>;
  scenes: Scene[];
  scenesById: Map<string, Scene>;
  /** Every scene beat, by id. */
  beats: Map<string, Beat>;
  /** Where each event and scene was written, for error messages and the Event Workshop. */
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
function referenceProblems(event: GameEvent, extra: (Conditions | undefined)[] = []): string[] {
  const out: string[] = [];
  const choices = event.choices ?? [];
  const conds = [
    ...extra,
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

/** A beat title as an id: "The Girl" → "the_girl". */
export function beatSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** Every outcome an event's choices can lead to. */
export function outcomesOf(e: GameEvent): Outcome[] {
  return (e.choices ?? []).flatMap((c) => (c.check ? [c.check.success, c.check.failure] : c.result ? [c.result] : []));
}

/** Turns a validated scene into playable beats, with `next:` titles resolved to beat ids. */
function compileScene(def: SceneDef): { scene: Scene; problems: string[] } {
  const problems: string[] = [];
  const ids = new Map<string, string>();
  for (const b of def.beats) {
    const slug = beatSlug(b.title);
    if (ids.has(slug)) problems.push(`Two beats are called "${b.title}"; beat titles must differ`);
    ids.set(slug, `${def.id}/${slug}`);
  }
  const linked = new Set<string>();
  const beats: Beat[] = def.beats.map((b) => {
    const resolve = (o: Outcome): Outcome => {
      if (!o.next) return o;
      const id = ids.get(beatSlug(o.next));
      if (!id) {
        problems.push(`"next: ${o.next}" doesn't match any beat title in this scene`);
        return { ...o, next: undefined };
      }
      linked.add(id);
      return { ...o, next: id };
    };
    return {
      id: ids.get(beatSlug(b.title))!,
      title: b.title,
      text: b.text,
      tone: def.tone,
      weight: 0,
      once: true,
      cooldown: 0,
      priority: false,
      conditions: b.conditions,
      choices: b.choices.map((c) =>
        c.check
          ? { ...c, check: { ...c.check, success: resolve(c.check.success), failure: resolve(c.check.failure) } }
          : { ...c, result: resolve(c.result!) },
      ),
      scene: def.id,
      branch: b.branch,
    };
  });
  for (const b of beats) {
    if (b.branch && !linked.has(b.id)) problems.push(`Branch beat "${b.title}" is never reached: no choice says "next: ${b.title}"`);
  }
  if (def.scene === 'overlay') {
    for (const b of beats) {
      if (outcomesOf(b).some((o) => o.next)) problems.push(`Overlay beats play one at a time, so "${b.title}" can't use "next:"`);
    }
  }
  return {
    scene: { id: def.id, title: def.title, kind: def.scene, tone: def.tone, conditions: def.conditions, beats },
    problems,
  };
}

/**
 * Parses and validates event and scene files (YAML or Markdown). Invalid ones
 * are left out and reported; the rest are usable. The Event Workshop shows the report.
 */
export function buildContentReport(files: Record<string, string>): ContentReport {
  const events: GameEvent[] = [];
  const eventsById = new Map<string, GameEvent>();
  const scenes: Scene[] = [];
  const scenesById = new Map<string, Scene>();
  const beats = new Map<string, Beat>();
  const sources = new Map<string, EventSource>();
  const problems: ContentProblem[] = [];

  const claim = (id: string, file: string, line: number | undefined): boolean => {
    const first = sources.get(id);
    if (first) {
      problems.push({
        file,
        line,
        eventId: id,
        message: `Duplicate event id "${id}" (also in ${first.file}${first.line ? `:${first.line}` : ''})`,
      });
      return false;
    }
    sources.set(id, { file, line });
    return true;
  };

  for (const [file, raw] of Object.entries(files)) {
    if (!isEventFile(file)) continue;
    for (const item of readFile(file, raw, problems)) {
      const obj = item.raw && typeof item.raw === 'object' ? (item.raw as Record<string, unknown>) : {};
      const id = typeof obj.id === 'string' ? obj.id : undefined;
      const report = (message: string) => problems.push({ file, line: item.line, eventId: id, message });

      if ('scene' in obj) {
        const result = sceneSchema.safeParse(item.raw);
        if (!result.success) {
          for (const i of result.error.issues) report(`${i.path.join('.') || '(scene)'}: ${i.message}`);
          continue;
        }
        const { scene, problems: sceneProblems } = compileScene(result.data);
        const refs = scene.beats.flatMap((b) => referenceProblems(b, [scene.conditions]));
        if (sceneProblems.length || refs.length) {
          for (const message of [...sceneProblems, ...new Set(refs)]) report(message);
          continue;
        }
        if (!claim(scene.id, file, item.line)) continue;
        scenes.push(scene);
        scenesById.set(scene.id, scene);
        for (const b of scene.beats) {
          beats.set(b.id, b);
          eventsById.set(b.id, b);
        }
        continue;
      }

      const result = eventSchema.safeParse(item.raw);
      if (!result.success) {
        for (const i of result.error.issues) report(`${i.path.join('.') || '(event)'}: ${i.message}`);
        continue;
      }
      const event = result.data;
      const refs = referenceProblems(event);
      if (outcomesOf(event).some((o) => o.next)) refs.push('"next:" only works inside a scene (a file with a "scene:" header)');
      if (refs.length) {
        for (const message of refs) report(message);
        continue;
      }
      if (!claim(event.id, file, item.line)) continue;
      eventsById.set(event.id, event);
      events.push(event);
    }
  }
  return { content: { events, eventsById, scenes, scenesById, beats, sources }, problems };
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
