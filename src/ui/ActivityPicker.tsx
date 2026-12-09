import { useState, type ReactNode } from 'react';
import { onArrowGroupKeyDown } from './a11y';
import {
  ACTIVITIES,
  blockedReason,
  STAT_NAMES,
  SUBJECT_NAMES,
  TRAIN_LABELS,
  type ActivityDef,
} from '../engine/activities';
import { REGIMEN_PARTNER } from '../engine/growth';
import type { ActivityId, Character, StatKey, Subject } from '../engine/types';

const GROUPS: { id: ActivityDef['group']; label: string; blurb: string }[] = [
  { id: 'train', label: 'Train', blurb: 'Drills that build a score, and half of a second one. Steady drills never wear you out.' },
  { id: 'fight', label: 'Fight', blurb: 'Real fights teach the most, against people at least as strong as you.' },
  { id: 'study', label: 'Study', blurb: 'Learn a trade or a subject, and sharpen your mind a little.' },
  { id: 'work', label: 'Work', blurb: 'Earn your keep. Hard work builds the body a little too.' },
  { id: 'life', label: 'Life', blurb: 'Enjoy yourself to stay inspired, or rest off fights and hard work.' },
];

/** The card's name, what it gives (shown in green) and what it risks (in red). */
function describe(a: ActivityDef): { title: string; gains: string; risk?: string } {
  if (a.group === 'train') {
    const k = a.id.slice('train_'.length) as StatKey;
    return { title: TRAIN_LABELS[k], gains: `+ ${STAT_NAMES[k]}, + ${STAT_NAMES[REGIMEN_PARTNER[k]]} at half` };
  }
  if (a.group === 'study') {
    const k = a.id.slice('study_'.length) as Subject;
    return { title: SUBJECT_NAMES[k], gains: `+ ${SUBJECT_NAMES[k]}, + a little Intellect` };
  }
  const cards: Partial<Record<ActivityId, { gains: string; risk?: string }>> = {
    street_fights: { gains: '+ Fight growth and XP, + a purse', risk: 'You can get badly hurt' },
    spar: { gains: '+ Fight growth against students a little stronger than you', risk: 'Safer than the street, but you can get hurt' },
    odd_jobs: { gains: '+ ฿500–2,500, + a little Agility and Endurance' },
    work: { gains: '+ ฿2,500–10,000, + a little Strength and Endurance' },
    live: { gains: '+ Morale, − fatigue' },
    rest: { gains: '+ Health, − a lot of fatigue' },
  };
  return { title: a.label, gains: '', ...cards[a.id] };
}

/** What to do these two weeks: a tab per kind of activity, then a card per activity. */
export function ActivityPicker({
  ch,
  value,
  disabled,
  onPick,
  extras,
}: {
  ch: Character;
  value: ActivityId;
  disabled: boolean;
  onPick: (id: ActivityId) => void;
  /** Shown above a tab's cards (the dojo, on the Fight tab). */
  extras?: Partial<Record<ActivityDef['group'], ReactNode>>;
}) {
  const current = ACTIVITIES.find((a) => a.id === value);
  const [group, setGroup] = useState<ActivityDef['group']>(current?.group ?? 'train');
  const shown = ACTIVITIES.filter((a) => a.group === group);
  const info = GROUPS.find((g) => g.id === group)!;

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kinds of activity" onKeyDown={onArrowGroupKeyDown}>
        {GROUPS.map((g) => {
          const active = g.id === group;
          const holdsPick = current?.group === g.id;
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={active}
              onClick={() => setGroup(g.id)}
              className={`option px-3 py-1.5 font-display text-sm tracking-wide ${active ? 'option-selected' : ''}`}
            >
              {g.label}
              {holdsPick && !active && <span className="ml-1 text-blood" aria-label="(your pick)">•</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-soft">{info.blurb}</p>
      {extras?.[group]}
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={`${info.label} activities`} onKeyDown={onArrowGroupKeyDown}>
        {shown.map((a) => {
          const { title, gains, risk } = describe(a);
          const reason = blockedReason(ch, a.id);
          const selected = a.id === value;
          const fatigue = a.fatigue;
          return (
            <button
              key={a.id}
              role="radio"
              aria-checked={selected}
              aria-disabled={disabled || !!reason}
              onClick={() => !disabled && !reason && onPick(a.id)}
              className={`option flex flex-col items-start p-2.5 text-left ${selected ? 'option-selected' : ''}`}
            >
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="font-semibold">{title}</span>
                <span
                  className={`shrink-0 text-xs ${fatigue > 0 ? 'text-blood' : fatigue < 0 ? 'text-moss' : 'text-ink-soft'}`}
                  title="What two weeks of this does to your fatigue"
                >
                  {fatigue === 0 ? 'no fatigue' : `${fatigue > 0 ? '+' : '−'}${Math.abs(fatigue)} fatigue`}
                </span>
              </span>
              {gains && <span className="mt-0.5 text-xs text-moss">{gains}</span>}
              {risk && <span className="mt-0.5 text-xs text-blood">Risk: {risk}</span>}
              {reason && <span className="mt-1 text-xs font-semibold text-blood">{reason}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
