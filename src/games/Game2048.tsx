import { useCallback, useEffect, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

type Grid = number[][];
type Dir = 'up' | 'down' | 'left' | 'right';

const TILE_STYLES: Record<number, string> = {
  2: 'bg-slate-700 text-slate-100',
  4: 'bg-slate-600 text-slate-100',
  8: 'bg-amber-600 text-white',
  16: 'bg-orange-600 text-white',
  32: 'bg-rose-600 text-white',
  64: 'bg-red-600 text-white',
  128: 'bg-yellow-500 text-slate-900',
  256: 'bg-yellow-400 text-slate-900',
  512: 'bg-lime-500 text-slate-900',
  1024: 'bg-emerald-500 text-slate-900',
  2048: 'bg-cyan-400 text-slate-900',
};

function spawnTile(grid: Grid): Grid {
  const empty: [number, number][] = [];
  grid.forEach((row, r) => row.forEach((v, c) => { if (v === 0) empty.push([r, c]); }));
  if (!empty.length) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function newGrid(): Grid {
  const grid = Array.from({ length: 4 }, () => Array(4).fill(0));
  return spawnTile(spawnTile(grid));
}

function slideRow(row: number[]): { row: number[]; gained: number } {
  const vals = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < vals.length; i++) {
    if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
      out.push(vals[i] * 2);
      gained += vals[i] * 2;
      i++;
    } else {
      out.push(vals[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function transpose(grid: Grid): Grid {
  return grid[0].map((_, c) => grid.map((row) => row[c]));
}

function move(grid: Grid, dir: Dir): { grid: Grid; gained: number; moved: boolean } {
  let working = dir === 'up' || dir === 'down' ? transpose(grid) : grid.map((r) => [...r]);
  const reverse = dir === 'right' || dir === 'down';
  let gained = 0;
  working = working.map((row) => {
    let r = reverse ? [...row].reverse() : row;
    const res = slideRow(r);
    gained += res.gained;
    return reverse ? res.row.reverse() : res.row;
  });
  const result = dir === 'up' || dir === 'down' ? transpose(working) : working;
  const moved = JSON.stringify(result) !== JSON.stringify(grid);
  return { grid: result, gained, moved };
}

function canMove(grid: Grid): boolean {
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => move(grid, d).moved);
}

export default function Game2048({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('2048')!;
  const [grid, setGrid] = useState<Grid>(newGrid);
  const [score, setScore] = useState(0);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: '2048',
    gameTitle: meta.title,
  });

  const restart = useCallback(() => {
    setGrid(newGrid());
    setScore(0);
    dismissGameOver();
  }, [dismissGameOver]);

  const doMove = useCallback(
    (dir: Dir) => {
      setGrid((prev) => {
        const { grid: next, gained, moved } = move(prev, dir);
        if (!moved) return prev;
        const withNew = spawnTile(next);
        setScore((s) => s + gained);
        if (withNew.flat().includes(2048)) {
          endGame({ title: 'You Win!', subtitle: `You reached 2048 with ${score + gained} points.`, won: true, score: score + gained });
        } else if (!canMove(withNew)) {
          endGame({ title: 'Game Over', subtitle: `No moves left. Final score: ${score + gained}.`, won: false, score: score + gained });
        }
        return withNew;
      });
    },
    [score, endGame]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        doMove(dir);
      }
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  const touchStart = { x: 0, y: 0 };
  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.x = e.touches[0].clientX;
    touchStart.y = e.touches[0].clientY;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  };

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-3 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Score <span className="ml-1 font-bold text-amber-400">{score}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Merge tiles to reach <span className="font-bold text-cyan-400">2048</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div
          className="no-select grid grid-cols-4 gap-2 rounded-xl bg-slate-800 p-2"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {grid.flat().map((v, i) => (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-lg text-lg font-bold sm:text-2xl ${
                v ? `${TILE_STYLES[v] ?? 'bg-cyan-600 text-white'} animate-pop-in` : 'bg-slate-900/60'
              }`}
            >
              {v || ''}
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Swipe or use arrow keys / WASD to move tiles.
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && (
        <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />
      )}
    </GameShell>
  );
}
