import { useEffect } from 'react';
import { ACHIEVEMENTS } from '../engine/meta';
import { useGame } from '../store/gameStore';

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToasts);

  useEffect(() => {
    if (toasts.length === 0) return;
    const t = setTimeout(dismiss, 4000);
    return () => clearTimeout(t);
  }, [toasts, dismiss]);

  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-4 bottom-4 z-40 space-y-2">
      {toasts.map((id) => {
        const a = ACHIEVEMENTS.find((x) => x.id === id);
        return (
          <div key={id} className="panel border-2 border-straw px-4 py-3 shadow-xl" onClick={dismiss}>
            <div className="text-xs font-bold tracking-wide text-blood uppercase">News Coo · Achievement</div>
            <div className="font-display font-bold">{a?.name ?? id}</div>
          </div>
        );
      })}
    </div>
  );
}
