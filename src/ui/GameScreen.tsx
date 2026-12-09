import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  blockedReason,
  EXHAUSTED_FATIGUE,
  getActivity,
  SUBJECT_NAMES,
  TIRED_FATIGUE,
  TRAIN_LABELS,
} from '../engine/activities';
import { ActivityPicker } from './ActivityPicker';
import { combatRating, momentumBonus, powerTier, TEACHER_LABELS } from '../engine/growth';
import { formatBirthday, formatStamp, formatTurn } from '../engine/clock';
const CharacterSheet = lazy(() => import('./CharacterSheet').then((m) => ({ default: m.CharacterSheet })));
import { FACTIONS, STAT_KEYS, SUBJECTS, type GameState, type StatKey, type Teacher } from '../engine/types';
import { useGame } from '../store/gameStore';
import { EventModal } from './EventModal';
import { BIRTHPLACES_BY_ID } from '../content/birthplaces';
import { getRace } from '../content/races';
import { fruitName, fruitValue } from '../content/devilFruits';
import { formatBerries, GENDER_LABELS, RACE_LABELS, REGION_LABELS, STAT_LABELS } from './labels';
import { WantedPoster } from './WantedPoster';
import {
  formatModifier,
  levelForXp,
  naturalLimit,
  nextThreshold,
  STAT_MAX,
  trainingWall,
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
  const improve = useGame((s) => s.improve);
  const ch = game.character;
  const variantName = getRace(ch.race).variants?.find((v) => v.id === ch.raceVariant)?.name;
  const logEnd = useRef<HTMLDivElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Keyed on the log array, not its length: once the log hits its cap the
  // length stops changing but new entries keep arriving.
  useEffect(() => {
    logEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [game.log]);

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <aside className="panel space-y-4 p-4">
        <div>
          <button
            type="button"
            className="block w-full cursor-pointer rounded transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-straw"
            onClick={() => setSheetOpen(true)}
            title="Open your character sheet"
            aria-label="Open your character sheet"
          >
            <WantedPoster character={ch} />
          </button>
          <button className="btn mt-2 w-full text-xs" onClick={() => setSheetOpen(true)}>
            Character sheet
          </button>
          <div className="mt-3 text-sm text-ink-soft">
            Age {ch.age} · {formatTurn(game.date, game.half)}
          </div>
          <div className="text-sm text-ink-soft">Born {formatBirthday(ch.birthDay, ch.birthMonth, ch.birthYear)}
          </div>
          <div className="text-sm text-ink-soft">
            {`${GENDER_LABELS[ch.gender]} ${RACE_LABELS[ch.race]}${variantName ? ` (${variantName})` : ''}`}
            {` · ${BIRTHPLACES_BY_ID.get(ch.birthplace)?.name} (${REGION_LABELS[ch.region]})`}
          </div>
        </div>

        <Meter label="Health" value={ch.health} color={ch.health > 50 ? 'bg-moss' : ch.health > 20 ? 'bg-straw' : 'bg-blood'} />
        <Meter
          label="Fatigue"
          value={ch.fatigue}
          color={ch.fatigue > 70 ? 'bg-blood' : 'bg-sea'}
          title="Fights and hard work tire you; living a little and resting recover. Past 70 training gives half progress, from 85 a quarter; at 100 you collapse."
        />
        <Meter
          label="Morale"
          value={ch.morale}
          color={ch.morale < 25 ? 'bg-blood' : 'bg-straw'}
          title="Living a little and resting lift it; grinding wears it down. Below 25 training suffers; above 75 you train 10% better."
        />

        <LevelBar xp={ch.xp} />
        <CombatRating game={game} />

        {ch.asiPoints > 0 && (
          <p className="rounded-md bg-straw/20 px-2 py-1 text-xs font-semibold">
            Ability Score Improvement: {ch.asiPoints} point{ch.asiPoints > 1 ? 's' : ''} to spend. Press + on a score.
          </p>
        )}

        <ul className="space-y-1.5 text-sm">
          {STAT_KEYS.map((k) => {
            const limit = naturalLimit(ch, k);
            const wall = trainingWall(ch, k);
            const maxed = ch.stats[k] >= wall;
            const beyond = ch.stats[k] >= limit;
            const need = nextThreshold(ch, k);
            return (
              <li key={k}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-soft">{STAT_LABELS[k]}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-bold" title={`Natural limit ${limit}: training past it is much slower. Training wall ${wall}: training can't go higher.`}>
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
                  title={maxed ? (ch.stats[k] >= STAT_MAX ? 'At the maximum' : 'At the training wall: only fights against stronger opponents and events can raise it now') : `Training ${ch.training[k]}/${need}${beyond ? ' (past your natural limit)' : ''}`}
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

        {SUBJECTS.some((k) => ch.subjects[k] > 0) && (
          <dl className="space-y-1 border-t border-ink/15 pt-3 text-sm">
            {SUBJECTS.filter((k) => ch.subjects[k] > 0).map((k) => (
              <Row key={k} label={SUBJECT_NAMES[k]} value={`${ch.subjects[k]}/100`} />
            ))}
          </dl>
        )}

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
                <span className="mr-2 font-mono text-xs text-ink-soft" title={`Age ${entry.age}`}>
                  {entry.month ? formatStamp({ year: entry.year, month: entry.month }, entry.half) : entry.year}
                </span>
                {entry.text}
              </li>
            ))}
          </ol>
          <div ref={logEnd} />
        </section>

        <TurnPanel game={game} />
      </main>

      {game.pendingEvent && <EventModal game={game} />}
      {sheetOpen && (
        <Suspense fallback={null}>
          <CharacterSheet game={game} onClose={() => setSheetOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

/** What you do these two weeks, and the button that moves time. */
function TurnPanel({ game }: { game: GameState }) {
  const advance = useGame((s) => s.advance);
  const setAction = useGame((s) => s.setAction);
  const setTeacher = useGame((s) => s.setTeacher);
  const stopNote = useGame((s) => s.stopNote);
  const ch = game.character;
  const locked = !ch.alive || !!game.pendingEvent;
  const inBed = ch.bedridden > 0;
  const blocked = inBed ? null : blockedReason(ch, game.action);
  const action = getActivity(game.action);
  const regimen = game.action.startsWith('train_') ? (game.action.slice('train_'.length) as StatKey) : null;

  return (
    <section className="panel space-y-4 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-xl font-bold">{formatTurn(game.date, game.half)}</h3>
        <span className="text-sm text-ink-soft">What will you do these two weeks?</span>
      </div>

      {inBed ? (
        <p className="rounded-md bg-blood/10 px-3 py-2 text-sm">
          You're in bed recovering for the next {ch.bedridden * 2} weeks. There's nothing to do but rest.
        </p>
      ) : (
        <ActivityPicker
          ch={ch}
          value={game.action}
          disabled={locked}
          onPick={setAction}
          extras={{ fight: <DojoChoice teacher={ch.teacher} locked={locked} onChange={setTeacher} /> }}
        />
      )}

      {!inBed && ch.fatigue >= EXHAUSTED_FATIGUE && action.strenuous && (
        <p className="rounded-md bg-blood/10 px-3 py-2 text-xs">
          You're exhausted ({Math.round(ch.fatigue)} fatigue):{' '}
          {regimen ? 'training gives a quarter of its usual progress, and at ' : 'at '}
          100 you'll collapse and spend a month in bed.
        </p>
      )}
      {!inBed && ch.fatigue > TIRED_FATIGUE && ch.fatigue < EXHAUSTED_FATIGUE && action.strenuous && (
        <p className="rounded-md bg-straw/20 px-3 py-2 text-xs">You're tired ({Math.round(ch.fatigue)} fatigue): training gives half its usual progress.</p>
      )}
      {regimen && ch.momentum[regimen] > 0 && (
        <p
          className="text-xs text-ink-soft"
          title="Keeping the same drills up month after month: +10% after 3 months, +20% after 6, +30% after 12. A month without them drops one step."
        >
          {TRAIN_LABELS[regimen]}: {ch.momentum[regimen]} month{ch.momentum[regimen] === 1 ? '' : 's'} in a row
          {momentumBonus(ch.momentum[regimen]) > 0 && ` (+${Math.round(momentumBonus(ch.momentum[regimen]) * 100)}%)`}
        </p>
      )}

      {blocked && !locked && <p className="text-sm font-semibold text-blood">{blocked} Pick something else to go on.</p>}
      <button className="btn-primary w-full" disabled={locked || !!blocked} onClick={() => advance({ kind: 'turns', count: 1 })}>
        Next two weeks →
      </button>
      {stopNote && <p className="text-sm text-ink-soft">{stopNote}</p>}
    </section>
  );
}

/** On the Fight tab: joining or leaving the local dojo, which is what lets you spar. */
function DojoChoice({ teacher, locked, onChange }: { teacher: Teacher; locked: boolean; onChange: (t: Teacher) => void }) {
  if (teacher !== 'self' && teacher !== 'dojo') {
    return <p className="mt-2 rounded-md bg-straw/20 px-3 py-2 text-xs">You train under {TEACHER_LABELS[teacher].toLowerCase()}.</p>;
  }
  const member = teacher === 'dojo';
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-straw/20 px-3 py-2 text-xs">
      <span>{member ? "You're a student at the local dojo." : "There's a dojo in town. Join it to spar with its students."}</span>
      <button
        className="btn px-2 py-1 text-xs"
        disabled={locked}
        onClick={() => onChange(member ? 'self' : 'dojo')}
      >
        {member ? 'Leave the dojo' : 'Join the dojo'}
      </button>
    </div>
  );
}

/** How dangerous you are, and the tier that makes you (docs/design/14-power-benchmarks.md). */
function CombatRating({ game }: { game: GameState }) {
  const ch = game.character;
  const rating = combatRating(ch);
  const { name } = powerTier(rating);
  const fought = ch.fights.won + ch.fights.lost;
  return (
    <div
      className="text-sm"
      title="Your four combat modifiers plus half your level. Fights teach most against opponents at or above it, and nothing against those far below."
    >
      <div className="flex justify-between">
        <span>Combat rating</span>
        <span className="font-mono font-bold">{rating}</span>
      </div>
      <div className="text-xs text-ink-soft">
        {name}
        {fought > 0 && ` · street fights won ${ch.fights.won} of ${fought}`}
      </div>
    </div>
  );
}

function Meter({ label, value, color, title }: { label: string; value: number; color: string; title?: string }) {
  return (
    <div title={title}>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span>{value}/100</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-ink/10">
        <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
      </div>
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
