import { parse as parseYaml } from 'yaml';
import { FACTIONS, STAT_KEYS, SUBJECTS, type StatKey } from '../engine/types';

/**
 * Markdown event files: prose first, with a small YAML header for the logic.
 * The full format is documented in docs/WRITING_EVENTS.md. In short:
 *
 *   ---
 *   id: arlong_park_rumor
 *   title: Rumors from Cocoyasi
 *   when: { year: 1520+, region: east_blue }
 *   ---
 *   The event text. Blank lines separate paragraphs.
 *
 *   ## Sail there and confront him        ← a choice
 *   check: strength DC 18
 *   ### Success
 *   The Sawtooth falls.
 *   → xp +200, world: changed_arlong_park
 *   ### Failure
 *   You barely escape.
 *   → health -40
 *
 * This module turns that into the same plain objects a YAML event file
 * contains; the loader then validates them with the usual Zod schema.
 */

export interface ParsedEvent {
  /** The event object, before schema validation. */
  raw: Record<string, unknown>;
  /** Line of the event's opening `---`. */
  line: number;
}

export interface ParseProblem {
  line: number;
  message: string;
}

export interface ParsedFile {
  events: ParsedEvent[];
  problems: ParseProblem[];
}

class LineError extends Error {
  constructor(
    public line: number,
    message: string,
  ) {
    super(message);
  }
}

// ── Shorthands ───────────────────────────────────────────────────

const RANGE_KEYS = ['age', 'year', 'bounty', 'berries'] as const;
const LIST_KEYS = ['region', 'birthplace', 'race', 'pastLife', 'devilFruit', 'fruitType'] as const;
const FLAG_MAP_KEYS = ['flags', 'worldFlags'] as const;
const FLAG_LIST_KEYS = ['notFlags', 'notWorldFlags'] as const;

const toNumber = (s: string) => Number(s.replace(/[,_\s]/g, '').replace('−', '-'));

/**
 * "1520+" → { min: 1520 }, "1518-1522" → { min, max }, "<=1519" → { max },
 * 1520 → { min: 1520, max: 1520 }. Objects pass through unchanged.
 */
export function parseRange(value: unknown): unknown {
  if (typeof value === 'number') return { min: value, max: value };
  if (typeof value !== 'string') return value;
  const v = value.trim();
  let m: RegExpMatchArray | null;
  if ((m = v.match(/^([\d,_]+)\s*\+$/))) return { min: toNumber(m[1]!) };
  if ((m = v.match(/^(?:<=|≤)\s*([\d,_]+)$/))) return { max: toNumber(m[1]!) };
  if ((m = v.match(/^([\d,_]+)\s*(?:-|–|to)\s*([\d,_]+)$/))) return { min: toNumber(m[1]!), max: toNumber(m[2]!) };
  if ((m = v.match(/^([\d,_]+)$/))) return { min: toNumber(m[1]!), max: toNumber(m[1]!) };
  return value; // let the schema report it
}

/**
 * "1522-02+" → { min }, "<=1523-10" → { max }, "1522-02 to 1523-10" →
 * { min, max }, "1522-02" → that month only. Objects pass through unchanged.
 */
export function parseDateRange(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const v = value.trim();
  let m: RegExpMatchArray | null;
  if ((m = v.match(/^(\d{4}-\d{2})\s*\+$/))) return { min: m[1] };
  if ((m = v.match(/^(?:<=|≤)\s*(\d{4}-\d{2})$/))) return { max: m[1] };
  if ((m = v.match(/^(\d{4}-\d{2})\s*(?:to|–|\.\.)\s*(\d{4}-\d{2})$/))) return { min: m[1], max: m[2] };
  if ((m = v.match(/^(\d{4}-\d{2})$/))) return { min: m[1], max: m[1] };
  return value; // let the schema report it
}

/** Expands condition shorthands; anything unrecognised is left for the schema to reject. */
export function normalizeConditions(input: unknown): unknown {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return input;
  const c: Record<string, unknown> = { ...(input as Record<string, unknown>) };
  for (const k of RANGE_KEYS) if (k in c) c[k] = parseRange(c[k]);
  if ('date' in c) c.date = parseDateRange(c.date);
  if (typeof c.month === 'number') c.month = [c.month];
  if (c.stats && typeof c.stats === 'object') {
    c.stats = Object.fromEntries(Object.entries(c.stats as object).map(([k, v]) => [k, parseRange(v)]));
  }
  for (const k of LIST_KEYS) if (typeof c[k] === 'string') c[k] = [c[k]];
  for (const k of FLAG_MAP_KEYS) {
    if (typeof c[k] === 'string') c[k] = { [c[k] as string]: true };
    else if (Array.isArray(c[k])) c[k] = Object.fromEntries((c[k] as unknown[]).map((f) => [String(f), true]));
  }
  for (const k of FLAG_LIST_KEYS) if (typeof c[k] === 'string') c[k] = [c[k]];
  return c;
}

