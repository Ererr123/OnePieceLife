/**
 * Pan/zoom framing for the wanted-poster photo, independent of canvas size so
 * the on-screen preview and the saved image always match.
 *
 * A view says which point of the image sits at the centre of the frame
 * (cx, cy as fractions of the image, 0–1) and how far it's zoomed. Zoom 1
 * means "cover": the image just fills the frame. That's also the lowest zoom,
 * so the photo always fills the frame with no background showing.
 */
export interface CropView {
  zoom: number;
  cx: number;
  cy: number;
}

export interface Size {
  width: number;
  height: number;
}

export const MAX_ZOOM = 5;

/** Scale at which the image just covers the frame. */
export function coverScale(image: Size, frame: Size): number {
  return Math.max(frame.width / image.width, frame.height / image.height);
}

/** Smallest zoom: the image just fills the frame, so no background ever shows. */
export const MIN_ZOOM = 1;

export const INITIAL_VIEW: CropView = { zoom: 1, cx: 0.5, cy: 0.5 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Keeps the zoom in range and the image covering the frame: it can't be dragged to leave a gap. */
export function clampView(view: CropView, image: Size, frame: Size): CropView {
  const zoom = clamp(view.zoom, MIN_ZOOM, MAX_ZOOM);
  const s = coverScale(image, frame) * zoom;
  const axis = (c: number, img: number, box: number) => {
    const drawn = img * s;
    // Left edge of the drawn image must stay within [min(0, box-drawn), max(0, box-drawn)].
    const lo = Math.min(0, box - drawn);
    const hi = Math.max(0, box - drawn);
    const left = clamp(box / 2 - c * drawn, lo, hi);
    return (box / 2 - left) / drawn;
  };
  return { zoom, cx: axis(view.cx, image.width, frame.width), cy: axis(view.cy, image.height, frame.height) };
}

/** Where to draw the image on a frame-sized canvas for this view. */
export function drawRect(view: CropView, image: Size, frame: Size) {
  const s = coverScale(image, frame) * view.zoom;
  const width = image.width * s;
  const height = image.height * s;
  return { x: frame.width / 2 - view.cx * width, y: frame.height / 2 - view.cy * height, width, height };
}

/** Moves the view by a drag of (dx, dy) frame pixels. */
export function panBy(view: CropView, dx: number, dy: number, image: Size, frame: Size): CropView {
  const s = coverScale(image, frame) * view.zoom;
  return clampView({ ...view, cx: view.cx - dx / (image.width * s), cy: view.cy - dy / (image.height * s) }, image, frame);
}

/**
 * Zooms by `factor`, keeping the image point under (px, py) (frame pixels,
 * e.g. the cursor) in the same place, the way map zooming works.
 */
export function zoomAt(view: CropView, factor: number, px: number, py: number, image: Size, frame: Size): CropView {
  const target = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const before = drawRect(view, image, frame);
  // Image fraction under the point before zooming.
  const fx = (px - before.x) / before.width;
  const fy = (py - before.y) / before.height;
  const s = coverScale(image, frame) * target;
  const w = image.width * s;
  const h = image.height * s;
  // Choose the centre so that fraction lands back under the point.
  const cx = (frame.width / 2 - (px - fx * w)) / w;
  const cy = (frame.height / 2 - (py - fy * h)) / h;
  return clampView({ zoom: target, cx, cy }, image, frame);
}
