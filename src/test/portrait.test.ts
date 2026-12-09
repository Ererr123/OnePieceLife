import { describe, expect, it } from 'vitest';
import { newLife, SAVE_VERSION } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { isValidPortrait, MAX_PORTRAIT_CHARS, setPortrait } from '../engine/portrait';
import { exportSave, importSave, migrateGame } from '../engine/save';
import type { GameState } from '../engine/types';
import { freshLife, freshV9, lifeInput } from './fixtures';

const jpeg = (chars = 1000) => `data:image/jpeg;base64,${'A'.repeat(chars)}`;

describe('wanted poster photo', () => {
  it('accepts small JPEG/WebP data URLs only', () => {
    expect(isValidPortrait(jpeg())).toBe(true);
    expect(isValidPortrait('data:image/webp;base64,AAAA')).toBe(true);
    expect(isValidPortrait(jpeg(MAX_PORTRAIT_CHARS))).toBe(false); // over the limit
    expect(isValidPortrait('data:image/svg+xml;base64,AAAA')).toBe(false);
    expect(isValidPortrait('data:text/html;base64,AAAA')).toBe(false);
    expect(isValidPortrait('https://example.com/me.jpg')).toBe(false);
    expect(isValidPortrait('data:image/jpeg;base64,AA"><script>')).toBe(false);
    expect(isValidPortrait(null)).toBe(false);
  });

  it('new lives start without one unless picked at creation', () => {
    expect(freshLife().character.portrait).toBeNull();
    expect(newLife(lifeInput({ portrait: jpeg() }), INITIAL_META).character.portrait).toBe(jpeg());
    expect(() => newLife(lifeInput({ portrait: jpeg(MAX_PORTRAIT_CHARS) }), INITIAL_META)).toThrow(/too large/);
  });

  it('can be set, replaced and removed; invalid images are ignored', () => {
    const s = freshLife();
    const withPhoto = setPortrait(s, jpeg());
    expect(withPhoto.character.portrait).toBe(jpeg());
    expect(setPortrait(withPhoto, 'not an image')).toBe(withPhoto);
    expect(setPortrait(withPhoto, null).character.portrait).toBeNull();
  });

  it('travels with exported saves, and an oversized one makes the import fail', () => {
    const s = setPortrait(freshLife(), jpeg());
    const back = importSave(exportSave(s, INITIAL_META)).game!;
    expect(back.character.portrait).toBe(jpeg());

    const huge = { ...s, character: { ...s.character, portrait: jpeg(MAX_PORTRAIT_CHARS) } };
    expect(() => importSave(exportSave(huge, INITIAL_META))).toThrow(/damaged/);
  });

  it('v8 saves gain an empty photo', () => {
    const { portrait: _, ...character } = freshV9().character;
    const v8 = { ...freshV9(), version: 8, character } as unknown as GameState;
    const migrated = migrateGame(v8)!;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.character.portrait).toBeNull();
  });
});
