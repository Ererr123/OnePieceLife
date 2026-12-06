import { describe, expect, it } from 'vitest';
import { clampView, drawRect, INITIAL_VIEW, MAX_ZOOM, MIN_ZOOM, panBy, zoomAt } from '../ui/cropMath';

const frame = { width: 360, height: 277 };
const tall = { width: 1000, height: 2000 }; // portrait photo
const wide = { width: 4000, height: 1000 }; // panorama

const covers = (r: ReturnType<typeof drawRect>) =>
  r.x <= 1e-9 && r.y <= 1e-9 && r.x + r.width >= frame.width - 1e-9 && r.y + r.height >= frame.height - 1e-9;

describe('photo framing', () => {
  it('starts centred and just covering the frame', () => {
    const v = clampView(INITIAL_VIEW, tall, frame);
    const r = drawRect(v, tall, frame);
    expect(r.width).toBeCloseTo(frame.width);
    expect(covers(r)).toBe(true);
    expect(r.y + r.height / 2).toBeCloseTo(frame.height / 2);
  });

  it('can’t be dragged so the image leaves a gap', () => {
    const v = panBy(clampView(INITIAL_VIEW, tall, frame), 0, 99999, tall, frame);
    const r = drawRect(v, tall, frame);
    expect(covers(r)).toBe(true);
    expect(r.y).toBeCloseTo(0); // pushed down as far as it goes: top edge at the frame's top
  });

  it('can’t zoom out past filling the frame, so no background shows', () => {
    for (const image of [tall, wide]) {
      const v = zoomAt(INITIAL_VIEW, 0.0001, 180, 138, image, frame);
      expect(v.zoom).toBe(MIN_ZOOM);
      expect(covers(drawRect(v, image, frame))).toBe(true);
      expect(covers(drawRect(panBy(v, 99999, -99999, image, frame), image, frame))).toBe(true);
    }
  });

  it('caps zoom-in', () => {
    expect(zoomAt(INITIAL_VIEW, 1e6, 180, 138, tall, frame).zoom).toBe(MAX_ZOOM);
  });

  it('zooming keeps the point under the cursor in place', () => {
    const v = clampView(INITIAL_VIEW, tall, frame);
    const before = drawRect(v, tall, frame);
    const px = 100;
    const py = 80;
    const fx = (px - before.x) / before.width;
    const fy = (py - before.y) / before.height;
    const after = drawRect(zoomAt(v, 2, px, py, tall, frame), tall, frame);
    expect(after.x + fx * after.width).toBeCloseTo(px);
    expect(after.y + fy * after.height).toBeCloseTo(py);
  });

  it('gives the same framing at any canvas size (preview vs saved image)', () => {
    const big = { width: 720, height: 554 };
    const v = panBy(zoomAt(INITIAL_VIEW, 2.5, 50, 60, tall, frame), 30, -20, tall, frame);
    const small = drawRect(v, tall, frame);
    const large = drawRect(v, tall, big);
    expect(large.x / 2).toBeCloseTo(small.x, 0);
    expect(large.width / 2).toBeCloseTo(small.width, 0);
  });
});
