import { PosterArt } from './PosterArt';
import { displayName } from '../engine/names';
import type { Character } from '../engine/types';

/** "฿79,000,000-": bounty written the way wanted posters print it. */
export function posterBounty(bounty: number): string {
  return `฿${bounty.toLocaleString('en-US')}-`;
}

/** Shrinks long names so they stay on one line of the poster. */
function nameSize(name: string): string {
  // Playfair Display Black capitals are about 0.75em wide; the name line is 76% of the poster wide.
  return `${Math.min(8, 100 / Math.max(1, name.length))}cqw`;
}

/**
 * The character card as a Marine wanted poster: the poster artwork with the
 * player's photo (or a silhouette), name and bounty laid over it. With no
 * bounty yet the photo is stamped "NOT YET WANTED"; after death, "DECEASED".
 */
export function WantedPoster({ character, size = 'md' }: { character: Character; size?: 'md' | 'lg' }) {
  return (
    <PosterView
      name={displayName(character.name, character.willOfD)}
      bounty={character.bounty}
      alive={character.alive}
      portrait={character.portrait}
      size={size}
    />
  );
}

/** The poster itself, also used as a preview on the creation screen. */
export function PosterView({
  name,
  bounty,
  alive,
  portrait,
  size = 'md',
}: {
  name: string;
  bounty: number;
  alive: boolean;
  portrait: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const wanted = bounty > 0;
  const stamp = !alive ? 'Deceased' : wanted ? null : 'Not yet wanted';
  return (
    <figure className={`wanted-poster wanted-poster-${size}`}>
      <PosterArt className="wanted-bg" />
      <div className="wanted-photo">
        {portrait ? (
          <img src={portrait} alt={`Photo of ${name}`} className="wanted-photo-img" />
        ) : (
          <Silhouette />
        )}
        {stamp && <div className="wanted-stamp">{stamp}</div>}
      </div>
      <figcaption className="wanted-name" style={{ fontSize: nameSize(name) }}>
        {name}
      </figcaption>
      <div className="wanted-bounty">{wanted ? posterBounty(bounty) : '฿ —'}</div>
    </figure>
  );
}

/** A plain head-and-shoulders silhouette for the poster photo. */
function Silhouette() {
  return (
    <svg viewBox="0 0 130 100" preserveAspectRatio="xMidYMax meet" className="wanted-silhouette" aria-hidden="true">
      <circle cx="65" cy="38" r="20" />
      <path d="M25,100 Q27,66 65,63 Q103,66 105,100Z" />
    </svg>
  );
}
