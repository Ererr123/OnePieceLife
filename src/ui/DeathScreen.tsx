import { formatBirthday, formatDate } from '../engine/clock';
import type { GameState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { formatBerries } from './labels';
import { displayName } from '../engine/names';
import { WantedPoster } from './WantedPoster';

export function DeathScreen({ game }: { game: GameState }) {
  const finishLife = useGame((s) => s.finishLife);
  const lastPrestige = useGame((s) => s.lastPrestige);
  const meta = useGame((s) => s.meta);
  const ch = game.character;
  const canonChanges = Object.keys(game.worldFlags).filter((k) => k.startsWith('changed_'));

  return (
    <div className="panel space-y-4 p-6 text-center sm:p-10">
      <h2 className="font-display text-4xl text-blood">Here Lies {displayName(ch.name, ch.willOfD)}</h2>
      <WantedPoster character={ch} size="lg" />
      <p className="text-ink-soft">
        {formatBirthday(ch.birthDay, ch.birthMonth, ch.birthYear)} – {formatDate(game.date)} · Died at {ch.age} ·{' '}
        {ch.causeOfDeath}
      </p>
      <dl className="mx-auto grid max-w-sm grid-cols-2 gap-2 text-left text-sm">
        <dt className="text-ink-soft">Final bounty</dt>
        <dd className="text-right">{ch.bounty ? formatBerries(ch.bounty) : 'None'}</dd>
        <dt className="text-ink-soft">Berries</dt>
        <dd className="text-right">{formatBerries(ch.berries)}</dd>
        <dt className="text-ink-soft">Canon changed</dt>
        <dd className="text-right">{canonChanges.length}</dd>
      </dl>
      <p className="font-display text-xl">
        {/* lastPrestige is unknown when a finished life was imported from a file. */}
        {lastPrestige !== null && <>+{lastPrestige} prestige </>}
        <span className="text-ink-soft">(total {meta.totalPrestigeEarned})</span>
      </p>
      <button className="btn-primary" onClick={finishLife}>
        Reincarnate
      </button>
    </div>
  );
}
