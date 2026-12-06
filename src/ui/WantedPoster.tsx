import { displayName } from '../engine/names';
import type { Character } from '../engine/types';

/** "฿79,000,000-": bounty written the way wanted posters print it. */
export function posterBounty(bounty: number): string {
  return `฿${bounty.toLocaleString('en-US')}-`;
}

/**
 * The character card as a Marine wanted poster. With no bounty yet the
 * poster is stamped "NOT YET WANTED"; after death it is stamped "DECEASED".
 */
export function WantedPoster({ character, size = 'md' }: { character: Character; size?: 'md' | 'lg' }) {
  const wanted = character.bounty > 0;
  const stamp = !character.alive ? 'Deceased' : wanted ? null : 'Not yet wanted';
  return (
    <figure className={`wanted-poster ${size === 'lg' ? 'wanted-poster-lg' : ''}`}>
      <div className="wanted-title">WANTED</div>
      <div className="wanted-photo">
        <Silhouette />
        {stamp && <div className="wanted-stamp">{stamp}</div>}
      </div>
      <div className="wanted-doa">{wanted ? 'DEAD OR ALIVE' : ' '}</div>
      <figcaption className="wanted-name">{displayName(character.name, character.willOfD)}</figcaption>
      <div className="wanted-bounty">{wanted ? posterBounty(character.bounty) : '฿ —'}</div>
      <div className="wanted-footer">MARINE</div>
    </figure>
  );
}

/** A plain head-and-shoulders silhouette for the poster photo. */
function Silhouette() {
  return (
    <svg viewBox="0 0 100 80" className="wanted-silhouette" aria-hidden="true">
      <circle cx="50" cy="30" r="16" />
      <path d="M18,80 Q20,52 50,50 Q80,52 82,80Z" />
    </svg>
  );
}
