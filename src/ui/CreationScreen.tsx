import { useState } from 'react';
import { BIRTHPLACES, getBirthplace } from '../content/birthplaces';
import { getRace, getVariant, RACES_DATA } from '../content/races';
import { fallbackRace, raceConflict, resolveRace } from '../content/compatibility';
import { WILL_OF_D, willOfDConflict } from '../content/willOfD';
import { DEVIL_FRUITS, FRUIT_CURSE_TEXT, FRUIT_TYPE_LABELS, getDevilFruit } from '../content/devilFruits';
import {
  BASE_STAT,
  BIRTH_YEAR,
  creationPoints,
  emptyStats,
  pointsForStats,
  raceCost,
  type CreationPicks,
} from '../engine/life';
import { DEFAULT_PAST_LIFE, getPastLife, PAST_LIVES } from '../content/pastLives';
import { displayName, fullName, hasFirstAndLastName } from '../engine/names';
import { allocationCost, CREATION_MAX, formatModifier, nextPointCost, STARTING_MAX } from '../engine/stats';
import { randomSeed } from '../engine/rng';
import { daysInMonth, MONTH_NAMES, MONTH_SHORT } from '../engine/clock';
import { describeAppearance, fitAppearance, rollAppearance } from '../engine/appearance';
import { AppearanceEditor } from './AppearanceEditor';
import { GENDERS, STAT_KEYS, type Appearance, type Gender, type Race, type StatKey } from '../engine/types';
import { useGame } from '../store/gameStore';
import { GENDER_LABELS, REGION_LABELS, STAT_LABELS } from './labels';
import { TraitList } from './TraitList';
import { PortraitPicker } from './PortraitPicker';
import { PosterView } from './WantedPoster';
import { onArrowGroupKeyDown } from './a11y';

