import { lazy, Suspense, useEffect, useState } from 'react';
import { getContentProblems } from '../content/loader';
import { useGame } from '../store/gameStore';
import { CreationScreen } from './CreationScreen';
import { DeathScreen } from './DeathScreen';
import { GameScreen } from './GameScreen';
import { Toasts } from './Toasts';
import { WorldMap } from './WorldMap';

const Menu = lazy(() => import('./Menu').then((m) => ({ default: m.Menu })));

/**
 * The Event Workshop exists only on the dev server: in the published build
 * `import.meta.env.DEV` is false, so this import (and the Workshop code) is
 * dropped from the bundle.
 */
const Workshop = import.meta.env.DEV ? lazy(() => import('../workshop/Workshop')) : null;

function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export function App() {
  const hash = useHash();
  if (Workshop && hash === '#workshop') {
    return (
      <Suspense fallback={<div className="p-8 text-center font-display text-2xl text-parchment">Opening the Workshop…</div>}>
        <Workshop />
      </Suspense>
    );
  }
  return <Game />;
}

function Game() {
  const game = useGame((s) => s.game);
  const ready = useGame((s) => s.ready);
  const loadError = useGame((s) => s.loadError);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!ready) {
    return (
      <>
        <WorldMap />
        <div className="p-8 text-center font-display text-2xl text-parchment">Charting a course…</div>
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 p-3 sm:p-6">
      <WorldMap />
      <header className="flex items-center justify-between">
        <h1 className="logo flex items-center gap-2 text-4xl sm:text-5xl">
          <JollyRoger />
          One Piece Life
        </h1>
        <button className="btn" onClick={() => setMenuOpen(true)}>
          Menu
        </button>
      </header>

      {import.meta.env.DEV && getContentProblems().length > 0 && (
        <div role="alert" className="panel border-2 border-blood p-3 text-sm">
          <strong>{getContentProblems().length} event file problem(s).</strong> Broken events are skipped.{' '}
          <a className="underline" href="#workshop">
            Open the Event Workshop
          </a>{' '}
          to see them.
        </div>
      )}

      {loadError && (
        <div role="alert" className="panel border-2 border-blood p-3 text-sm">
          <strong>Your saved game couldn't be loaded.</strong> {loadError} Nothing will be saved until you start a
          new life or import a backup from the Menu. A copy of the unreadable save is kept in your browser.
        </div>
      )}

      {!game ? (
        <CreationScreen />
      ) : game.character.alive ? (
        <GameScreen game={game} />
      ) : (
        <DeathScreen game={game} />
      )}

      {menuOpen && (
        <Suspense fallback={null}>
          <Menu onClose={() => setMenuOpen(false)} />
        </Suspense>
      )}
      <Toasts />
    </div>
  );
}

/** A plain skull and crossbones for the logo. */
function JollyRoger() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" aria-hidden="true">
      <g stroke="#3b1d0e" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M10,46 L54,58 M10,58 L54,46" strokeWidth="9" stroke="#3b1d0e" strokeLinecap="round" />
        <path d="M10,46 L54,58 M10,58 L54,46" strokeWidth="5" stroke="#f3e9d2" strokeLinecap="round" />
        <path
          d="M32,6 C18,6 12,15 12,25 C12,32 16,36 20,38 L20,45 L44,45 L44,38 C48,36 52,32 52,25 C52,15 46,6 32,6Z"
          fill="#f3e9d2"
        />
      </g>
      <ellipse cx="24" cy="26" rx="5" ry="6" fill="#3b1d0e" />
      <ellipse cx="40" cy="26" rx="5" ry="6" fill="#3b1d0e" />
      <path d="M32,32 L29,38 L35,38Z" fill="#3b1d0e" />
      <path d="M25,45 L25,41 M30,45 L30,41 M34,45 L34,41 M39,45 L39,41" stroke="#3b1d0e" strokeWidth="2" />
    </svg>
  );
}
