import { isValidPortrait, MAX_PORTRAIT_CHARS, PORTRAIT_HEIGHT, PORTRAIT_WIDTH } from '../engine/portrait';
import { drawRect, type CropView } from './cropMath';

/** Largest file accepted (phone photos are often 5–10 MB). */
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/** Paper colour behind transparent parts of an image. */
export const PHOTO_BACKGROUND = '#d6c4a0';

/** Checks and decodes an uploaded file, ready for the crop editor. */
export async function loadImage(file: File): Promise<ImageBitmap> {
  if (!file.type.startsWith('image/')) throw new Error('That file isn’t an image.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That image is over 20 MB.');
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error('That image couldn’t be read. Try a JPEG or PNG.');
  }
}

/** Draws the framed image onto a canvas of any size (preview or final). */
export function drawCrop(ctx: CanvasRenderingContext2D, image: ImageBitmap, view: CropView): void {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = PHOTO_BACKGROUND;
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  const r = drawRect(view, image, { width, height });
  ctx.drawImage(image, r.x, r.y, r.width, r.height);
}

/**
 * Renders the framed photo at PORTRAIT_WIDTH × PORTRAIT_HEIGHT as a JPEG data
 * URL, lowering the quality until it fits MAX_PORTRAIT_CHARS. Re-encoding
 * also strips metadata such as GPS location.
 */
export function renderPortrait(image: ImageBitmap, view: CropView): string {
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT_WIDTH;
  canvas.height = PORTRAIT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser can’t process images.');
  drawCrop(ctx, image, view);
  for (const quality of [0.85, 0.75, 0.6, 0.45, 0.3]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= MAX_PORTRAIT_CHARS && isValidPortrait(url)) return url;
  }
  throw new Error('That image is too detailed to fit. Try a simpler one.');
}
