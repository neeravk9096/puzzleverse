import { useEffect, useState } from 'react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

type Cell = 'X' | 'O' | 'draw' | null;

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function winner(b: Cell[]): Cell {
  for (const [a, c, d] of LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every((v) => v) ? 'draw' : null;
}

function bestMove(board: Cell[]): number {
  // simple AI: win > block > center > corner > random
  for (const player of ['O', 'X'] as const) {
    for (const [a, c, d] of LINES) {
      const line = [a, c, d];
      const vals = line.map((i) => board[i]);
      const owned = vals.filter((v) => v === player).length;
      const empty = line.filter((i) => !board[i]);
      if (owned === 2 && empty.length === 1) return empty[0];
    }
  }
  if (!board[4]) return 4;
  const corners = [0, 2, 6, 8].filter((i) => !board[i]);
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
  const open = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  return open[Math.floor(Math.random() * open.length)];
}

export default function TicTacToe({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('tictactoe')!;
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [tally, setTally] = useState({ w: 0, l: 0, d: 0 });
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'tictactoe', gameTitle: meta.title });

  const restart = () => {
    setBoard(Array(9).fill(null));
    dismissGameOver();
  };

  const finish = (result: Cell, b: Cell[]) => {
    if (result === 'X') {
      setTally((t) => ({ ...t, w: t.w + 1 }));
      endGame({ title: 'You Win!', subtitle: 'Three in a row — nice work!', won: true });
    } else if (result === 'O') {
      setTally((t) => ({ ...t, l: t.l + 1 }));
      endGame({ title: 'AI Wins', subtitle: 'The AI got three in a row. Rematch?', won: false });
    } else {
      setTally((t) => ({ ...t, d: t.d + 1 }));
      endGame({ title: "Draw", subtitle: 'Nobody lined up three this time.', won: false });
    }
    void b;
  };

  const play = (i: number) => {
    if (board[i] || gameOver) return;
    const afterPlayer = [...board];
    afterPlayer[i] = 'X';
    const w1 = winner(afterPlayer);
    if (w1) {
      setBoard(afterPlayer);
      finish(w1, afterPlayer);
      return;
    }
    const ai = bestMove(afterPlayer);
    const afterAI = [...afterPlayer];
    afterAI[ai] = 'O';
    setBoard(afterAI);
    const w2 = winner(afterAI);
    if (w2) finish(w2, afterAI);
  };

  useEffect(() => {
    if (!gameOver) return;
    // no-op: keeps effect shape stable
  }, [gameOver]);

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm">
          <span className="rounded-lg border border-emerald-700 bg-emerald-950/50 px-3 py-1.5">Wins <b className="text-emerald-400">{tally.w}</b></span>
          <span className="rounded-lg border border-rose-700 bg-rose-950/50 px-3 py-1.5">Losses <b className="text-rose-400">{tally.l}</b></span>
          <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-400">Draws <b className="text-slate-300">{tally.d}</b></span>
        </div>
      }
    >
      <div className="mx-auto max-w-xs">
        <div className="grid grid-cols-3 gap-2">
          {board.map((cell, i) => (
            <button
              key={i}
              onClick={() => play(i)}
              disabled={!!cell || !!gameOver}
              className="no-select flex aspect-square items-center justify-center rounded-xl bg-slate-800 text-4xl font-bold transition active:scale-95 hover:bg-slate-700 disabled:opacity-80"
            >
              {cell === 'X' && <span className="text-cyan-400">✕</span>}
              {cell === 'O' && <span className="text-rose-400">◯</span>}
            </button>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">You are ✕ — the AI plays ◯. Tap a square to start.</p>
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
