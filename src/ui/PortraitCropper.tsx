import { useEffect, useRef, useState } from 'react';
import { PORTRAIT_HEIGHT, PORTRAIT_WIDTH } from '../engine/portrait';
import { clampView, INITIAL_VIEW, MAX_ZOOM, MIN_ZOOM, panBy, zoomAt, type CropView } from './cropMath';
import { drawCrop, renderPortrait } from './portraitImage';

/** The preview canvas is drawn at twice the saved size so it stays sharp on screen. */
const PREVIEW_SCALE = 2;
const FRAME = { width: PORTRAIT_WIDTH * PREVIEW_SCALE, height: PORTRAIT_HEIGHT * PREVIEW_SCALE };

/**
 * Frame the wanted-poster photo: drag to move, scroll / pinch / slider to
 * zoom, arrow keys and +/- also work. "Use photo" renders exactly what the
 * frame shows.
 */
export function PortraitCropper({
  image,
  onCancel,
  onConfirm,
}: {
  image: ImageBitmap;
  onCancel: () => void;
  onConfirm: (portrait: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CropView>(() => clampView(INITIAL_VIEW, image, FRAME));
  const [error, setError] = useState<string | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  /** Only a click that starts AND ends on the backdrop closes the editor, not a drag that ends there. */
  const backdropPress = useRef(false);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawCrop(ctx, image, view);
  }, [image, view]);

  /** Screen px → canvas px (the canvas is scaled down by CSS). */
  const toCanvas = () => {
    const rect = canvas.current!.getBoundingClientRect();
    return { rect, k: FRAME.width / rect.width };
  };

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { rect, k } = toCanvas();
      const factor = Math.exp(-e.deltaY * 0.0015);
      setView((v) => zoomAt(v, factor, (e.clientX - rect.left) * k, (e.clientY - rect.top) * k, image, FRAME));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [image]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const onPointerDown = (e: React.PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const map = pointers.current;
    const prev = map.get(e.pointerId);
    if (!prev) return;
    const { rect, k } = toCanvas();
    if (map.size === 1) {
      setView((v) => panBy(v, (e.clientX - prev.x) * k, (e.clientY - prev.y) * k, image, FRAME));
    } else if (map.size === 2) {
      // Pinch: zoom by the change in finger distance, around their midpoint.
      const other = [...map.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0) {
        const mx = ((e.clientX + other.x) / 2 - rect.left) * k;
        const my = ((e.clientY + other.y) / 2 - rect.top) * k;
        setView((v) => zoomAt(v, after / before, mx, my, image, FRAME));
      }
    }
    map.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = 12 * PREVIEW_SCALE;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key]!;
      setView((v) => panBy(v, dx, dy, image, FRAME));
    } else if (e.key === '+' || e.key === '=' || e.key === '-') {
      e.preventDefault();
      const factor = e.key === '-' ? 1 / 1.1 : 1.1;
      setView((v) => zoomAt(v, factor, FRAME.width / 2, FRAME.height / 2, image, FRAME));
    }
  };

  const setZoom = (zoom: number) =>
    setView((v) => zoomAt(v, zoom / v.zoom, FRAME.width / 2, FRAME.height / 2, image, FRAME));

  const confirm = () => {
    try {
      onConfirm(renderPortrait(image, view));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-sea-deep/75 p-4"
      onPointerDown={(e) => (backdropPress.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (backdropPress.current && e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Frame your wanted poster photo"
        className="panel w-full max-w-xl space-y-3 p-5"
      >
        <h2 className="font-display text-2xl font-bold">Frame Your Photo</h2>
        <p className="text-xs text-ink-soft">
          Drag to move. Scroll, pinch or use the slider to zoom. Arrow keys and + / − work too.
        </p>
        <canvas
          ref={canvas}
          width={FRAME.width}
          height={FRAME.height}
          tabIndex={0}
          aria-label="Photo framing area"
          className="crop-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        />
        <label className="flex items-center gap-3 text-xs">
          <span className="font-semibold">Zoom</span>
          <input
            type="range"
            className="flex-1 accent-blood"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={view.zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
          <span className="w-10 text-right font-mono">{view.zoom.toFixed(1)}×</span>
        </label>
        {error && (
          <p role="alert" className="text-xs font-semibold text-blood">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn mr-auto" onClick={() => setView(clampView(INITIAL_VIEW, image, FRAME))}>
            Reset
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn-primary px-4" onClick={confirm}>
            Use Photo
          </button>
        </div>
      </div>
    </div>
  );
}
