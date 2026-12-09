import { useRef } from 'react';
import { getContent } from '../content/loader';
import { useDialogFocus } from './a11y';
import { checkChance, checkRoll, visibleChoices } from '../engine/life';
import type { Choice } from '../content/schema';
import type { GameState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { STAT_LABELS } from './labels';
import { PreviousOutcome } from './PreviousOutcome';

export function EventModal({ game }: { game: GameState }) {
  const choose = useGame((s) => s.choose);
  const event = getContent().eventsById.get(game.pendingEvent!.eventId);

  // The event was removed or renamed since this save was made. resolveChoice
  // clears a pending event it can't find, so let the player move on.
  if (!event) {
    return (
      <Shell>
        <p>The moment passes.</p>
        <button className="btn w-full" onClick={() => choose(0)}>
          Continue
        </button>
      </Shell>
    );
  }

  const choices = visibleChoices(game, event);
  return (
    <Shell story={event.tone === 'story'}>
      {game.pendingEvent!.previous && <PreviousOutcome outcome={game.pendingEvent!.previous} />}
      <h3 className="font-display text-2xl font-bold">{event.title}</h3>
      <p className="leading-relaxed whitespace-pre-line">{event.text}</p>
      <div className="space-y-2">
        {choices.map((c, i) => (
          <button key={i} className="btn w-full text-left" onClick={() => choose(i)}>
            {c.text}
            {c.check && <CheckTag game={game} check={c.check} />}
          </button>
        ))}
      </div>
    </Shell>
  );
}

function CheckTag({ game, check }: { game: GameState; check: NonNullable<Choice['check']> }) {
  const roll = checkRoll(game, check);
  const edge =
    roll.advantage && !roll.disadvantage ? ' · advantage' : roll.disadvantage && !roll.advantage ? ' · disadvantage' : '';
  return (
    <span className="ml-2 text-xs text-ink-soft">
      ({STAT_LABELS[check.stat]} DC {check.dc}
      {edge}, {Math.round(checkChance(game, check) * 100)}%)
    </span>
  );
}

function Shell({ story, children }: { story?: boolean; children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-sea-deep/70 p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`panel w-full max-w-lg space-y-4 p-6 ${story ? 'border-2 border-straw' : ''}`}
      >
        {children}
      </div>
    </div>
  );
}
