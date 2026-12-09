import { useEffect, useState } from 'react';
import { fruitName } from '../content/devilFruits';
import type { Content } from '../content/loader';
import { checkChance, resolveChoice, visibleChoices } from '../engine/life';
import { levelForXp } from '../engine/stats';
import { STAT_KEYS, type GameState } from '../engine/types';
import { STAT_LABELS } from '../ui/labels';
import { PreviousOutcome } from '../ui/PreviousOutcome';

/**
 * Plays an event or a scene on the test character the way the game would show
 * it, beat by beat, with extra buttons to force a check's success or failure.
 * Afterwards it lists what changed.
 */
export function PlayPanel({
  title,
  begin,
  content,
  start,
  onClose,
}: {
  /** What's being played, for the heading once it's over. */
  title: string;
  /** Starts it on a character (forceEvent or forceScene). */
  begin: (s: GameState) => GameState;
  content: Content;
  start: GameState;
  onClose: () => void;
}) {
  const [state, setState] = useState<GameState>(() => begin(start));
  const event = state.pendingEvent ? content.eventsById.get(state.pendingEvent.eventId) : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const choices = event ? visibleChoices(state, event) : [];
  const hidden = (event?.choices ?? []).length - choices.length;
  const newLog = state.log.slice(start.log.length);
  const changes = diff(start, state);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-sea-deep/75 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Playing ${title}`}
        className={`panel max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6 ${event?.tone === 'story' ? 'border-2 border-straw' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {state.pendingEvent?.previous && <PreviousOutcome outcome={state.pendingEvent.previous} />}
        <h3 className="font-display text-2xl font-bold">{event?.title ?? title}</h3>

        {event ? (
          <>
            <p className="leading-relaxed whitespace-pre-line">{event.text}</p>
            <div className="space-y-2">
              {choices.map((c, i) =>
                c.check ? (
                  <div key={i} className="rounded border border-ink/20 p-2">
                    <p className="text-sm font-semibold">
                      {c.text}{' '}
                      <span className="text-xs font-normal text-ink-soft">
                        ({STAT_LABELS[c.check.stat]} DC {c.check.dc}, {Math.round(checkChance(state, c.check) * 100)}%)
                      </span>
                    </p>
                    <div className="mt-1.5 flex gap-1.5">
                      <button className="btn flex-1 text-sm" onClick={() => setState(resolveChoice(state, content, i))}>
                        🎲 Roll
                      </button>
                      <button className="btn flex-1 text-sm text-moss" onClick={() => setState(resolveChoice(state, content, i, 'success'))}>
                        ✓ Success
                      </button>
                      <button className="btn flex-1 text-sm text-blood" onClick={() => setState(resolveChoice(state, content, i, 'failure'))}>
                        ✗ Failure
                      </button>
                    </div>
                  </div>
                ) : (
                  <button key={i} className="btn w-full text-left" onClick={() => setState(resolveChoice(state, content, i))}>
                    {c.text}
                  </button>
                ),
              )}
              {choices.length === 0 && (
                <p className="text-sm text-blood">Every choice is hidden for this character, so the game would never show this event.</p>
              )}
              {hidden > 0 && choices.length > 0 && (
                <p className="text-xs text-ink-soft">{hidden} choice(s) hidden by their "requires".</p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              {newLog.map((l, i) => (
                <p key={i} className={`text-sm whitespace-pre-line ${l.tone === 'bad' ? 'text-blood' : l.tone === 'good' ? 'text-moss' : ''}`}>
                  {l.text}
                </p>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-ink-soft">What changed</p>
              {changes.length ? (
                <ul className="mt-1 font-mono text-xs">
                  {changes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-soft">Nothing.</p>
              )}
            </div>
            <div className="flex gap-2">
              <button className="btn flex-1" onClick={() => setState(begin(start))}>
                ↺ Play again
              </button>
              <button className="btn-primary flex-1" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Human-readable list of what an event changed on the character. */
export function diff(before: GameState, after: GameState): string[] {
  const a = before.character;
  const b = after.character;
  const out: string[] = [];
  const num = (label: string, x: number, y: number) => {
    if (x !== y) out.push(`${label}: ${x.toLocaleString('en-US')} → ${y.toLocaleString('en-US')}`);
  };
  for (const k of STAT_KEYS) num(STAT_LABELS[k], a.stats[k], b.stats[k]);
  num('Health', a.health, b.health);
  num('XP', a.xp, b.xp);
  if (levelForXp(a.xp) !== levelForXp(b.xp)) out.push(`Level: ${levelForXp(a.xp)} → ${levelForXp(b.xp)}`);
  num('Berries', a.berries, b.berries);
  num('Bounty', a.bounty, b.bounty);
  for (const f of Object.keys(b.reputation) as (keyof typeof b.reputation)[]) num(`Rep (${f})`, a.reputation[f], b.reputation[f]);
  if (a.devilFruit !== b.devilFruit) out.push(`Devil Fruit: ${a.devilFruit ? fruitName(a.devilFruit) : 'none'} → ${b.devilFruit ? fruitName(b.devilFruit) : 'none'}`);
  if (a.heldFruits.join() !== b.heldFruits.join()) out.push(`Carried fruits: [${a.heldFruits.join(', ')}] → [${b.heldFruits.join(', ')}]`);
  const flags = (label: string, x: Record<string, unknown>, y: Record<string, unknown>) => {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (x[k] !== y[k]) out.push(`${label} ${k}: ${x[k] === undefined ? '(unset)' : String(x[k])} → ${y[k] === undefined ? '(unset)' : String(y[k])}`);
    }
  };
  flags('flag', a.flags, b.flags);
  flags('world', before.worldFlags, after.worldFlags);
  if (a.alive && !b.alive) out.push(`DIED: ${b.causeOfDeath}`);
  return out;
}
