import { useState } from 'react';
import { useGame } from '../store/gameStore';
import { CreationScreen } from './CreationScreen';
import { DeathScreen } from './DeathScreen';
import { GameScreen } from './GameScreen';
import { Menu } from './Menu';
import { Toasts } from './Toasts';

export function App() {
  const game = useGame((s) => s.game);
  const ready = useGame((s) => s.ready);
  const loadError = useGame((s) => s.loadError);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!ready) {
    return <div className="p-8 text-center text-parchment">Loading save…</div>;
  }

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 p-3 sm:p-6">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-straw drop-shadow sm:text-3xl">
          One Piece Life
        </h1>
        <button className="btn" onClick={() => setMenuOpen(true)}>
          Menu
        </button>
      </header>

      {loadError && (
        <div role="alert" className="panel border-2 border-blood p-3 text-sm">
          <strong>Your saved game couldn't be loaded.</strong> {loadError} You can start a new life, or import a
          backup from the Menu. Playing on will overwrite the unreadable save.
        </div>
      )}

      {!game ? (
        <CreationScreen />
      ) : game.character.alive ? (
        <GameScreen game={game} />
      ) : (
        <DeathScreen game={game} />
      )}

      {menuOpen && <Menu onClose={() => setMenuOpen(false)} />}
      <Toasts />
    </div>
  );
}
