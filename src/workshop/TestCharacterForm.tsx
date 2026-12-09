import { BIRTHPLACES, getBirthplace } from '../content/birthplaces';
import { compatibleRaces } from '../content/compatibility';
import { DEVIL_FRUITS } from '../content/devilFruits';
import { PAST_LIVES } from '../content/pastLives';
import { getRace } from '../content/races';
import { STAT_MAX, STAT_MIN } from '../engine/stats';
import { GENDERS, STAT_KEYS, type GameState } from '../engine/types';
import { GENDER_LABELS, RACE_LABELS, STAT_LABELS } from '../ui/labels';
import { DEFAULT_SETUP, type TestSetup } from './testCharacter';
import { formatDate, MONTH_NAMES } from '../engine/clock';

const field = 'mt-0.5 w-full rounded border border-ink/30 bg-white/70 px-2 py-1 text-sm';

/** The character events are checked against and played on. */
export function TestCharacterForm({
  setup,
  onChange,
  state,
}: {
  setup: TestSetup;
  onChange: (s: TestSetup) => void;
  state: GameState | null;
}) {
  const set = <K extends keyof TestSetup>(key: K, value: TestSetup[K]) => onChange({ ...setup, [key]: value });
  const birthplace = getBirthplace(setup.birthplace);
  const races = compatibleRaces(setup.birthplace);
  const race = races.includes(setup.race) ? setup.race : races[0]!;
  const variants = getRace(race).variants;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Test Character</h2>
        <button type="button" className="btn px-2 py-0.5 text-xs" onClick={() => onChange(DEFAULT_SETUP)}>
          Reset
        </button>
      </div>
      {state && (
        <p className="text-ink-soft">
          <strong className="text-ink">{formatDate(state.date)}</strong> · age {state.character.age} · born {state.character.birthYear}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="col-span-2">
          Birthplace
          <select className={field} value={setup.birthplace} onChange={(e) => set('birthplace', e.target.value)}>
            {BIRTHPLACES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Race
          <select className={field} value={race} onChange={(e) => onChange({ ...setup, race: e.target.value as TestSetup['race'], raceVariant: null })}>
            {races.map((r) => (
              <option key={r} value={r}>
                {RACE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Type
          <select
            className={field}
            disabled={!variants}
            value={setup.raceVariant ?? variants?.[0]?.id ?? ''}
            onChange={(e) => set('raceVariant', e.target.value)}
          >
            {variants?.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            )) ?? <option value="">—</option>}
          </select>
        </label>
        <label>
          Gender
          <select
            className={field}
            disabled={!!birthplace.forcedGender}
            value={birthplace.forcedGender ?? setup.gender}
            onChange={(e) => set('gender', e.target.value as TestSetup['gender'])}
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {GENDER_LABELS[g]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Age
          <input
            type="number"
            className={field}
            min={0}
            max={120}
            value={setup.age}
            onChange={(e) => set('age', Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
          />
        </label>
        <label>
          Month
          <select className={field} value={setup.month} onChange={(e) => set('month', Number(e.target.value))}>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Past life
          <select className={field} value={setup.pastLife} onChange={(e) => set('pastLife', e.target.value)}>
            {PAST_LIVES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Devil Fruit
          <select className={field} value={setup.devilFruit ?? ''} onChange={(e) => set('devilFruit', e.target.value || null)}>
            <option value="">None</option>
            {DEVIL_FRUITS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 flex items-center gap-2">
          <input type="checkbox" checked={setup.willOfD} onChange={(e) => set('willOfD', e.target.checked)} />
          Will of D.
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {STAT_KEYS.map((k) => (
          <label key={k}>
            {STAT_LABELS[k].slice(0, 3)}
            <input
              type="number"
              className={field}
              min={STAT_MIN}
              max={STAT_MAX}
              value={setup.stats[k]}
              onChange={(e) =>
                set('stats', { ...setup.stats, [k]: Math.max(STAT_MIN, Math.min(STAT_MAX, Number(e.target.value) || STAT_MIN)) })
              }
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label>
          Bounty
          <input type="number" className={field} min={0} step={1_000_000} value={setup.bounty} onChange={(e) => set('bounty', Math.max(0, Number(e.target.value) || 0))} />
        </label>
        <label>
          Berries
          <input type="number" className={field} min={0} step={1000} value={setup.berries} onChange={(e) => set('berries', Math.max(0, Number(e.target.value) || 0))} />
        </label>
      </div>

      <label className="block">
        Flags <span className="text-ink-soft">(one per line: name, or name = value)</span>
        <textarea className={`${field} h-16 font-mono`} value={setup.flags} onChange={(e) => set('flags', e.target.value)} />
      </label>
      <label className="block">
        World flags
        <textarea className={`${field} h-12 font-mono`} value={setup.worldFlags} onChange={(e) => set('worldFlags', e.target.value)} />
      </label>

      {state && Object.keys(state.character.flags).length > 0 && (
        <details>
          <summary className="cursor-pointer text-ink-soft">All flags on this character ({Object.keys(state.character.flags).length})</summary>
          <p className="mt-1 font-mono break-words text-ink-soft">
            {Object.entries(state.character.flags)
              .map(([k, v]) => (v === true ? k : `${k}=${String(v)}`))
              .join(', ')}
          </p>
        </details>
      )}
      <p className="text-ink-soft">
        Birthplace and race apply their real starting flags. Stats, money, fruit and flags above are set directly (a fruit
        picked here doesn't add its stat bonus).
      </p>
    </div>
  );
}