export function CreationScreen() {
  const meta = useGame((s) => s.meta);
  const startLife = useGame((s) => s.startLife);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const name = fullName(firstName, lastName);
  const named = firstName.trim() !== '' && lastName.trim() !== '' && hasFirstAndLastName(name);
  const [portrait, setPortrait] = useState<string | null>(null);
  const [gender, setGender] = useState<Gender>('male');
  /** 0 = rolled at birth. */
  const [birthMonth, setBirthMonth] = useState(0);
  const [birthDay, setBirthDay] = useState(0);
  const [birthplaceId, setBirthplaceId] = useState('loguetown');
  /** The player's own race pick; a birthplace may override it. */
  const [chosenRace, setChosenRace] = useState<Race>('human');
  /** Variant pick per race, so switching races and back keeps it. */
  const [variants, setVariants] = useState<Partial<Record<Race, string>>>({});
  const [alloc, setAlloc] = useState(emptyStats());
  /** Always valid for the current race: cleared when a pick makes it impossible. */
  const [willOfD, setWillOfD] = useState(false);
  const [fruitId, setFruitId] = useState<string | null>(null);
  const fruit = fruitId ? getDevilFruit(fruitId) : null;
  const [pastLifeId, setPastLifeId] = useState(DEFAULT_PAST_LIFE);
  const pastLife = getPastLife(pastLifeId);
  /** Points left with the current picks, optionally swapping some of them. */
  const pts = (over: Partial<CreationPicks>) =>
    pointsForStats(meta, {
      birthplace: birthplaceId,
      race: chosenRace,
      willOfD,
      devilFruit: fruitId,
      pastLife: pastLifeId,
      ...over,
    });

  const birthplace = getBirthplace(birthplaceId);
  const raceId = resolveRace(birthplaceId, chosenRace);
  const race = getRace(raceId);
  const variant = getVariant(raceId, variants[raceId]);
  const total = creationPoints(meta);
  const budget = pts({});
  const spent = allocationCost(alloc);
  const left = budget - spent;
  const effectiveGender = birthplace.forcedGender ?? gender;
  // The look is kept across race and gender changes, re-rolling only the parts that no longer fit.
  const [lookSeed, setLookSeed] = useState(() => randomSeed());
  const [look, setLook] = useState<Appearance>(() => rollAppearance(lookSeed, 'human', 'male'));
  const appearance = fitAppearance(look, raceId, effectiveGender, lookSeed);
  const rerollLook = () => {
    const seed = randomSeed();
    setLookSeed(seed);
    setLook(rollAppearance(seed, raceId, effectiveGender));
  };

  const statBonus = (k: StatKey) =>
    (race.effects.stats?.[k] ?? 0) + (variant?.effects.stats?.[k] ?? 0) + (birthplace.effects.stats?.[k] ?? 0) +
    (willOfD ? (WILL_OF_D.effects.stats?.[k] ?? 0) : 0) +
    (fruit?.effects.stats?.[k] ?? 0) +
    (pastLife.effects.stats?.[k] ?? 0);

  /** Apply a birthplace/race change, refunding stats if the new budget can't cover them. */
  const choose = (nextBirthplace: string, nextRace: Race) => {
    const keepD = keepsWillOfD(nextBirthplace, nextRace);
    setBirthplaceId(nextBirthplace);
    setChosenRace(nextRace);
    setWillOfD(keepD);
    if (spent > pts({ birthplace: nextBirthplace, race: nextRace, willOfD: keepD })) setAlloc(emptyStats());
  };

  /** Whether the Will of D. survives a move to this birthplace + race. */
  const keepsWillOfD = (nextBirthplace: string, nextRace: Race) =>
    willOfD && !willOfDConflict(resolveRace(nextBirthplace, nextRace));

  const dConflict = willOfDConflict(raceId);
  const dAffordable = pts({ willOfD: true }) >= 0;
  const toggleWillOfD = () => {
    if (willOfD) return setWillOfD(false);
    if (dConflict || !dAffordable) return;
    setWillOfD(true);
    if (spent > pts({ willOfD: true })) setAlloc(emptyStats());
  };

  // Switching away from Unemployed loses its bonus point, so check the budget.
  const pastLifeAffordable = (id: string) => pts({ pastLife: id }) >= 0;
  const pickPastLife = (id: string) => {
    if (!pastLifeAffordable(id)) return;
    setPastLifeId(id);
    if (spent > pts({ pastLife: id })) setAlloc(emptyStats());
  };

  const fruitAffordable = (id: string | null) => pts({ devilFruit: id }) >= 0;
  const pickFruit = (id: string | null) => {
    if (!fruitAffordable(id)) return;
    setFruitId(id);
    if (spent > pts({ devilFruit: id })) setAlloc(emptyStats());
  };

  /**
   * The race to have after moving to another birthplace: keep the pick if it
   * can be born there, take the native race on restricted birthplaces, and
   * otherwise fall back to Human. The pick always matches what's shown, so a
   * hidden earlier choice can't affect prices.
   */
  const raceAfterMoving = (nextBirthplace: string): Race => fallbackRace(nextBirthplace, chosenRace);

  const bump = (k: StatKey, d: number) =>
    setAlloc((a) => {
      if (d < 0) return a[k] > 0 ? { ...a, [k]: a[k] - 1 } : a;
      const cost = nextPointCost(a[k]);
      if (cost === null || cost > budget - allocationCost(a)) return a;
      return { ...a, [k]: a[k] + 1 };
    });

  const paidRace = raceCost(birthplaceId, chosenRace);

  return (
    <div className="panel space-y-6 p-5 sm:p-8">
      <div>
        <h2 className="font-display text-2xl font-bold">A New Life</h2>
        <p className="mt-1 text-ink-soft">
          You died in another world and woke up in this one, knowing the story ahead. Life #
          {meta.livesLived + 1}
          {meta.totalPrestigeEarned > 0 && ` · ${meta.totalPrestigeEarned} prestige earned so far`}
        </p>
      </div>

      <div className="sticky top-0 z-10 -mx-2 rounded-md bg-parchment-dark px-3 py-2 text-sm shadow">
        <span className={left > 0 ? 'font-bold text-blood' : 'text-ink-soft'}>{left} points left</span>
        <span className="text-ink-soft">
          {' '}
          · {total} total · birthplace {signedCost(birthplace.cost)} · race{' '}
          {birthplace.nativeRaces ? 'included' : signedCost(paidRace)}
          {pastLife.bonusPoints ? ` · past life +${pastLife.bonusPoints}` : ''}
          {willOfD && ` · Will of D. ${signedCost(WILL_OF_D.cost)}`}
          {fruit && ` · fruit ${signedCost(fruit.cost)}`}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold">First name</span>
              <input
                className="mt-1 w-full rounded-md border border-ink/30 bg-white/60 px-3 py-2"
                value={firstName}
                maxLength={20}
                placeholder="Luffy"
                required
                onChange={(e) => setFirstName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Last name</span>
              <input
                className="mt-1 w-full rounded-md border border-ink/30 bg-white/60 px-3 py-2"
                value={lastName}
                maxLength={20}
                placeholder="Monkey"
                required
                // Family names are one word, so the D. has one place to go.
                onChange={(e) => setLastName(e.target.value.replace(/\s/g, ''))}
              />
            </label>
          </div>
          <span className="mt-1 block text-xs text-ink-soft">
            {named ? (
              <>
                Known to the world as <strong className="text-ink">{displayName(name, willOfD)}</strong> (family name
                first)
              </>
            ) : (
              'Enter a first and last name.'
            )}
          </span>
        </div>
        <div>
          <span className="text-sm font-semibold">Gender</span>
          <div className="mt-1 flex gap-2" role="radiogroup" aria-label="Gender" onKeyDown={onArrowGroupKeyDown}>
            {GENDERS.map((g) => {
              const selected = effectiveGender === g;
              return (
                <button
                  key={g}
                  role="radio"
                  aria-checked={selected}
                  className={`option px-3 py-2 text-sm font-medium ${selected ? 'option-selected' : ''}`}
                  disabled={!!birthplace.forcedGender && birthplace.forcedGender !== g}
                  onClick={() => setGender(g)}
                >
                  {GENDER_LABELS[g]}
                </button>
              );
            })}
          </div>
          {birthplace.forcedGender && (
            <p className="mt-1 text-xs text-blood">
              {birthplace.name} sets gender to {GENDER_LABELS[birthplace.forcedGender]}.
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <span className="text-sm font-semibold">Birthday</span>
          <span className="ml-2 text-sm text-ink-soft" title="Set by your birthplace">
            {birthMonth ? `${birthDay || 'A random day in'} ${MONTH_NAMES[birthMonth - 1]}` : 'A random day'} {birthplace.birthYear ?? BIRTH_YEAR}
          </span>
          <BirthdayPicker
            month={birthMonth}
            day={birthDay}
            onMonth={(month) => {
              setBirthMonth(month);
              // No 31 February; a random month means a random day too.
              setBirthDay((d) => (month ? Math.min(d, daysInMonth(month)) : 0));
            }}
            onDay={setBirthDay}
          />
        </div>
      </div>

      <section className="flex flex-wrap items-start gap-4">
        <PosterView
          name={named ? displayName(name, willOfD) : 'Your name'}
          bounty={0}
          alive
          portrait={portrait}
          size="sm"
        />
        <div className="min-w-48 flex-1">
          <span className="text-sm font-semibold">Wanted Poster Photo</span>
          <p className="mt-1 mb-2 text-xs text-ink-soft">
            Optional. Put your own picture on your wanted poster; you can change it later.
          </p>
          <PortraitPicker value={portrait} onChange={setPortrait} />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-semibold">Appearance</span>
          <button type="button" className="btn px-2 py-1 text-xs" onClick={rerollLook}>
            Roll a random look
          </button>
        </div>
        <p className="mt-1 text-xs text-ink-soft">
          How you look. Your build follows the body you train; your height grows until you're 18. You can change your look
          later on your character sheet.
        </p>
        <p className="mt-2 rounded-md bg-parchment-dark/60 px-3 py-2 text-sm italic">
          {describeAppearance(
            {
              ...creationPreview,
              age: 18,
              race: raceId,
              raceVariant: variant?.id ?? null,
              gender: effectiveGender,
              devilFruit: fruitId,
              appearance,
            },
            variant?.name,
          )
            .join(' ')
            .replace(/^You are a 18-year-old /, `Grown, you'll be a `)}
        </p>
        <div className="mt-3">
          <AppearanceEditor
            race={raceId}
            gender={effectiveGender}
            value={appearance}
            onChange={(part) => setLook({ ...appearance, ...part })}
          />
        </div>
      </section>

      <section>
        <span className="text-sm font-semibold">Past Life</span>
        <p className="mt-1 text-xs text-ink-soft">
          Who you were before you died. You wake up an orphan in this world: every bond you have here, you make
          yourself.
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Past life" onKeyDown={onArrowGroupKeyDown}>
          {PAST_LIVES.map((p) => {
            const selected = pastLifeId === p.id;
            const affordable = selected || pastLifeAffordable(p.id);
            return (
              <button
                key={p.id}
                role="radio"
                aria-checked={selected}
                aria-disabled={!affordable}
                onClick={() => pickPastLife(p.id)}
                className={`option flex flex-col justify-start p-3 text-left ${selected ? 'option-selected' : ''}`}
              >
                <span className="font-semibold">{p.name}</span>
                {!affordable && <p className="mt-1 text-xs font-semibold text-blood">Not enough points.</p>}
                <p className="mt-1 text-xs text-ink-soft">{p.blurb}</p>
                <TraitList advantages={p.advantages} />
              </button>
            );
          })}
        </div>

      </section>

      <section>
        <span className="text-sm font-semibold">Birthplace</span>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {BIRTHPLACES.map((b) => (
            <button
              key={b.id}
              aria-pressed={birthplaceId === b.id}
              onClick={() => choose(b.id, raceAfterMoving(b.id))}
              disabled={
                pts({ birthplace: b.id, race: raceAfterMoving(b.id), willOfD: keepsWillOfD(b.id, raceAfterMoving(b.id)) }) < 0
              }
              className={`option flex flex-col justify-start p-3 text-left ${
                birthplaceId === b.id ? 'option-selected' : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{b.name}</span>
                <CostBadge cost={b.cost} />
              </div>
              <div className="text-xs tracking-wide text-ink-soft uppercase">{REGION_LABELS[b.region]}</div>
              <p className="mt-1 text-xs text-ink-soft">{b.blurb}</p>
              <TraitList notes={b.notes} advantages={b.advantages} drawbacks={b.drawbacks} />
            </button>
          ))}
        </div>
      </section>

      <section>
        <span className="text-sm font-semibold">Race</span>
        {birthplace.nativeRaces && (
          <p className="mt-1 text-xs text-blood">
            {birthplace.raceRule} The race cost is included in the birthplace.
          </p>
        )}
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {RACES_DATA.filter((r) => r.selectable || birthplace.nativeRaces?.includes(r.id)).map((r) => {
            const native = !!birthplace.nativeRaces?.includes(r.id);
            const conflict = raceConflict(birthplaceId, r.id);
            const affordable = pts({ race: r.id, willOfD: keepsWillOfD(birthplaceId, r.id) }) >= 0;
            const selected = raceId === r.id;
            const onlyChoice = native && birthplace.nativeRaces!.length === 1;
            return (
              <button
                key={r.id}
                aria-pressed={selected}
                // aria-disabled (not disabled) keeps blocked cards focusable, so
                // screen readers can reach the reason shown on the card.
                aria-disabled={!!conflict || !affordable || onlyChoice}
                onClick={() => {
                  if (!conflict && affordable && !onlyChoice) choose(birthplaceId, r.id);
                }}
                className={`option flex flex-col justify-start p-3 text-left ${selected ? 'option-selected' : ''} ${
                  onlyChoice ? 'aria-disabled:opacity-100' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{r.name}</span>
                  {native ? (
                    <span className="rounded bg-ink/10 px-1.5 text-xs font-bold">Included</span>
                  ) : r.cost !== undefined ? (
                    <CostBadge cost={r.cost} />
                  ) : null}
                </div>
                {r.homelands && !conflict && (
                  <p className="text-xs tracking-wide text-ink-soft uppercase">
                    Native to {r.homelands.map((h) => getBirthplace(h).name).join(', ')}
                  </p>
                )}
                {conflict && <p className="mt-1 text-xs font-semibold text-blood">🚫 {conflict}</p>}
                {!conflict && !affordable && (
                  <p className="mt-1 text-xs font-semibold text-blood">Not enough points.</p>
                )}
                <p className="mt-1 text-xs text-ink-soft">{r.blurb}</p>
                <TraitList advantages={r.advantages} drawbacks={r.drawbacks} />
              </button>
            );
          })}
        </div>

        {race.variants && (
          <div className="mt-4">
            <span className="text-sm font-semibold">{race.name} type</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={`${race.name} type`}>
              {race.variants.map((v) => {
                const selected = variant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setVariants((m) => ({ ...m, [raceId]: v.id }))}
                    className={`option flex flex-col justify-start p-3 text-left ${selected ? 'option-selected' : ''}`}
                  >
                    <span className="font-semibold">{v.name}</span>
                    <p className="mt-1 text-xs text-ink-soft">{v.blurb}</p>
                    <TraitList advantages={v.advantages} drawbacks={v.drawbacks} />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section>
        <span className="text-sm font-semibold">Bloodline</span>
        <button
          aria-pressed={willOfD}
          aria-disabled={!willOfD && (!!dConflict || !dAffordable)}
          onClick={toggleWillOfD}
          className={`option mt-2 flex w-full flex-col justify-start p-3 text-left ${willOfD ? 'option-selected' : ''}`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold">Will of D.</span>
            <CostBadge cost={WILL_OF_D.cost} />
          </div>
          {dConflict && <p className="mt-1 text-xs font-semibold text-blood">🚫 {dConflict}</p>}
          {!dConflict && !willOfD && !dAffordable && (
            <p className="mt-1 text-xs font-semibold text-blood">Not enough points.</p>
          )}
          <p className="mt-1 text-xs text-ink-soft">{WILL_OF_D.blurb}</p>
          <TraitList advantages={WILL_OF_D.advantages} drawbacks={WILL_OF_D.drawbacks} />
        </button>
      </section>

      <section>
        <span className="text-sm font-semibold">Devil Fruit</span>
        <p className="mt-1 text-xs text-ink-soft">
          You know where these fruits will turn up. Grab one before anyone else does. {FRUIT_CURSE_TEXT}.
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Devil Fruit">
          <button
            role="radio"
            aria-checked={fruitId === null}
            onClick={() => pickFruit(null)}
            className={`option flex flex-col justify-start p-3 text-left ${fruitId === null ? 'option-selected' : ''}`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">No fruit</span>
              <CostBadge cost={0} />
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              Keep the sea as your friend. You can still find a fruit later, if you know where to look.
            </p>
          </button>
          {DEVIL_FRUITS.map((f) => {
            const selected = fruitId === f.id;
            const affordable = selected || fruitAffordable(f.id);
            return (
              <button
                key={f.id}
                role="radio"
                aria-checked={selected}
                aria-disabled={!affordable}
                onClick={() => pickFruit(f.id)}
                className={`option flex flex-col justify-start p-3 text-left ${selected ? 'option-selected' : ''}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{f.name}</span>
                  <CostBadge cost={f.cost} />
                </div>
                <div className="text-xs tracking-wide text-ink-soft uppercase">
                  {FRUIT_TYPE_LABELS[f.type]} · {f.english}
                </div>
                {!affordable && <p className="mt-1 text-xs font-semibold text-blood">Not enough points.</p>}
                <p className="mt-1 text-xs text-ink-soft">{f.blurb}</p>
                {f.canonUser && (
                  <p className="mt-1 text-xs text-ink-soft italic">In canon, this fruit belongs to {f.canonUser}.</p>
                )}
                <TraitList advantages={f.advantages} drawbacks={f.drawbacks} />
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <span className="text-sm font-semibold">Ability Scores</span>
        <p className="mt-1 text-xs text-ink-soft">
          Scores start at 8 and can be bought up to {CREATION_MAX}; 14 and 15 cost 2 points each. With bonuses, no
          score starts above {STARTING_MAX}. 10 is an ordinary
          adult, 20 the human peak. Training raises them as you grow up.
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {STAT_KEYS.map((k) => {
            const bonus = statBonus(k);
            const raw = Math.max(1, BASE_STAT + alloc[k] + bonus);
            const value = Math.min(raw, STARTING_MAX);
            const capped = raw > STARTING_MAX;
            const atCap = raw >= STARTING_MAX;
            const cost = nextPointCost(alloc[k]);
            return (
              <div key={k} className="flex items-center justify-between rounded-md bg-parchment-dark/60 px-3 py-2">
                <span>
                  {STAT_LABELS[k]}
                  {bonus !== 0 && (
                    <span className={`ml-1 text-xs ${bonus > 0 ? 'text-moss' : 'text-blood'}`}>
                      ({bonus > 0 ? '+' : ''}
                      {bonus})
                    </span>
                  )}
                  {capped && (
                    <span className="ml-1 text-xs text-blood" title={`Scores start at most at ${STARTING_MAX}`}>
                      capped at {STARTING_MAX}, {raw - STARTING_MAX} wasted
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button className="btn px-2 py-0.5" onClick={() => bump(k, -1)} disabled={alloc[k] === 0}>
                    −
                  </button>
                  <span className="w-14 text-center font-mono font-bold">
                    {value} <span className="text-xs font-normal text-ink-soft">({formatModifier(value)})</span>
                  </span>
                  <button
                    className="btn px-2 py-0.5"
                    onClick={() => bump(k, 1)}
                    disabled={cost === null || cost > left || atCap}
                    title={
                      atCap
                        ? `Scores start at most at ${STARTING_MAX}`
                        : cost === null
                          ? `Max ${CREATION_MAX} bought at creation`
                          : `Costs ${cost} point${cost > 1 ? 's' : ''}`
                    }
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button
        className="btn-primary w-full"
        disabled={left < 0 || !named}
        onClick={() =>
          startLife({
            name,
            gender: effectiveGender,
            birthplace: birthplaceId,
            race: chosenRace,
            raceVariant: variant?.id,
            willOfD,
            devilFruit: fruitId,
            pastLife: pastLifeId,
            portrait,
            appearance,
            allocation: alloc,
            birthMonth: birthMonth || undefined,
            birthDay: birthDay || undefined,
            seed: randomSeed(),
          })
        }
      >
        Be Reborn
      </button>
    </div>
  );
}

/** A stand-in character for the look preview: an ordinary body (build comes from training). */
const creationPreview: Pick<Parameters<typeof describeAppearance>[0], 'stats'> = {
  stats: { strength: 12, agility: 12, endurance: 12, intellect: 10, charisma: 10, willpower: 10 },
};

/** Month chips, then a calendar of that month's days. Nothing picked means rolled at birth. */
function BirthdayPicker({
  month,
  day,
  onMonth,
  onDay,
}: {
  month: number;
  day: number;
  onMonth: (m: number) => void;
  onDay: (d: number) => void;
}) {
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Birth month" onKeyDown={onArrowGroupKeyDown}>
        {[0, ...MONTH_SHORT.map((_, i) => i + 1)].map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={month === m}
            onClick={() => onMonth(m)}
            className={`option px-2 py-1 text-xs ${month === m ? 'option-selected font-semibold' : ''}`}
          >
            {m === 0 ? 'Random' : MONTH_SHORT[m - 1]}
          </button>
        ))}
      </div>
      {month > 0 && (
        <div className="flex flex-wrap items-start gap-2">
          <button
            type="button"
            aria-pressed={day === 0}
            onClick={() => onDay(0)}
            className={`option px-2 py-1 text-xs ${day === 0 ? 'option-selected font-semibold' : ''}`}
          >
            Random day
          </button>
          <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label="Birth day" onKeyDown={onArrowGroupKeyDown}>
            {Array.from({ length: daysInMonth(month) }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={day === d}
                onClick={() => onDay(d)}
                className={`option h-7 w-7 text-xs ${day === d ? 'option-selected font-semibold' : ''}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const signedCost = (cost: number) => (cost >= 0 ? `−${cost}` : `+${-cost}`);

function CostBadge({ cost }: { cost: number }) {
  if (cost === 0) return <span className="rounded bg-ink/10 px-1.5 text-xs font-bold">Free</span>;
  const grants = cost < 0;
  return (
    <span className={`rounded px-1.5 text-xs font-bold text-parchment ${grants ? 'bg-moss' : 'bg-blood'}`}>
      {grants ? `+${-cost}` : `−${cost}`} pts
    </span>
  );
}
