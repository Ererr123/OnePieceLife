import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildContent, getContent } from '../content/loader';
import { fixtureContent, playLife } from './fixtures';

describe('content loading', () => {
  it('loads and validates the real content folder', () => {
    expect(() => getContent()).not.toThrow();
  });

  it('every real event can be survived by a bot without soft-locking', () => {
    const content = getContent();
    // Forty years reaches well past canon; whole lives of months are slow to run 50 times.
    for (let seed = 1; seed <= 50; seed++) {
      expect(() => playLife(content, seed, 40)).not.toThrow();
    }
  }, 30_000);

  it('reports the file and path for invalid ids', () => {
    expect(() => buildContent({ 'bad.yaml': '- id: Bad-Id\n  title: x\n  text: y\n' })).toThrow(
      /bad\.yaml[\s\S]*snake_case/,
    );
  });

  it('rejects duplicate ids across files', () => {
    const ev = '- id: dup\n  title: x\n  text: y\n';
    expect(() => buildContent({ 'a.yaml': ev, 'b.yaml': ev })).toThrow(/Duplicate event id "dup"/);
  });

  it('rejects unknown fields (typos)', () => {
    expect(() => fixtureContent([{ id: 'a', title: 't', text: 'x', wieght: 5 }])).toThrow();
  });

  it('rejects unknown stats', () => {
    expect(() =>
      fixtureContent([{ id: 'a', title: 't', text: 'x', effects: { stats: { luck: 1 } } }]),
    ).toThrow();
  });

  it('requires exactly one of result/check on a choice', () => {
    const outcome = { text: 'o' };
    const check = { stat: 'strength', dc: 5, success: outcome, failure: outcome };
    expect(() =>
      fixtureContent([{ id: 'a', title: 't', text: 'x', choices: [{ text: 'c' }] }]),
    ).toThrow(/exactly one/);
    expect(() =>
      fixtureContent([{ id: 'a', title: 't', text: 'x', choices: [{ text: 'c', result: outcome, check }] }]),
    ).toThrow(/exactly one/);
  });

  it('applies schema defaults', () => {
    const ev = fixtureContent([{ id: 'a', title: 't', text: 'x' }]).events[0]!;
    expect(ev).toMatchObject({ weight: 10, once: false, cooldown: 0, priority: false });
  });

  it('treats an empty file as no events', () => {
    expect(buildContent({ 'empty.yaml': '' }).events).toEqual([]);
  });
});

describe('source text encoding', () => {
  // Guards against UTF-8 text being re-saved through a Windows-1252 round trip
  // (e.g. the baht sign becoming three junk characters), which once happened
  // to birthplaces.ts. Patterns are built from code points so this file
  // doesn't match itself.
  const mojibake = new RegExp(
    ['\\u00c3.', '\\u00e2\\u20ac', '\\u00e0\\u00b8'].join('|'),
  );
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(ts|tsx|yaml|css)$/.test(f))
    .map((f) => join('src', f));

  it.each(files)('%s has no mojibake or BOM', (file) => {
    const text = readFileSync(file, 'utf8');
    expect(text.startsWith('﻿'), 'starts with a BOM').toBe(false);
    expect(text).not.toMatch(mojibake);
  });

  it('the guard actually detects corrupted text', () => {
    const corrupted = Buffer.from('฿ and ’', 'utf8').toString('latin1');
    expect(corrupted).toMatch(mojibake);
  });
});
