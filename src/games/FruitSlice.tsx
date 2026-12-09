import { useCallback, useState } from 'react';
import { Target } from 'lucide-react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

type Fruit = '🍎' | '🍊' | '🥝' | '🍌' | '🍇';
const FRUITS: Fruit[] = ['🍎', '🍊', '🥝', '🍌', '🍇'];

const SIZE = 7;
const TOTAL_LEVELS = 8;

interface Board {
  grid: (Fruit | null)[];
  targets: Partial<Record<Fruit, number>>;
  collected: Partial<Record<Fruit, number>>;
  movesLeft: number;
  score: number;
}

function randFruit(level: number): Fruit {
  // fewer fruit types at low levels = easier matches
  const pool = FRUITS.slice(0, Math.min(FRUITS.length, 3 + Math.floor(level / 3)));
  return pool[Math.floor(Math.random() * pool.length)];
}

function genBoard(level: number): Board {
  const grid = Array.from({ length: SIZE * SIZE }, () => randFruit(level));
  const kinds = [...new Set(grid)] as Fruit[];
  const targets: Partial<Record<Fruit, number>> = {};
  const targetFruit = kinds[Math.floor(Math.random() * kinds.length)];
  targets[targetFruit] = 10 + level * 4;
  return { grid, targets, collected: {}, movesLeft: 20, score: 0 };
}

function findMatches(grid: (Fruit | null)[]): number[] {
  const matched = new Set<number>();
  // rows
  for (let r = 0; r < SIZE; r++) {
    let run = 1;
    for (let c = 1; c <= SIZE; c++) {
      const cur = c < SIZE ? grid[r * SIZE + c] : null;
      const prev = grid[r * SIZE + c - 1];
      if (cur && prev && cur === prev) {
        run++;
      } else {
        if (run >= 3 && prev) {
          for (let k = c - run; k < c; k++) matched.add(r * SIZE + k);
        }
        run = 1;
      }
    }
  }
  // columns
  for (let c = 0; c < SIZE; c++) {
    let run = 1;
    for (let r = 1; r <= SIZE; r++) {
      const cur = r < SIZE ? grid[r * SIZE + c] : null;
      const prev = grid[(r - 1) * SIZE + c];
      if (cur && prev && cur === prev) {
        run++;
      } else {
        if (run >= 3 && prev) {
          for (let k = r - run; k < r; k++) matched.add(k * SIZE + c);
        }
        run = 1;
      }
    }
  }
  return [...matched];
}

function collapse(grid: (Fruit | null)[], level: number): (Fruit | null)[] {
  const next = [...grid];
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) {
      const v = next[r * SIZE + c];
      if (v) {
        next[write * SIZE + c] = v;
        if (write !== r) next[r * SIZE + c] = null;
        write--;
      }
    }
    for (let r = write; r >= 0; r--) next[r * SIZE + c] = randFruit(level);
  }
  return next;
}

export default function FruitSlice({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('fruitslice')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('fruitslice'), TOTAL_LEVELS));
  const [board, setBoard] = useState<Board>(() => genBoard(Math.min(getUnlockedLevel('fruitslice'), TOTAL_LEVELS)));
  const [selected, setSelected] = useState<number | null>(null);
  const [slicing, setSlicing] = useState<number[]>([]);
  const [combo, setCombo] = useState(0);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'fruitslice', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setBoard(genBoard(lv));
    setSelected(null);
    setCombo(0);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const winCheck = (b: Board) => {
    const target = Object.keys(b.targets)[0] as Fruit;
    if ((b.collected[target] ?? 0) >= (b.targets[target] ?? 0)) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('fruitslice', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast
          ? `Fruit goal met with a score of ${b.score}. Master slicer!`
          : `Fruit goal met! Score: ${b.score}. Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  const resolve = (grid: (Fruit | null)[], baseCollected: Partial<Record<Fruit, number>>, chain: number) => {
    const matches = findMatches(grid);
    if (!matches.length) {
      const final = { ...board, grid, collected: baseCollected, score: board.score + chain * 10 * Math.max(1, chain) };
      setBoard(final);
      setCombo(0);
      winCheck(final);
      return;
    }
    const collected = { ...baseCollected };
    matches.forEach((i) => {
      const f = grid[i];
      if (f) collected[f] = (collected[f] ?? 0) + 1;
    });
    setSlicing(matches);
    setCombo(chain);
    setTimeout(() => {
      const cleared = [...grid];
      matches.forEach((i) => (cleared[i] = null));
      const dropped = collapse(cleared, level);
      setSlicing([]);
      resolve(dropped, collected, chain + 1);
    }, 360);
  };

  const tap = (i: number) => {
    if (gameOver || slicing.length) return;
    if (selected === null) {
      setSelected(i);
      return;
    }
    if (selected === i) {
      setSelected(null);
      return;
    }
    const sr = Math.floor(selected / SIZE), sc = selected % SIZE;
    const r = Math.floor(i / SIZE), c = i % SIZE;
    if (Math.abs(sr - r) + Math.abs(sc - c) !== 1) {
      setSelected(i);
      return;
    }
    // swap
    const grid = [...board.grid];
    [grid[selected], grid[i]] = [grid[i], grid[selected]];
    if (!findMatches(grid).length) {
      setSelected(null);
      return;
    }
    const movesLeft = board.movesLeft - 1;
    setBoard({ ...board, grid, movesLeft });
    setSelected(null);
    if (movesLeft <= 0) {
      endGame({ title: 'Out of Moves', subtitle: `You needed ${Object.entries(board.targets).map(([f, n]) => `${f}×${n}`).join(', ')} — keep slicing!`, won: false });
      return;
    }
    resolve(grid, board.collected, 1);
  };

  const targetFruit = Object.keys(board.targets)[0] as Fruit;
  const collected = board.collected[targetFruit] ?? 0;
  const goal = board.targets[targetFruit] ?? 0;

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            <Target size={14} className="text-rose-400" />
            {targetFruit} <span className="font-bold text-cyan-400">{collected}/{goal}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Moves <span className={`ml-1 font-bold ${board.movesLeft <= 5 ? 'text-rose-400' : 'text-amber-400'}`}>{board.movesLeft}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Score <span className="ml-1 font-bold text-emerald-400">{board.score}</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        {combo > 1 && (
          <p className="animate-pop-in mb-2 text-center text-lg font-black text-amber-400">Combo ×{combo}! 🍹</p>
        )}
        <div className="no-select mx-auto grid max-w-sm gap-1 rounded-xl border-4 border-amber-900 bg-amber-950/60 p-2 shadow-inner"
          style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }}
        >
          {board.grid.map((f, i) => (
            <button
              key={i}
              onClick={() => tap(i)}
              className={`flex aspect-square items-center justify-center rounded-lg bg-amber-900/40 text-2xl transition active:scale-90 sm:text-3xl ${
                selected === i ? 'ring-2 ring-cyan-400' : ''
              } ${slicing.includes(i) ? 'animate-slice' : ''}`}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Swap two adjacent fruits to line up 3+. Combos from chain reactions score extra points.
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
