import { useMemo } from 'react';
import type { Content } from '../content/loader';
import * as T from '../engine/timeline';
import { findUnreachable, flagReport, timelineCoverage, type FlagUse } from './analysis';
import { SourceLink } from './util';

/** Canon moments from engine/timeline.ts, shown beside the year they happen. */
const CANON: [number, string][] = [
  [T.ROGER_EXECUTION_YEAR, 'Roger executed · default MC born'],
  [T.OHARA_BUSTER_CALL_YEAR, 'Ohara Buster Call · Ace born'],
  [T.ODEN_EXECUTION_YEAR, 'Oden executed'],
  [T.DEFAULT_BIRTH_YEAR + T.DEFAULT_START_AGE, 'Lives start (age 6)'],
  [T.FLEVANCE_FALL_YEAR, 'Flevance falls'],
  [T.FISHER_TIGER_RAID_YEAR, 'Fisher Tiger raids Mary Geoise'],
  [T.SHANKS_ARM_YEAR, 'Shanks loses his arm'],
  [T.DRESSROSA_COUP_YEAR, 'Doflamingo takes Dressrosa'],
  [T.ENEL_SKYPIEA_YEAR, 'Enel takes Skypiea'],
  [T.ALABASTA_DROUGHT_YEAR, 'Alabasta drought begins'],
  [T.CANON_START_YEAR, 'Luffy sets sail (canon starts)'],
  [T.POST_TIMESKIP_YEAR, 'Timeskip ends'],
];

export function CoveragePanel({ content, onSelect }: { content: Content; onSelect: (id: string) => void }) {
  const unreachable = useMemo(() => findUnreachable(content), [content]);
  const flags = useMemo(() => flagReport(content), [content]);
  const timeline = useMemo(() => timelineCoverage(content), [content]);
  const most = Math.max(1, ...timeline.years.map((y) => y.dated.length));

  const eventLink = (id: string) => (
    <button key={id} type="button" className="mr-2 font-mono text-xs text-sea underline decoration-dotted hover:text-blood" onClick={() => onSelect(id)}>
      {id}
    </button>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="panel space-y-2 p-4">
        <h2 className="font-display text-xl font-bold">Events that can never fire</h2>
        <p className="text-xs text-ink-soft">
          No birthplace, race and gender is ever the right age in the right year and place. (Flags, stats, money and fruits
          are ignored here: they change during play.)
        </p>
        {unreachable.length === 0 ? (
          <p className="text-sm text-moss">✓ None</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {unreachable.map((e) => (
              <li key={e.id}>
                {eventLink(e.id)}
                {content.sources.get(e.id) && <SourceLink source={content.sources.get(e.id)!} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel space-y-3 p-4">
        <h2 className="font-display text-xl font-bold">Flags</h2>
        <FlagList
          title="Needed but never set"
          hint="A condition asks for these, but no event or starting choice ever sets them, so those events can't fire. Usually a typo."
          uses={[...flags.flags.neverSet, ...flags.worldFlags.neverSet.map((f) => ({ ...f, name: `world: ${f.name}` }))]}
          bad
          eventLink={eventLink}
        />
        <FlagList
          title="Set but never checked"
          hint="Fine if they're for events you haven't written yet. (changed_* world flags count as canon changes, so they're left out.)"
          uses={[...flags.flags.neverChecked, ...flags.worldFlags.neverChecked.map((f) => ({ ...f, name: `world: ${f.name}` }))]}
          eventLink={eventLink}
        />
      </section>

      <section className="panel space-y-2 p-4 lg:col-span-2">
        <h2 className="font-display text-xl font-bold">Timeline</h2>
        <p className="text-xs text-ink-soft">
          Events limited to a year range, per year (ages are for a default character born in {T.DEFAULT_BIRTH_YEAR}).{' '}
          {timeline.undated.length} event(s) have no year limit and can fire in any year.
        </p>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="w-14 py-1">Year</th>
              <th className="w-10">Age</th>
              <th className="w-1/4">Canon</th>
              <th>Events</th>
            </tr>
          </thead>
          <tbody>
            {timeline.years.map(({ year, dated }) => {
              const canon = CANON.filter(([y]) => y === year).map(([, label]) => label);
              return (
                <tr key={year} className={`border-t border-ink/10 align-top ${canon.length ? 'bg-straw/10' : ''}`}>
                  <td className="py-1 font-mono">{year}</td>
                  <td className="font-mono text-ink-soft">{T.ageIn(year)}</td>
                  <td className="pr-2">{canon.join(' · ')}</td>
                  <td>
                    <div className="flex items-start gap-2">
                      <div className="mt-1 h-2 shrink-0 rounded bg-sea/70" style={{ width: `${(dated.length / most) * 6}rem` }} />
                      <span className={dated.length ? '' : 'text-ink-soft'}>
                        {dated.length ? dated.map((e) => eventLink(e.id)) : '—'}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function FlagList({
  title,
  hint,
  uses,
  bad,
  eventLink,
}: {
  title: string;
  hint: string;
  uses: FlagUse[];
  bad?: boolean;
  eventLink: (id: string) => React.ReactNode;
}) {
  return (
    <div>
      <h3 className={`text-sm font-semibold ${bad && uses.length ? 'text-blood' : ''}`}>
        {title} ({uses.length})
      </h3>
      <p className="text-xs text-ink-soft">{hint}</p>
      {uses.length === 0 ? (
        <p className="text-sm text-moss">✓ None</p>
      ) : (
        <ul className="mt-1 space-y-0.5 text-sm">
          {uses.map((u) => (
            <li key={u.name}>
              <code className="font-semibold">{u.name}</code> <span className="text-ink-soft">in</span> {u.where.map((w) => eventLink(w))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
