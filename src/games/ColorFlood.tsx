import { useEffect, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

const COLORS = [
  { name: 'red', main: 'bg-red-500', light: 'bg-red-300' },
  { name: 'blue', main: 'bg-blue-500', light: 'bg-blue-300' },
  { name: 'green', main: 'bg-emerald-500', light: 'bg-emerald-300' },
  { name: 'yellow', main: 'bg-yellow-400', light: 'bg-yellow-200' },
  { name: 'pink', main: 'bg-pink-500', light: 'bg-pink-300' },
  { name: 'teal', main: 'bg-teal-400', light: 'bg-teal-200' },
];

const SIZE = 12;
const MAX_MOVES = 25;

function newBoard(): number[] {
  return Array.from({ length: SIZE * SIZE }, () => Math.floor(Math.random() * COLORS.length));
}

function flood(board: number[], target: number): number[] {
  if (board[0] === target) return board;
  const next = [...board];
  const stack = [0];
  const old = board[0];
  while (stack.length) {
    const i = stack.pop()!;
    if (next[i] !== old) continue;
    next[i] = target;
    const r = Math.floor(i / SIZE), c = i % SIZE;
    if (r > 0) stack.push(i - SIZE);
    if (r < SIZE - 1) stack.push(i + SIZE);
    if (c > 0) stack.push(i - 1);
    if (c < SIZE - 1) stack.push(i + 1);
  }
  return next;
}

export default function ColorFlood({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('flood')!;
  const [board, setBoard] = useState<number[]>(newBoard);
  const [moves, setMoves] = useState(0);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'flood',
    gameTitle: meta.title,
  });

  const restart = () => {
    setBoard(newBoard());
    setMoves(0);
    dismissGameOver();
  };

  const play = (color: number) => {
    if (gameOver) return;
    const next = flood(board, color);
    if (next === board) return;
    const newMoves = moves + 1;
    setBoard(next);
    setMoves(newMoves);
    if (next.every((c) => c === color)) {
      const score = Math.max(50, (MAX_MOVES - newMoves) * 40);
      endGame({ title: 'Flooded!', subtitle: `Board unified in ${newMoves} moves. Score: ${score}.`, won: true, score });
    } else if (newMoves >= MAX_MOVES) {
      endGame({ title: 'Out of Moves', subtitle: `You used all ${MAX_MOVES} moves. Try a different order!`, won: false });
    }
  };

  const [done, setDone] = useState(1);
  useEffect(() => {
    const target = board[0];
    const seen = new Set<number>([0]);
    const stack = [0];
    while (stack.length) {
      const i = stack.pop()!;
      const r = Math.floor(i / SIZE), c = i % SIZE;
      const neighbors = [r > 0 ? i - SIZE : -1, r < SIZE - 1 ? i + SIZE : -1, c > 0 ? i - 1 : -1, c < SIZE - 1 ? i + 1 : -1];
      for (const n of neighbors) {
        if (n >= 0 && board[n] === target && !seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    setDone(seen.size);
  }, [board]);

  const pct = Math.round((done / (SIZE * SIZE)) * 100);

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-3 text-sm">
            <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
              Moves <span className="ml-1 font-bold text-cyan-400">{moves}</span>/{MAX_MOVES}
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
              Flooded <span className="font-bold text-emerald-400">{pct}%</span>
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="no-select grid grid-cols-12 gap-0.5 overflow-hidden rounded-xl bg-slate-900 p-1.5">
          {board.map((c, i) => (
            <div key={i} className={`aspect-square rounded-[2px] ${COLORS[c].main} transition-colors duration-200`} />
          ))}
        </div>

        <div className="mt-4 flex justify-center gap-2">
          {COLORS.map((col, i) => (
            <button
              key={col.name}
              onClick={() => play(i)}
              disabled={!!gameOver}
              aria-label={`Flood with ${col.name}`}
              className={`h-11 w-11 rounded-xl ${col.main} ring-2 ring-slate-700 transition active:scale-90 hover:ring-white disabled:opacity-40`}
            />
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Pick a color to flood from the top-left corner. Unify the whole board within {MAX_MOVES} moves.
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
