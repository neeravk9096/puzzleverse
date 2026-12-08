import { useEffect, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

type Board = number[]; // 0 = empty, 9 = hole

function isSolvable(puzzle: Board): boolean {
  const state = [...puzzle];
  const target = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  // BFS from puzzle to target
  const seen = new Set<string>([state.join(',')]);
  const queue: Board[] = [state];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.join(',') === target.join(',')) return true;
    const zero = cur.indexOf(0);
    const r = Math.floor(zero / 3);
    const c = zero % 3;
    const neighbors = [
      r > 0 ? zero - 3 : -1, r < 2 ? zero + 3 : -1,
      c > 0 ? zero - 1 : -1, c < 2 ? zero + 1 : -1,
    ].filter((i) => i >= 0);
    for (const n of neighbors) {
      const next = [...cur];
      [next[zero], next[n]] = [next[n], next[zero]];
      const key = next.join(',');
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return false;
}

function shuffled(): Board {
  let puzzle: Board;
  do {
    puzzle = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    for (let i = puzzle.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [puzzle[i], puzzle[j]] = [puzzle[j], puzzle[i]];
    }
  } while (!isSolvable(puzzle));
  return puzzle;
}

export default function SlidingTile({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('sliding')!;
  const [board, setBoard] = useState<Board>(shuffled);
  const [moves, setMoves] = useState(0);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'sliding',
    gameTitle: meta.title,
  });

  const restart = () => {
    setBoard(shuffled());
    setMoves(0);
    dismissGameOver();
  };

  const won = (b: Board) => b.slice(0, 8).every((v, i) => v === i + 1);

  const move = (i: number) => {
    if (gameOver) return;
    const zero = board.indexOf(0);
    const zr = Math.floor(zero / 3), zc = zero % 3;
    const r = Math.floor(i / 3), c = i % 3;
    if (Math.abs(zr - r) + Math.abs(zc - c) !== 1) return;
    const next = [...board];
    [next[zero], next[i]] = [next[i], next[zero]];
    setBoard(next);
    const newMoves = moves + 1;
    setMoves(newMoves);
    if (won(next)) {
      const score = Math.max(50, 1000 - newMoves * 10);
      endGame({ title: 'Solved!', subtitle: `Completed in ${newMoves} moves. Score: ${score}.`, won: true, score });
    }
  };

  useEffect(() => {
    if (won(board) && moves > 0 && !gameOver) {
      const score = Math.max(50, 1000 - moves * 10);
      endGame({ title: 'Solved!', subtitle: `Completed in ${moves} moves. Score: ${score}.`, won: true, score });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board]);

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-3 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Moves <span className="ml-1 font-bold text-cyan-400">{moves}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Arrange <span className="font-bold text-emerald-400">1–8</span> in order
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-xs">
        <div className="no-select grid grid-cols-3 gap-2 rounded-xl bg-slate-800 p-2">
          {board.map((v, i) => (
            <button
              key={i}
              onClick={() => move(i)}
              className={`flex aspect-square items-center justify-center rounded-lg text-2xl font-bold transition active:scale-95 ${
                v === 0 ? 'bg-slate-900/40' : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white hover:brightness-110'
              }`}
            >
              {v || ''}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">Tap a tile next to the empty space to slide it.</p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} lowerIsBetter={false} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
