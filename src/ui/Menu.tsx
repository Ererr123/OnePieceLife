import { useEffect, useRef, useState } from 'react';
import { ACHIEVEMENTS } from '../engine/meta';
import { exportSave } from '../engine/save';
import { useGame } from '../store/gameStore';
import { useDialogFocus } from './a11y';

export function Menu({ onClose }: { onClose: () => void }) {
  const game = useGame((s) => s.game);
  const meta = useGame((s) => s.meta);
  const loadSave = useGame((s) => s.loadSave);
  const hardReset = useGame((s) => s.hardReset);
  const fileInput = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useDialogFocus(dialogRef);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const download = () => {
    const blob = new Blob([exportSave(game, meta)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `one-piece-life-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (file: File) => {
    try {
      loadSave(await file.text());
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-sea-deep/70 p-4" onClick={onClose}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Menu" className="panel max-h-[90vh] w-full max-w-md space-y-5 overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Menu</h2>
          <button className="btn" onClick={onClose}>✕</button>
        </div>

        <section className="space-y-2">
          <h3 className="font-semibold">Save</h3>
          <p className="text-xs text-ink-soft">
            Progress saves automatically in this browser. Export a backup before clearing browser data.
          </p>
          <div className="flex gap-2">
            <button className="btn flex-1" onClick={download}>Export save</button>
            <button className="btn flex-1" onClick={() => fileInput.current?.click()}>Import save</button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Reset so picking the same file again (e.g. after fixing it) fires onChange.
              e.target.value = '';
              if (file) upload(file);
            }}
          />
          {error && <p className="text-sm text-blood">{error}</p>}
        </section>

        <section className="space-y-2">
          <h3 className="font-semibold">
            Achievements ({meta.achievements.length}/{ACHIEVEMENTS.length})
          </h3>
          <ul className="space-y-1 text-sm">
            {ACHIEVEMENTS.map((a) => {
              const got = meta.achievements.includes(a.id);
              return (
                <li key={a.id} className={got ? '' : 'opacity-40'}>
                  <span className="font-medium">{got ? '★' : '☆'} {a.name}</span>
                  <span className="text-ink-soft">: {a.description}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-1 text-sm">
          <h3 className="font-semibold">Legacy</h3>
          <p>Lives lived: {meta.livesLived}</p>
          <p>Prestige earned: {meta.totalPrestigeEarned}</p>
          <p>Oldest age: {meta.oldestAge}</p>
        </section>

        {import.meta.env.DEV && (
          <a className="btn block w-full text-center" href="#workshop" onClick={onClose}>
            Open Event Workshop (dev only)
          </a>
        )}

        <button
          className="btn w-full text-blood"
          onClick={() => {
            if (confirm('Erase ALL progress, including prestige and achievements?')) {
              hardReset();
              onClose();
            }
          }}
        >
          Erase all progress
        </button>
      </div>
    </div>
  );
}
