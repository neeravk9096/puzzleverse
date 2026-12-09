import { useCallback, useState } from 'react';
import { Heart } from 'lucide-react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

type Dir = 'U' | 'D' | 'L' | 'R' | 'UL' | 'UR' | 'DL' | 'DR';
interface Tile {
  dir: Dir;
  hue: number;
}

const DELTA: Record<Dir, [number, number]> = {
  U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1],
  UL: [-1, -1], UR: [-1, 1], DL: [1, -1], DR: [1, 1],
};

const GLYPH: Record<Dir, string> = {
  U: '↑', D: '↓', L: '←', R: '→',
  UL: '↖', UR: '↗', DL: '↙', DR: '↘',
};

const TOTAL_LEVELS = 10;

function genLevel(level: number): { size: number; tiles: (Tile | null)[] } {
  const size = Math.min(6, 3 + Math.floor((level + 1) / 3));
  const total = size * size;
  const count = Math.min(total, 2 + level);
  const cells: (Tile | null)[] = Array(total).fill(null);
  const straight: Dir[] = ['U', 'D', 'L', 'R'];
  const turns: Dir[] = ['UL', 'UR', 'DL', 'DR'];
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < 600) {
    const i = Math.floor(Math.random() * total);
    if (cells[i]) continue;
    const straightProb = Math.max(0.4, 1 - level * 0.07);
    const dirs = Math.random() < straightProb ? straight : turns;
    cells[i] = { dir: dirs[Math.floor(Math.random() * dirs.length)], hue: (i * 53 + level * 37) % 360 };
    placed++;
  }
  return { size, tiles: cells };
}

function pathClear(tiles: (Tile | null)[], size: number, idx: number): boolean {
  const tile = tiles[idx];
  if (!tile) return false;
  const [dr, dc] = DELTA[tile.dir];
  let r = Math.floor(idx / size) + dr;
  let c = (idx % size) + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) {
    if (tiles[r * size + c]) return false;
    r += dr;
    c += dc;
  }
  return true;
}

export default function TapAway({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('tapaway')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('tapaway'), TOTAL_LEVELS));
  const [state, setState] = useState(() => genLevel(Math.min(getUnlockedLevel('tapaway'), TOTAL_LEVELS)));
  const [lives, setLives] = useState(5);
  const [shakeKey, setShakeKey] = useState<number | null>(null);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'tapaway', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setState(genLevel(lv));
    setLives(5);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const tap = (i: number) => {
    if (gameOver) return;
    if (!pathClear(state.tiles, state.size, i)) {
      setShakeKey(i);
      setTimeout(() => setShakeKey(null), 320);
      const left = lives - 1;
      setLives(left);
      if (left <= 0) {
        endGame({ title: 'Out of Lives', subtitle: `You made 5 blocked taps. Level ${level} resets — try a different order!`, won: false });
      }
      return;
    }
    const tiles = [...state.tiles];
    tiles[i] = null;
    setState({ ...state, tiles });
    if (tiles.every((t) => !t)) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('tapaway', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast
          ? 'Every arrow is gone. You mastered Tap Away!'
          : `Board cleared with ${lives} ${lives === 1 ? 'life' : 'lives'} left. Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Heart key={i} size={14} className={i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'} />
            ))}
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Arrows <span className="ml-1 font-bold text-cyan-400">{state.tiles.filter(Boolean).length}</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div
          className="no-select mx-auto grid max-w-sm gap-1.5 rounded-xl bg-slate-900/70 p-3"
          style={{ gridTemplateColumns: `repeat(${state.size}, 1fr)` }}
        >
          {state.tiles.map((tile, i) => (
            <button
              key={i}
              onClick={() => tap(i)}
              disabled={!tile}
              className={`flex aspect-square items-center justify-center rounded-lg text-xl font-black text-slate-950 shadow-[0_3px_0_rgba(0,0,0,0.4)] transition active:scale-95 ${
                tile ? '' : 'bg-slate-800/30'
              } ${shakeKey === i ? 'animate-shake' : ''}`}
              style={tile ? { background: `hsl(${tile.hue}, 70%, 55%)`, borderRadius: tile && ['UL', 'UR', 'DL', 'DR'].includes(tile.dir) ? '40% 12% 40% 12%' : undefined } : undefined}
              aria-label={tile ? `Arrow pointing ${tile.dir}` : 'Empty'}
            >
              {tile ? GLYPH[tile.dir] : ''}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Tap arrows to launch them out of the grid. Blocked taps cost a life — clear the board before losing all 5.
        </p>
      </div>

      {gameOver && (
        <Interstitial
          info={gameOver}
          onSkip={dismissGameOver}
          onRestart={() => loadLevel(Math.min(level + 1, TOTAL_LEVELS))}
        />
      )}
    </GameShell>
  );
}
