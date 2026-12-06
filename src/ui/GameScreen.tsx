import { useEffect, useRef, useState } from 'react';
import { ACTIONS } from '../engine/life';
import { FACTIONS, STAT_KEYS, type GameState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { EventModal } from './EventModal';
import { BIRTHPLACES_BY_ID } from '../content/birthplaces';
import { getRace } from '../content/races';
import { fruitName, fruitValue } from '../content/devilFruits';
import { formatBerries, GENDER_LABELS, RACE_LABELS, REGION_LABELS, STAT_LABELS } from './labels';
import { WantedPoster } from './WantedPoster';
import { PortraitPicker } from './PortraitPicker';
import {
  formatModifier,
  levelForXp,
  naturalLimit,
  nextThreshold,
  STAT_MAX,
  XP_TABLE,
  xpForNextLevel,
} from '../engine/stats';

const TONE_CLASS = {
  normal: 'border-ink/20',
  good: 'border-moss',
  bad: 'border-blood',
  story: 'border-straw bg-straw/10',
} as const;

export function GameScreen({ game }: { game: GameState }) {
  const ageUp = useGame((s) => s.ageUp);
  const act = useGame((s) => s.act);
  const improve = useGame((s) => s.improve);
  const setPortrait = useGame((s) => s.setPortrait);
  const ch = game.character;
  const variantName = getRace(ch.race).variants?.find((v) => v.id === ch.raceVariant)?.name;
  const logEnd = useRef<HTMLDivElement>(null);

  // Keyed on the log array, not its length: once the log hits its cap the
  // length stops changing but new entries keep arriving.
  useEffect(() => {
    logEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [game.log]);

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <aside className="panel space-y-4 p-4">
        <div>
          <WantedPoster character={ch} />
          {ch.alive && (
            <div className="mt-3">
              <PortraitPicker value={ch.portrait} onChange={setPortrait} />
            </div>
          )}
          <div className="mt-3 text-sm text-ink-soft">
            Age {ch.age} · Year {game.year}
          </div>
          <div className="text-sm text-ink-soft">
            {`${GENDER_LABELS[ch.gender]} ${RACE_LABELS[ch.race]}${variantName ? ` (${variantName})` : ''}`}
            {` · ${BIRTHPLACES_BY_ID.get(ch.birthplace)?.name} (${REGION_LABELS[ch.region]})`}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm">
            <span>Health</span>
            <span>{ch.health}/100</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded bg-ink/10">
            <div
              className={`h-full ${ch.health > 50 ? 'bg-moss' : ch.health > 20 ? 'bg-straw' : 'bg-blood'}`}
              style={{ width: `${ch.health}%` }}
            />
          </div>
        </div>

        <LevelBar xp={ch.xp} />

        {ch.asiPoints > 0 && (
          <p className="rounded-md bg-straw/20 px-2 py-1 text-xs font-semibold">
            Ability Score Improvement: {ch.asiPoints} point{ch.asiPoints > 1 ? 's' : ''} to spend. Press + on a score.
          </p>
        )}

        <ul className="space-y-1.5 text-sm">
          {STAT_KEYS.map((k) => {
            const limit = naturalLimit(ch, k);
            const maxed = ch.stats[k] >= STAT_MAX;
            const beyond = ch.stats[k] >= limit;
            const need = nextThreshold(ch, k);
            return (
              <li key={k}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-soft">{STAT_LABELS[k]}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-bold" title={`Natural limit ${limit}; training past it is twice as slow`}>
                      {ch.stats[k]} <span className="text-xs text-ink-soft">({formatModifier(ch.stats[k])})</span>
                    </span>
                    {ch.asiPoints > 0 && (
                      <button
                        className="btn px-1.5 py-0 text-xs"
                        disabled={maxed || !ch.alive || !!game.pendingEvent}
                        aria-label={`Improve ${STAT_LABELS[k]}`}
                        onClick={() => improve(k)}
                      >
                        +
                      </button>
                    )}
                  </span>
                </div>
                <div
                  className="mt-0.5 h-1 overflow-hidden rounded bg-ink/10"
                  title={maxed ? 'Maxed out' : `Training ${ch.training[k]}/${need}${beyond ? ' (past your natural limit)' : ''}`}
                >
                  <div
                    className={`h-full ${beyond ? 'bg-straw' : 'bg-sea'}`}
                    style={{ width: maxed ? '100%' : `${(ch.training[k] / need) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <dl className="space-y-1 border-t border-ink/15 pt-3 text-sm">
          <Row label="Berries" value={formatBerries(ch.berries)} />
          <Row label="Bounty" value={ch.bounty ? formatBerries(ch.bounty) : 'None'} />
          <Row label="Devil Fruit" value={fruitName(ch.devilFruit)} />
          {ch.heldFruits.length > 0 && <HeldFruits game={game} />}
          {FACTIONS.map((f) => (
            <Row key={f} label={`Rep: ${f}`} value={String(ch.reputation[f])} />
          ))}
        </dl>
      </aside>

      <main className="flex min-h-[60vh] flex-col gap-4">
        <section className="panel flex-1 overflow-y-auto p-4" style={{ maxHeight: '55vh' }}>
          <ol className="space-y-2">
            {game.log.map((entry, i) => (
              <li key={i} className={`border-l-4 py-1 pl-3 text-sm ${TONE_CLASS[entry.tone ?? 'normal']}`}>
                <span className="mr-2 font-mono text-xs text-ink-soft">age {entry.age}</span>
                {entry.text}
              </li>
            ))}
          </ol>
          <div ref={logEnd} />
        </section>

        <section className="panel space-y-3 p-4">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display font-bold">This Year</h3>
            <span className="text-sm text-ink-soft">{game.actionsLeft} actions left</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ACTIONS.filter((a) => ch.age >= a.minAge).map((a) => (
              <button
                key={a.id}
                className="btn"
                disabled={game.actionsLeft <= 0 || !!game.pendingEvent}
                onClick={() => act(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
          <button className="btn-primary w-full" onClick={ageUp} disabled={!!game.pendingEvent}>
            Age Up →
          </button>
        </section>
      </main>

      {game.pendingEvent && <EventModal game={game} />}
    </div>
  );
}

/** Uneaten fruits: sell, or eat (fatal if you already have a fruit, so it asks twice). */
function HeldFruits({ game }: { game: GameState }) {
  const sell = useGame((s) => s.sellFruit);
  const eat = useGame((s) => s.eatFruit);
  const [confirming, setConfirming] = useState<number | null>(null);
  const ch = game.character;
  const locked = !ch.alive || !!game.pendingEvent;
  const fatal = ch.devilFruit !== null;
  return (
    <div className="rounded-md bg-parchment-dark/60 p-2">
      <div className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Carried fruits</div>
      <ul className="mt-1 space-y-2">
        {ch.heldFruits.map((id, i) => (
          <li key={`${id}-${i}`}>
            <div className="text-sm font-medium">{fruitName(id)}</div>
            <div className="mt-1 flex gap-2">
              <button className="btn px-2 py-0.5 text-xs" disabled={locked}
                onClick={() => {
                  setConfirming(null);
                  sell(i);
                }}
              >
                Sell ({formatBerries(fruitValue(id))})
              </button>
              {confirming === i ? (
                <button
                  className="btn px-2 py-0.5 text-xs text-blood"
                  disabled={locked}
                  onClick={() => {
                    setConfirming(null);
                    eat(i);
                  }}
                >
                  Eat it anyway. It will kill you.
                </button>
              ) : (
                <button
                  className="btn px-2 py-0.5 text-xs"
                  disabled={locked}
                  onClick={() => (fatal ? setConfirming(i) : eat(i))}
                >
                  Eat
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {fatal && <p className="mt-1 text-xs text-ink-soft">You already have a fruit. A second one would tear your body apart.</p>}
    </div>
  );
}

function LevelBar({ xp }: { xp: number }) {
  const level = levelForXp(xp);
  const next = xpForNextLevel(xp);
  const floor = XP_TABLE[level - 1]!;
  const pct = next === null ? 100 : ((xp - floor) / (next - floor)) * 100;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold">Level {level}</span>
        <span className="text-ink-soft">{next === null ? `${xp} XP` : `${xp}/${next} XP`}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-ink/10">
        <div className="h-full bg-straw" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="capitalize text-ink-soft">{label}</dt>
      <dd className="truncate text-right font-medium">{value}</dd>
    </div>
  );
}
