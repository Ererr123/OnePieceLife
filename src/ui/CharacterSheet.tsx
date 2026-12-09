import { useEffect, useRef, useState } from 'react';
import { useDialogFocus, onArrowGroupKeyDown } from './a11y';
import {
  describeAppearance,
  EYE_COLORS,
  formatHeight,
  HAIR_COLORS,
  HAIR_STYLES,
  heightAt,
  skinKind,
  skinOptions,
  type Option,
} from '../engine/appearance';
import { AppearanceEditor } from './AppearanceEditor';
import { PortraitPicker } from './PortraitPicker';
import { SUBJECT_NAMES, TRAIN_LABELS } from '../engine/activities';
import { formatBirthday, formatTurn } from '../engine/clock';
import { combatRating, momentumBonus, powerTier, REGIMEN_PARTNER, TEACHER_LABELS } from '../engine/growth';
import { lifePhase } from '../engine/life';
import { displayName } from '../engine/names';
import {
  formatModifier,
  levelForXp,
  naturalLimit,
  nextThreshold,
  STAT_MAX,
  trainingWall,
  xpForNextLevel,
} from '../engine/stats';
import { FACTIONS, STAT_KEYS, SUBJECTS, type GameState } from '../engine/types';
import { getBirthplace } from '../content/birthplaces';
import { FRUIT_CURSE_TEXT, FRUIT_TYPE_LABELS, fruitName, getDevilFruit } from '../content/devilFruits';
import { getPastLife } from '../content/pastLives';
import { getRace, getVariant } from '../content/races';
import { WILL_OF_D } from '../content/willOfD';
import { useGame } from '../store/gameStore';
import { formatBerries, GENDER_LABELS, RACE_LABELS, REGION_LABELS, STAT_LABELS } from './labels';
import { WantedPoster } from './WantedPoster';