const STAT_ALIASES: Record<string, StatKey> = {
  ...Object.fromEntries(STAT_KEYS.map((k) => [k, k])),
  str: 'strength',
  agi: 'agility',
  end: 'endurance',
  int: 'intellect',
  cha: 'charisma',
  wil: 'willpower',
};

const NUM = String.raw`([+\-−]?\s*[\d][\d,_]*)`;

function parseFlagValue(raw: string | undefined): boolean | number | string {
  if (raw === undefined) return true;
  const v = raw.trim();
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v.replace(/^["']|["']$/g, '');
}

/**
 * Effects shorthand, one comma-separated list per `→` line:
 *   strength +1, health -20, xp +50, berries +1,000, bounty +5,000,000,
 *   pirates rep +5, flag: met_shanks, flag: debt = 3, !flag: hiding,
 *   world: changed_arlong_park, !world: x, fruit: bari_bari,
 *   hold fruit: un_un, give away fruit, death: Drowned at sea
 * `death:` takes the rest of the line, so put it last.
 */
export function parseEffectsLine(text: string, line: number, into: Record<string, any> = {}): Record<string, any> {
  let body = text;
  // `next:` names a beat by its title, so like `death:` it takes the rest of the line.
  // It isn't an effect: textAndEffects moves it onto the outcome.
  const next = body.match(/(?:^|,)\s*next:\s*(.+)$/i);
  if (next) {
    into.next = next[1]!.trim();
    body = body.slice(0, next.index);
  }
  const death = body.match(/(?:^|,)\s*death:\s*(.+)$/i);
  if (death) {
    into.death = death[1]!.trim();
    body = body.slice(0, death.index);
  }
  // Split on commas that aren't thousands separators ("5,000,000").
  const tokens = body
    .split(/,(?!\d{3}(?:\D|$))/)
    .map((t) => t.trim())
    .filter(Boolean);
  for (const token of tokens) {
    let m: RegExpMatchArray | null;
    if ((m = token.match(new RegExp(`^([a-z]+)\\s+rep\\s*${NUM}$`, 'i')))) {
      const faction = m[1]!.toLowerCase();
      if (!(FACTIONS as readonly string[]).includes(faction)) {
        throw new LineError(line, `Unknown faction "${m[1]}" (use ${FACTIONS.join(', ')})`);
      }
      (into.reputation ??= {})[faction] = (into.reputation[faction] ?? 0) + toNumber(m[2]!);
    } else if ((m = token.match(new RegExp(`^(?:฿|berries)\\s*${NUM}$`, 'i')))) {
      into.berries = (into.berries ?? 0) + toNumber(m[1]!);
    } else if ((m = token.match(new RegExp(`^(health|xp|bounty|morale)\\s*${NUM}$`, 'i')))) {
      const key = m[1]!.toLowerCase();
      into[key] = (into[key] ?? 0) + toNumber(m[2]!);
    } else if ((m = token.match(new RegExp(`^([a-z]+)\\s+progress\\s*${NUM}$`, 'i'))) && STAT_ALIASES[m[1]!.toLowerCase()]) {
      // "strength progress +40": training progress, not a flat point.
      const stat = STAT_ALIASES[m[1]!.toLowerCase()]!;
      (into.progress ??= {})[stat] = (into.progress[stat] ?? 0) + toNumber(m[2]!);
    } else if ((m = token.match(new RegExp(`^([a-z]+)\\s*${NUM}$`, 'i'))) && STAT_ALIASES[m[1]!.toLowerCase()]) {
      const stat = STAT_ALIASES[m[1]!.toLowerCase()]!;
      (into.stats ??= {})[stat] = (into.stats[stat] ?? 0) + toNumber(m[2]!);
    } else if (
      (m = token.match(new RegExp(`^([a-z_]+)\\s*${NUM}$`, 'i'))) &&
      (SUBJECTS as readonly string[]).includes(m[1]!.toLowerCase())
    ) {
      const subject = m[1]!.toLowerCase();
      (into.subjects ??= {})[subject] = (into.subjects[subject] ?? 0) + toNumber(m[2]!);
    } else if ((m = token.match(/^(!)?(flag|world):\s*([a-z0-9_]+)\s*(?:=\s*(.+))?$/i))) {
      const key = m[2]!.toLowerCase() === 'flag' ? 'flags' : 'worldFlags';
      (into[key] ??= {})[m[3]!] = m[1] ? false : parseFlagValue(m[4]);
    } else if ((m = token.match(/^hold fruit:\s*([a-z0-9_]+)$/i))) {
      into.holdFruit = m[1];
    } else if ((m = token.match(/^fruit:\s*([a-z0-9_]+)$/i))) {
      into.devilFruit = m[1];
    } else if (/^give away fruit$/i.test(token)) {
      into.giveAwayFruit = true;
    } else {
      throw new LineError(line, `Don't understand the effect "${token}"`);
    }
  }
  return into;
}

// ── Body parsing ─────────────────────────────────────────────────

interface Line {
  n: number;
  text: string;
}

/** Joins lines into paragraphs: blank lines split them, line breaks inside become spaces. */
function paragraphs(lines: Line[]): string {
  const out: string[] = [];
  let cur: string[] = [];
  for (const l of lines) {
    const t = l.text.trim();
    if (!t) {
      if (cur.length) out.push(cur.join(' '));
      cur = [];
    } else cur.push(t);
  }
  if (cur.length) out.push(cur.join(' '));
  return out.join('\n\n');
}

function yamlValue(src: string, line: number, what: string): unknown {
  try {
    return parseYaml(src);
  } catch (e) {
    throw new LineError(line, `Couldn't read ${what}: ${e instanceof Error ? e.message.split('\n')[0] : e}`);
  }
}

const EFFECT_LINE = /^(?:→|->)\s*(.*)$/;
const DIRECTIVE = /^(requires|check|advantage|disadvantage|effects):\s*(.*)$/i;

/**
 * Splits a block into prose lines and effects (`→ …` and `effects: {…}` lines).
 * A `next:` written among the effects comes back separately: it's where a
 * scene goes, not something that happens to you.
 */
function textAndEffects(lines: Line[]): { text: string; effects?: Record<string, any>; next?: string } {
  const prose: Line[] = [];
  let effects: Record<string, any> | undefined;
  for (const l of lines) {
    const t = l.text.trim();
    const fx = t.match(EFFECT_LINE);
    const yamlFx = t.match(/^effects:\s*(.+)$/i);
    if (fx) effects = parseEffectsLine(fx[1]!, l.n, effects ?? {});
    else if (yamlFx) effects = { ...(effects ?? {}), ...(yamlValue(yamlFx[1]!, l.n, 'effects') as object) };
    else prose.push(l);
  }
  const { next, ...rest } = effects ?? {};
  return {
    text: paragraphs(prose),
    ...(Object.keys(rest).length ? { effects: rest } : {}),
    ...(next ? { next } : {}),
  };
}

function parseChoice(title: Line, lines: Line[]): Record<string, unknown> {
  const choice: Record<string, unknown> = { text: title.text };
  let check: Record<string, unknown> | undefined;
  const rest: Line[] = [];
  const subsections: Record<string, Line[]> = {};
  let current: Line[] = rest;

  for (const l of lines) {
    const t = l.text.trim();
    const sub = t.match(/^###\s+(.+)$/);
    if (sub) {
      const name = sub[1]!.trim().toLowerCase();
      if (name !== 'success' && name !== 'failure') {
        throw new LineError(l.n, `Unknown section "### ${sub[1]}": use "### Success" or "### Failure"`);
      }
      current = subsections[name] = [];
      continue;
    }
    const d = current === rest ? t.match(DIRECTIVE) : null;
    if (d && d[1]!.toLowerCase() !== 'effects') {
      const key = d[1]!.toLowerCase();
      if (key === 'requires') choice.requires = normalizeConditions(yamlValue(d[2]!, l.n, 'requires'));
      else if (key === 'check') {
        const m = d[2]!.trim().match(/^([a-z]+)\s+DC\s*(\d+)$/i);
        const stat = m && STAT_ALIASES[m[1]!.toLowerCase()];
        if (!m || !stat) throw new LineError(l.n, `Write checks like "check: strength DC 15"`);
        check = { ...(check ?? {}), stat, dc: Number(m[2]) };
      } else {
        check = { ...(check ?? {}), [key]: normalizeConditions(yamlValue(d[2]!, l.n, key)) };
      }
      continue;
    }
    current.push(l);
  }

  if (check) {
    if (!subsections.success || !subsections.failure) {
      throw new LineError(title.n, `Choice "${title.text}" has a check, so it needs "### Success" and "### Failure"`);
    }
    if (paragraphs(rest)) {
      throw new LineError(title.n, `Choice "${title.text}" has a check: put its text under ### Success / ### Failure`);
    }
    choice.check = { ...check, success: textAndEffects(subsections.success), failure: textAndEffects(subsections.failure) };
  } else {
    if (subsections.success || subsections.failure) {
      throw new LineError(title.n, `Choice "${title.text}" has Success/Failure sections but no "check:" line`);
    }
    choice.result = textAndEffects(rest);
  }
  return choice;
}

function parseBody(lines: Line[], event: Record<string, unknown>): void {
  const intro: Line[] = [];
  const choices: Record<string, unknown>[] = [];
  let i = 0;
  while (i < lines.length && !/^##\s+/.test(lines[i]!.text.trim())) intro.push(lines[i++]!);
  while (i < lines.length) {
    const head = lines[i++]!;
    const title = { n: head.n, text: head.text.trim().replace(/^##\s+/, '').trim() };
    const block: Line[] = [];
    while (i < lines.length && !/^##\s+/.test(lines[i]!.text.trim())) block.push(lines[i++]!);
    choices.push(parseChoice(title, block));
  }
  const { text, effects, next } = textAndEffects(intro);
  if (next) {
    const at = intro.find((l) => /next:/i.test(l.text))!;
    throw new LineError(at.n, '"next:" goes under a choice: it says where that choice leads');
  }
  event.text = text;
  if (effects) {
    if (choices.length) {
      const fx = intro.find((l) => EFFECT_LINE.test(l.text.trim()) || /^effects:/i.test(l.text.trim()))!;
      throw new LineError(fx.n, 'An event with choices puts its effects under each choice, not in the intro');
    }
    event.effects = effects;
  }
  if (choices.length) event.choices = choices;
}

const BEAT_HEADING = /^#\s+(.+)$/;
const BEAT_DIRECTIVE = /^(when|branch):\s*(.*)$/i;

/**
 * A scene's body: `# Beat title` sections, each with optional `when:` and
 * `branch:` lines first, then text and `## choices` like an event's.
 */
function parseSceneBody(lines: Line[], scene: Record<string, unknown>): void {
  let i = 0;
  while (i < lines.length && !BEAT_HEADING.test(lines[i]!.text.trim())) {
    if (lines[i]!.text.trim()) throw new LineError(lines[i]!.n, `A scene's text goes under a beat: start it with "# Beat title"`);
    i++;
  }
  const beats: Record<string, unknown>[] = [];
  while (i < lines.length) {
    const head = lines[i++]!;
    const beat: Record<string, unknown> = { title: head.text.trim().match(BEAT_HEADING)![1]!.trim() };
    const block: Line[] = [];
    while (i < lines.length && !BEAT_HEADING.test(lines[i]!.text.trim())) block.push(lines[i++]!);
    let j = 0;
    for (; j < block.length; j++) {
      const t = block[j]!.text.trim();
      if (!t) continue;
      const d = t.match(BEAT_DIRECTIVE);
      if (!d) break;
      const value = yamlValue(d[2]!, block[j]!.n, d[1]!);
      if (d[1]!.toLowerCase() === 'when') beat.conditions = normalizeConditions(value);
      else beat.branch = value;
    }
    parseBody(block.slice(j), beat);
    beat.choices ??= []; // so a beat with none gets the schema's plain-words message
    beats.push(beat);
  }
  scene.beats = beats;
}

/** Removes <!-- writer's notes -->, keeping line numbers intact. */
function stripComments(src: string): string {
  return src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ''));
}

/** Parses one Markdown file, which may hold several events (each starts with a `---` header). */
export function parseEventMarkdown(source: string): ParsedFile {
  const lines = stripComments(source.replace(/\r\n?/g, '\n')).split('\n');
  const events: ParsedEvent[] = [];
  const problems: ParseProblem[] = [];

  let i = 0;
  // Skip anything before the first header (e.g. a file title or notes).
  while (i < lines.length && lines[i]!.trim() !== '---') i++;

  while (i < lines.length) {
    const start = i + 1; // 1-based line of the opening ---
    i++;
    const header: string[] = [];
    while (i < lines.length && lines[i]!.trim() !== '---') header.push(lines[i++]!);
    if (i >= lines.length) {
      problems.push({ line: start, message: 'This header is never closed with "---"' });
      break;
    }
    i++; // closing ---
    const body: Line[] = [];
    while (i < lines.length && lines[i]!.trim() !== '---') {
      body.push({ n: i + 1, text: lines[i]! });
      i++;
    }
    try {
      const meta = yamlValue(header.join('\n'), start, 'the header');
      if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
        throw new LineError(start, 'The header should be "key: value" lines (id, title, when, …)');
      }
      const event: Record<string, unknown> = { ...(meta as Record<string, unknown>) };
      if ('when' in event) {
        if ('conditions' in event) throw new LineError(start, 'Use either "when" or "conditions", not both');
        event.conditions = event.when;
        delete event.when;
      }
      if (event.conditions !== undefined) event.conditions = normalizeConditions(event.conditions);
      if ('text' in event) throw new LineError(start, 'Write the event text below the header, not as "text:"');
      if ('scene' in event) parseSceneBody(body, event);
      else parseBody(body, event);
      events.push({ raw: event, line: start });
    } catch (e) {
      if (e instanceof LineError) problems.push({ line: e.line, message: e.message });
      else throw e;
    }
  }
  return { events, problems };
}
