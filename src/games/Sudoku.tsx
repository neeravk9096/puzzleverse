import { useEffect, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

// 4x4 sudoku with 2x2 boxes
type Grid = number[][]; // 0 = empty

function filled(g: Grid): boolean {
  return g.every((row) => row.every((v) => v !== 0));
}

function valid(g: Grid, r: number, c: number, v: number): boolean {
  for (let i = 0; i < 4; i++) {
    if (i !== c && g[r][i] === v) return false;
    if (i !== r && g[i][c] === v) return false;
  }
  const br = Math.floor(r / 2) * 2, bc = Math.floor(c / 2) * 2;
  for (let dr = 0; dr < 2; dr++) {
    for (let dc = 0; dc < 2; dc++) {
      if ((br + dr !== r || bc + dc !== c) && g[br + dr][bc + dc] === v) return false;
    }
  }
  return true;
}

function solve(g: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (g[r][c] === 0) {
        for (const v of [1, 2, 3, 4]) {
          if (valid(g, r, c, v)) {
            g[r][c] = v;
            if (solve(g)) return true;
            g[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function makePuzzle(): { puzzle: Grid; solution: Grid } {
  const solution: Grid = Array.from({ length: 4 }, () => Array(4).fill(0));
  // fill first 2x2 box randomly then solve
  const nums = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
  solution[0][0] = nums[0];
  solution[0][1] = nums[1];
  solution[1][0] = nums[2];
  solution[1][1] = nums[3];
  solve(solution);

  const puzzle = solution.map((row) => [...row]);
  const cells = Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5);
  let removed = 0;
  for (const i of cells) {
    if (removed >= 8) break;
    const r = Math.floor(i / 4), c = i % 4;
    puzzle[r][c] = 0;
    removed++;
  }
  return { puzzle, solution };
}

export default function Sudoku({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('sudoku')!;
  const [{ puzzle, solution }, setPuzzle] = useState(makePuzzle);
  const [grid, setGrid] = useState<Grid>(() => puzzle.map((r) => [...r]));
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'sudoku',
    gameTitle: meta.title,
  });

  const restart = () => {
    const p = makePuzzle();
    setPuzzle(p);
    setGrid(p.puzzle.map((r) => [...r]));
    setSelected(null);
    dismissGameOver();
  };

  useEffect(() => {
    if (filled(grid) && !gameOver) {
      const correct = grid.every((row, r) => row.every((v, c) => v === solution[r][c]));
      if (correct) {
        endGame({ title: 'Solved!', subtitle: 'The grid is complete and correct!', won: true, score: 300 });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid]);

  const setCell = (v: number) => {
    if (!selected) return;
    const { r, c } = selected;
    if (puzzle[r][c] !== 0) return;
    setGrid((g) => {
      const next = g.map((row) => [...row]);
      next[r][c] = v;
      return next;
    });
  };

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-3 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Fill 1–4 in every row, column and 2×2 box
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-[320px]">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-700 p-1.5">
          {grid.map((row, r) =>
            row.map((v, c) => {
              const given = puzzle[r][c] !== 0;
              const boxEdge = r % 2 === 0 ? 'border-b-2 border-b-slate-500' : '';
              const isSelected = selected?.r === r && selected?.c === c;
              const conflict = v !== 0 && !given && !valid(grid, r, c, v);
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => !given && setSelected({ r, c })}
                  className={`flex aspect-square items-center justify-center rounded-md text-2xl font-bold transition active:scale-95 ${
                    given ? 'bg-slate-300 text-slate-900' : conflict ? 'bg-rose-900/60 text-rose-300' : 'bg-slate-900 text-cyan-300'
                  } ${isSelected ? 'ring-2 ring-cyan-400' : ''} ${c < 3 ? 'border-r border-r-slate-600' : ''} ${boxEdge}`}
                >
                  {v || ''}
                </button>
              );
            })
          )}
        </div>

        <div className="mt-4 flex justify-center gap-2">
          {[1, 2, 3, 4].map((v) => (
            <button
              key={v}
              onClick={() => setCell(v)}
              disabled={!selected}
              className="h-12 w-12 rounded-xl bg-slate-700 text-xl font-bold text-slate-100 transition active:scale-90 hover:bg-slate-600 disabled:opacity-40"
            >
              {v}
            </button>
          ))}
          <button
            onClick={() => setCell(0)}
            disabled={!selected}
            className="h-12 rounded-xl border border-slate-600 px-3 text-sm font-semibold text-slate-300 transition active:scale-90 hover:bg-slate-800 disabled:opacity-40"
          >
            Clear
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">Tap an empty cell, then pick a number.</p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
