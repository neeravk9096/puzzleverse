import { useState } from 'react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

const ROWS = 6;
const COLS = 7;
type Cell = 'R' | 'Y' | null;

function drop(board: Cell[], col: number, player: Cell): { board: Cell[]; row: number } | null {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r * COLS + col] === null) {
      const next = [...board];
      next[r * COLS + col] = player;
      return { board: next, row: r };
    }
  }
  return null;
}

function findWinningLine(b: Cell[]): number[] | null {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[r * COLS + c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * COLS + c];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k, nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || b[nr * COLS + nc] !== p) break;
          line.push(nr * COLS + nc);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

function aiPick(board: Cell[]): number {
  const open = Array.from({ length: COLS }, (_, c) => c).filter((c) => board[c] === null);
  // win if possible
  for (const c of open) {
    const res = drop(board, c, 'Y');
    if (res && findWinningLine(res.board)) return c;
  }
  // block player win
  for (const c of open) {
    const res = drop(board, c, 'R');
    if (res && findWinningLine(res.board)) return c;
  }
  // avoid giving player a win on top
  const safe = open.filter((c) => {
    const res = drop(board, c, 'Y');
    if (!res) return false;
    const above = drop(res.board, c, 'R');
    return !(above && findWinningLine(above.board));
  });
  const pool = safe.length ? safe : open;
  // prefer center
  const sorted = [...pool].sort((a, b) => Math.abs(3 - a) - Math.abs(3 - b));
  return sorted[0];
}

export default function ConnectFour({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('connect4')!;
  const [board, setBoard] = useState<Cell[]>(Array(ROWS * COLS).fill(null));
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'connect4', gameTitle: meta.title });

  const restart = () => {
    setBoard(Array(ROWS * COLS).fill(null));
    setWinLine(null);
    setBusy(false);
    dismissGameOver();
  };

  const play = (col: number) => {
    if (gameOver || busy) return;
    const playerRes = drop(board, col, 'R');
    if (!playerRes) return;
    const line = findWinningLine(playerRes.board);
    if (line) {
      setBoard(playerRes.board);
      setWinLine(line);
      endGame({ title: 'You Win!', subtitle: 'Four in a row — brilliant!', won: true });
      return;
    }
    if (playerRes.board.every((c) => c !== null)) {
      setBoard(playerRes.board);
      endGame({ title: "Draw", subtitle: 'The board filled up with no four-in-a-row.', won: false });
      return;
    }
    setBusy(true);
    setBoard(playerRes.board);
    setTimeout(() => {
      const aiCol = aiPick(playerRes.board);
      const aiRes = drop(playerRes.board, aiCol, 'Y');
      if (aiRes) {
        const aiLine = findWinningLine(aiRes.board);
        setBoard(aiRes.board);
        if (aiLine) {
          setWinLine(aiLine);
          endGame({ title: 'AI Wins', subtitle: 'The AI connected four. Try again!', won: false });
        } else if (aiRes.board.every((c) => c !== null)) {
          endGame({ title: "Draw", subtitle: 'The board filled up with no four-in-a-row.', won: false });
        }
      }
      setBusy(false);
    }, 450);
  };

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="flex items-center gap-2 text-slate-300">
            <span className="inline-block h-4 w-4 rounded-full bg-red-500" /> You
          </span>
          <span className="flex items-center gap-2 text-slate-300">
            <span className="inline-block h-4 w-4 rounded-full bg-yellow-400" /> AI
          </span>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="overflow-x-auto rounded-xl bg-blue-900/40 p-2">
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={`h-${c}`}
                onClick={() => play(c)}
                disabled={!!gameOver || busy}
                className="mb-1 rounded-lg bg-blue-700/60 py-1.5 text-xs font-bold text-white transition active:scale-95 hover:bg-blue-600 disabled:opacity-40"
              >
                ▼
              </button>
            ))}
            {board.map((cell, i) => {
              const isWin = winLine?.includes(i);
              return (
                <div
                  key={i}
                  className={`flex aspect-square items-center justify-center rounded-full transition ${
                    cell === 'R' ? (isWin ? 'bg-red-300 ring-4 ring-white' : 'bg-red-500')
                    : cell === 'Y' ? (isWin ? 'bg-yellow-100 ring-4 ring-white' : 'bg-yellow-400')
                    : 'bg-blue-950/70'
                  } ${cell ? 'animate-drop' : ''}`}
                />
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">Tap a column button (or a slot) to drop your red chip.</p>
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
