import type { EventSource } from '../content/loader';
import type { Choice, GameEvent, Outcome } from '../content/schema';
import { checkConditions } from '../engine/conditions';
import { describeEffects } from '../engine/effects';
import { checkChance, checkRoll } from '../engine/life';
import type { GameState } from '../engine/types';
import { STAT_LABELS } from '../ui/labels';
import { blockers, explainConditions } from './analysis';
import { Badge, Pass, SourceLink } from './util';

/** Everything about one event, checked against the test character. */
export function EventDetail({
  event,
  source,
  state,
  onPlay,
}: {
  event: GameEvent;
  source?: EventSource;
  state: GameState | null;
  onPlay: () => void;
}) {
  const conditions = state ? explainConditions(state, event.conditions) : [];
  const blocked = state ? blockers(state, event) : [];
  const fires = !!state && conditions.every((c) => c.ok) && blocked.length === 0;

  return (
    <article className="space-y-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="font-display text-3xl font-bold">{event.title}</h2>
          <button type="button" className="btn-primary px-4" onClick={onPlay} disabled={!state}>
            ▶ Play
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <code className="text-xs">{event.id}</code>
          {source && <SourceLink source={source} />}
          {event.tone && <Badge tone={event.tone === 'story' ? 'story' : event.tone === 'bad' ? 'bad' : event.tone === 'good' ? 'good' : 'plain'}>{event.tone}</Badge>}
          {event.priority && <Badge tone="story">priority</Badge>}
          {event.once && <Badge>once</Badge>}
          {event.cooldown > 0 && <Badge>cooldown {event.cooldown}</Badge>}
          {!event.priority && <Badge>weight {event.weight}</Badge>}
        </div>
      </header>

      <section className={`rounded border p-3 text-sm ${fires ? 'border-moss/60 bg-moss/10' : 'border-blood/40 bg-blood/5'}`}>
        <p className="font-semibold">
          {!state ? 'Fix the test character to check this event.' : fires ? '✓ Can fire for the test character this year' : '✗ Won’t fire for the test character'}
        </p>
        {conditions.length > 0 ? (
          <ul className="mt-1 space-y-0.5">
            {conditions.map((c, i) => (
              <li key={i}>
                <Pass ok={c.ok} /> {c.label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-ink-soft">No conditions: it can fire any year.</p>
        )}
        {blocked.map((b) => (
          <p key={b} className="mt-1 text-blood">
            ✗ {b}
          </p>
        ))}
        <p className="mt-1 text-xs text-ink-soft">
          {event.priority
            ? 'Priority (story) event: when eligible, it fires before random events that year.'
            : 'Random event: when eligible, it competes with others by weight (and only some years have an event at all).'}
        </p>
      </section>

      <section>
        <p className="leading-relaxed whitespace-pre-line">{event.text}</p>
        {event.effects && <Effects text={describeEffects(event.effects)} />}
      </section>

      {event.choices?.map((c, i) => <ChoiceView key={i} choice={c} state={state} />)}
    </article>
  );
}

export function Effects({ text }: { text: string }) {
  return text ? <p className="mt-1 font-mono text-xs text-sea">→ {text}</p> : null;
}

function OutcomeView({ label, outcome, tone, goesTo }: { label?: string; outcome: Outcome; tone?: 'good' | 'bad'; goesTo?: (o: Outcome) => string | null }) {
  return (
    <div className={`border-l-2 pl-3 ${tone === 'good' ? 'border-moss' : tone === 'bad' ? 'border-blood' : 'border-ink/20'}`}>
      {label && <p className={`text-xs font-bold uppercase ${tone === 'good' ? 'text-moss' : 'text-blood'}`}>{label}</p>}
      <p className="text-sm whitespace-pre-line">{outcome.text || <em className="text-ink-soft">(no text)</em>}</p>
      {outcome.effects && <Effects text={describeEffects(outcome.effects)} />}
      {goesTo && <p className="mt-0.5 text-xs text-ink-soft">⤷ {goesTo(outcome) ?? 'the scene ends'}</p>}
    </div>
  );
}

export function ChoiceView({ choice, state, goesTo }: { choice: Choice; state: GameState | null; goesTo?: (o: Outcome) => string | null }) {
  const requires = state ? explainConditions(state, choice.requires) : [];
  const shown = !state || checkConditions(state, choice.requires);
  const check = choice.check;
  return (
    <section className={`rounded border border-ink/20 bg-white/30 p-3 ${shown ? '' : 'opacity-60'}`}>
      <h3 className="font-semibold">
        ▸ {choice.text}
        {!shown && <span className="ml-2 text-xs font-normal text-blood">(hidden for the test character)</span>}
      </h3>
      {requires.length > 0 && (
        <ul className="mt-1 text-xs">
          <li className="text-ink-soft">Shown only if:</li>
          {requires.map((r, i) => (
            <li key={i}>
              <Pass ok={r.ok} /> {r.label}
            </li>
          ))}
        </ul>
      )}
      {check ? (
        <>
          <p className="mt-1 text-xs">
            <strong>{STAT_LABELS[check.stat]} DC {check.dc}</strong>
            {state && <CheckOdds state={state} check={check} />}
            {check.advantage && ' · has advantage conditions'}
            {check.disadvantage && ' · has disadvantage conditions'}
          </p>
          <div className="mt-2 space-y-2">
            <OutcomeView label="Success" tone="good" outcome={check.success} goesTo={goesTo} />
            <OutcomeView label="Failure" tone="bad" outcome={check.failure} goesTo={goesTo} />
          </div>
        </>
      ) : (
        <div className="mt-2">
          <OutcomeView outcome={choice.result!} goesTo={goesTo} />
        </div>
      )}
    </section>
  );
}

function CheckOdds({ state, check }: { state: GameState; check: NonNullable<Choice['check']> }) {
  const roll = checkRoll(state, check);
  const edge = roll.advantage && !roll.disadvantage ? ', advantage' : roll.disadvantage && !roll.advantage ? ', disadvantage' : '';
  return (
    <span className="text-ink-soft">
      {' '}
      — {Math.round(checkChance(state, check) * 100)}% for the test character{edge}
    </span>
  );
}
