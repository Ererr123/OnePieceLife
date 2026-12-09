import type { ChoiceOutcome } from '../engine/types';

/** What the last choice did, shown above the beat that follows it in a scene. */
export function PreviousOutcome({ outcome }: { outcome: ChoiceOutcome }) {
  const tone =
    outcome.result === 'failure'
      ? 'border-blood/60 bg-blood/5'
      : outcome.result === 'success'
        ? 'border-moss/60 bg-moss/5'
        : 'border-ink/20 bg-parchment-dark/40';
  return (
    <div className={`rounded border-l-4 p-3 text-sm ${tone}`} aria-label="What happened">
      <p className="text-xs text-ink-soft">
        You chose “{outcome.choice}”
        {outcome.result && (
          <span className={`ml-1 font-semibold ${outcome.result === 'failure' ? 'text-blood' : 'text-moss'}`}>
            · {outcome.result === 'failure' ? 'Failed' : 'Success'}
          </span>
        )}
      </p>
      {outcome.text && <p className="mt-1 leading-relaxed whitespace-pre-line">{outcome.text}</p>}
      {outcome.effects && <p className="mt-1 text-xs font-semibold text-ink-soft">{outcome.effects}</p>}
    </div>
  );
}