const TABS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'abilities', label: 'Abilities' },
  { id: 'skills', label: 'Skills' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'background', label: 'Background' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const PHASE_LABELS = { childhood: 'Childhood', youth: 'Youth', adult: 'Adult', elder: 'Elder' } as const;
const FACTION_LABELS = { marines: 'The Marines', pirates: 'Pirates', revolutionaries: 'The Revolutionary Army' } as const;

/**
 * Everything about your character on one sheet: how you look, every score and
 * skill, the people and factions in your life, and where you came from.
 * Opened from the wanted poster.
 */
export function CharacterSheet({ game, onClose }: { game: GameState; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('appearance');
  const setPortrait = useGame((s) => s.setPortrait);
  const dialogRef = useRef<HTMLDivElement>(null);
  const ch = game.character;

  useDialogFocus(dialogRef);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-sea-deep/70 p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Character sheet"
        className="panel my-4 w-full max-w-4xl p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold">{displayName(ch.name, ch.willOfD)}</h2>
            <p className="text-sm text-ink-soft">
              {GENDER_LABELS[ch.gender]} {RACE_LABELS[ch.race]} · Age {ch.age} ({PHASE_LABELS[lifePhase(ch)]}) ·{' '}
              {formatTurn(game.date, game.half)}
              {!ch.alive && ` · Died: ${ch.causeOfDeath}`}
            </p>
          </div>
          <button className="btn px-2 py-1" onClick={onClose} aria-label="Close the character sheet">
            ✕
          </button>
        </div>

        <div className="mt-4 grid gap-6 md:grid-cols-[14rem_1fr]">
          <div className="space-y-3">
            <WantedPoster character={ch} />
            {ch.alive && <PortraitPicker value={ch.portrait} onChange={setPortrait} />}
            <dl className="space-y-1 text-sm">
              <Row label="Level" value={String(levelForXp(ch.xp))} />
              <Row label="Combat rating" value={`${combatRating(ch)} (${powerTier(combatRating(ch)).name})`} />
              <Row label="Health" value={`${Math.round(ch.health)}/100`} />
              <Row label="Berries" value={formatBerries(ch.berries)} />
              <Row label="Bounty" value={ch.bounty ? formatBerries(ch.bounty) : 'None'} />
            </dl>
          </div>

          <div>
            <div role="tablist" className="flex flex-wrap gap-1 border-b border-ink/20" onKeyDown={onArrowGroupKeyDown}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`-mb-px rounded-t-md border px-3 py-1.5 text-sm ${
                    tab === t.id ? 'border-ink/20 border-b-parchment bg-parchment font-semibold' : 'border-transparent text-ink-soft hover:text-ink'
                  }`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="pt-4">
              {tab === 'appearance' && <AppearanceTab game={game} />}
              {tab === 'abilities' && <AbilitiesTab game={game} />}
              {tab === 'skills' && <SkillsTab game={game} />}
              {tab === 'relationships' && <RelationshipsTab game={game} />}
              {tab === 'background' && <BackgroundTab game={game} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Appearance ───────────────────────────────────────────────────

function AppearanceTab({ game }: { game: GameState }) {
  const setAppearance = useGame((s) => s.setAppearance);
  const [editing, setEditing] = useState(false);
  const ch = game.character;
  const a = ch.appearance;
  const variant = getVariant(ch.race, ch.raceVariant);
  const kind = skinKind(ch.race);

  return (
    <div className="space-y-4">
      <div className="space-y-2 leading-relaxed">
        {describeAppearance(ch, variant?.name).map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <Row label="Height" value={formatHeight(heightAt(a.adultHeight, ch.age))} />
        {ch.age < 18 && <Row label="Grown, you'll be" value={formatHeight(a.adultHeight)} />}
        <Row label="Hair" value={`${labelOf(HAIR_COLORS, a.hairColor)}, ${labelOf(HAIR_STYLES, a.hairStyle).toLowerCase()}`} />
        <Row label="Eyes" value={labelOf(EYE_COLORS, a.eyeColor)} />
        <Row label={kind === 'fur' ? 'Fur' : kind === 'scales' ? 'Scales' : 'Skin'} value={labelOf(skinOptions(ch.race), a.skin)} />
      </dl>

      {ch.alive && (
        <div>
          <button className="btn text-xs" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Done' : 'Change your look'}
          </button>
          {editing && (
            <div className="mt-3 rounded-md border border-ink/15 bg-parchment-dark/40 p-3">
              <AppearanceEditor race={ch.race} gender={ch.gender} value={a} onChange={setAppearance} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const labelOf = (list: readonly Option[], id: string) => list.find((o) => o.id === id)?.label ?? id;

// ── Abilities ────────────────────────────────────────────────────

function AbilitiesTab({ game }: { game: GameState }) {
  const ch = game.character;
  const level = levelForXp(ch.xp);
  const next = xpForNextLevel(ch.xp);
  const rating = combatRating(ch);
  const fought = ch.fights.won + ch.fights.lost;
  return (
    <div className="space-y-5">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-soft">
            <th className="pb-1 font-normal">Score</th>
            <th className="pb-1 font-normal">Value</th>
            <th className="pb-1 font-normal">Training</th>
            <th className="pb-1 font-normal" title="Training past your natural limit is much slower">Limit</th>
            <th className="pb-1 font-normal" title="Training can't go past the wall; only fights against stronger opponents and events can">
              Wall
            </th>
            <th className="pb-1 font-normal" title="Months in a row on this score's drills">Momentum</th>
          </tr>
        </thead>
        <tbody>
          {STAT_KEYS.map((k) => {
            const wall = trainingWall(ch, k);
            const maxed = ch.stats[k] >= wall;
            const need = nextThreshold(ch, k);
            const months = ch.momentum[k];
            const bonus = momentumBonus(months);
            return (
              <tr key={k} className="border-t border-ink/10">
                <td className="py-1.5" title={`${TRAIN_LABELS[k]} also trains ${STAT_LABELS[REGIMEN_PARTNER[k]]} at half`}>
                  {STAT_LABELS[k]}
                </td>
                <td className="font-mono font-bold">
                  {ch.stats[k]} <span className="text-xs font-normal text-ink-soft">({formatModifier(ch.stats[k])})</span>
                </td>
                <td className="w-1/3 pr-3">
                  {maxed ? (
                    <span className="text-xs text-ink-soft">{ch.stats[k] >= STAT_MAX ? 'At the maximum' : 'At the wall'}</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded bg-ink/10">
                        <div
                          className={`h-full ${ch.stats[k] >= naturalLimit(ch, k) ? 'bg-straw' : 'bg-sea'}`}
                          style={{ width: `${(ch.training[k] / need) * 100}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-ink-soft">
                        {ch.training[k]}/{need}
                      </span>
                    </div>
                  )}
                </td>
                <td className="font-mono">{naturalLimit(ch, k)}</td>
                <td className="font-mono">{wall}</td>
                <td className="text-xs">
                  {months > 0 ? `${months} mo${bonus ? ` (+${Math.round(bonus * 100)}%)` : ''}` : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <dl className="space-y-1">
          <Row label="Level" value={String(level)} />
          <Row label="Experience" value={next === null ? `${Math.floor(ch.xp)} (max level)` : `${Math.floor(ch.xp)} / ${next}`} />
          <Row label="Improvement points" value={String(ch.asiPoints)} />
          <Row label="Combat rating" value={String(rating)} />
          <Row label="Power tier" value={powerTier(rating).name} />
          <Row label="Street fights" value={fought > 0 ? `${ch.fights.won} won, ${ch.fights.lost} lost` : 'None yet'} />
        </dl>
        <dl className="space-y-1">
          <Row label="Health" value={`${Math.round(ch.health)}/100`} />
          <Row label="Fatigue" value={`${Math.round(ch.fatigue)}/100`} />
          <Row label="Morale" value={`${Math.round(ch.morale)}/100`} />
          <Row label="In bed for" value={ch.bedridden > 0 ? `${ch.bedridden * 2} more weeks` : '—'} />
          <Row label="Trains under" value={TEACHER_LABELS[ch.teacher]} />
        </dl>
      </div>
    </div>
  );
}

// ── Skills ───────────────────────────────────────────────────────

function SkillsTab({ game }: { game: GameState }) {
  const ch = game.character;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">What you've learned by studying, out of 100.</p>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {SUBJECTS.map((k) => (
          <li key={k} className="text-sm">
            <div className="flex justify-between">
              <span className={ch.subjects[k] > 0 ? '' : 'text-ink-soft'}>{SUBJECT_NAMES[k]}</span>
              <span className="font-mono">{ch.subjects[k]}</span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-ink/10">
              <div className="h-full bg-moss" style={{ width: `${ch.subjects[k]}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Relationships ────────────────────────────────────────────────

function standing(n: number): string {
  if (n >= 50) return 'Revered';
  if (n >= 20) return 'Respected';
  if (n >= 5) return 'Known well';
  if (n > 0) return 'Noticed';
  if (n === 0) return 'Unknown to them';
  if (n > -5) return 'Frowned on';
  if (n > -20) return 'Disliked';
  if (n > -50) return 'Hated';
  return 'Hunted';
}

function RelationshipsTab({ game }: { game: GameState }) {
  const ch = game.character;
  return (
    <div className="space-y-5">
      <section>
        <h3 className="font-display text-lg font-bold">People</h3>
        <p className="text-sm text-ink-soft">
          You came into this world with no family, and you haven't yet met anyone who matters. Friends, rivals, mentors, crewmates
          and loves will be listed here.
        </p>
      </section>
      <section>
        <h3 className="font-display text-lg font-bold">Factions</h3>
        <dl className="mt-1 space-y-1 text-sm">
          {FACTIONS.map((f) => (
            <Row key={f} label={FACTION_LABELS[f]} value={`${standing(ch.reputation[f])} (${ch.reputation[f]})`} />
          ))}
        </dl>
      </section>
    </div>
  );
}

// ── Background ───────────────────────────────────────────────────

function BackgroundTab({ game }: { game: GameState }) {
  const ch = game.character;
  const birthplace = getBirthplace(ch.birthplace);
  const race = getRace(ch.race);
  const variant = getVariant(ch.race, ch.raceVariant);
  const past = getPastLife(ch.pastLife);
  const fruit = ch.devilFruit ? getDevilFruit(ch.devilFruit) : null;
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <Section title="Born">
        {formatBirthday(ch.birthDay, ch.birthMonth, ch.birthYear)} in {birthplace.name} ({REGION_LABELS[ch.region]}). {birthplace.blurb}
      </Section>
      <Section title={variant ? `${race.name}: ${variant.name}` : race.name}>
        {variant ? variant.blurb : race.blurb}
      </Section>
      <Section title="Your past life">
        You were {past.roleByGender?.[ch.gender] ?? past.role}. {past.recollection}
      </Section>
      {ch.willOfD && <Section title="The Will of D.">{WILL_OF_D.blurb}</Section>}
      <Section title="Devil Fruit">
        {fruit ? (
          <>
            The {fruit.name} ({fruit.english}, {FRUIT_TYPE_LABELS[fruit.type]}). {fruit.blurb} {FRUIT_CURSE_TEXT}.
          </>
        ) : (
          'None. You can still swim.'
        )}
      </Section>
      {ch.heldFruits.length > 0 && (
        <Section title="Carried fruits">{ch.heldFruits.map((id) => fruitName(id)).join(', ')}</Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p>{children}</p>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
