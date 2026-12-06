import { produce } from 'immer';
import type { GameState } from './types';

/**
 * Wanted-poster photos are stored inside the save as small JPEG data URLs.
 * The UI shrinks uploads to PORTRAIT_WIDTH × PORTRAIT_HEIGHT (the poster's
 * photo box) before they get here; this is the hard limit on what a save,
 * including an imported one, may carry.
 */
export const PORTRAIT_WIDTH = 360;
export const PORTRAIT_HEIGHT = 277;
/** ~110 KB of image data. A 360×277 JPEG is usually 15–40 KB. */
export const MAX_PORTRAIT_CHARS = 150_000;

const DATA_URL = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** A JPEG or WebP data URL under the size limit. Anything else is rejected. */
export function isValidPortrait(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PORTRAIT_CHARS && DATA_URL.test(value);
}

/** Sets or (with null) removes the wanted-poster photo. Invalid images are ignored. */
export function setPortrait(prev: GameState, portrait: string | null): GameState {
  if (portrait !== null && !isValidPortrait(portrait)) return prev;
  if (prev.character.portrait === portrait) return prev;
  return produce(prev, (state) => {
    state.character.portrait = portrait;
  });
}
