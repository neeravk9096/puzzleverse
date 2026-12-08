import { useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

const SIZE = 8;
const MINES = 10;

interface Tile {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  count: number;
}

function neighbors(i: number): number[] {
  const r = Math.floor(i / SIZE), c = i % SIZE;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
    }
  }
  return out;
}

function build(): Tile[] {
  const tiles: Tile[] = Array.from({ length: SIZE * SIZE }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }));
  let placed = 0;
  while (placed < MINES) {
    const i = Math.floor(Math.random() * tiles.length);
    if (!tiles[i].mine) {
      tiles[i].mine = true;
      placed++;
    }
  }
  tiles.forEach((t, i) => {
    t.count = neighbors(i).filter((n) => tiles[n].mine).length;
  });
  return tiles;
}

const NUM_COLORS = ['', 'text-blue-400', 'text-emerald-400', 'text-rose-400', 'text-purple-400', 'text-amber-400', 'text-cyan-400', 'text-slate-200', 'text-slate-400'];

export default function Minesweeper({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('minesweeper')!;
  const [tiles, setTiles] = useState<Tile[]>(build);
  const [dead, setDead] = useState(false);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'minesweeper',
    gameTitle: meta.title,
  });

  const restart = () => {
    setTiles(build());
    setDead(false);
    dismissGameOver();
  };

  const reveal = (start: number, source: Tile[]): { tiles: Tile[]; hit: boolean } => {
    const next = source.map((t) => ({ ...t }));
    const stack = [start];
    let hit = false;
    while (stack.length) {
      const i = stack.pop()!;
      const t = next[i];
      if (t.revealed || t.flagged) continue;
      t.revealed = true;
      if (t.mine) {
        hit = true;
        continue;
      }
      if (t.count === 0) {
        neighbors(i).forEach((n) => {
          if (!next[n].revealed && !next[n].mine) stack.push(n);
        });
      }
    }
    return { tiles: next, hit };
  };

  const tap = (i: number) => {
    if (gameOver || dead || tiles[i].flagged || tiles[i].revealed) return;
    const { tiles: next, hit } = reveal(i, tiles);
    if (hit) {
      next.forEach((t) => { if (t.mine) t.revealed = true; });
      setTiles(next);
      setDead(true);
      endGame({ title: 'Boom!', subtitle: 'You hit a mine. Watch the numbers for hints!', won: false });
      return;
    }
    setTiles(next);
    const safeLeft = next.filter((t) => !t.mine && !t.revealed).length;
    if (safeLeft === 0) {
      const score = 500;
      endGame({ title: 'Field Cleared!', subtitle: 'All safe tiles revealed. Score: 500.', won: true, score });
    }
  };

  const flag = (i: number, e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (gameOver || dead || tiles[i].revealed) return;
    setTiles(tiles.map((t, idx) => (idx === i ? { ...t, flagged: !t.flagged } : t)));
  };

  const flags = tiles.filter((t) => t.flagged).length;

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-3 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            💣 <span className="ml-1 font-bold text-rose-400">{MINES - flags}</span> left
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Long-press / right-click to <span className="font-bold text-amber-400">flag</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-sm">
        <div className="no-select grid grid-cols-8 gap-1 rounded-xl bg-slate-800 p-2">
          {tiles.map((t, i) => (
            <button
              key={i}
              onClick={() => tap(i)}
              onContextMenu={(e) => flag(i, e)}
              onTouchStart={(e) => {
                const timer = setTimeout(() => flag(i, e), 400);
                const clear = () => { clearTimeout(timer); };
                (e.target as HTMLElement).addEventListener('touchend', clear, { once: true });
                (e.target as HTMLElement).addEventListener('touchmove', clear, { once: true });
              }}
              className={`flex aspect-square items-center justify-center rounded text-sm font-bold transition active:scale-95 ${
                t.revealed
                  ? t.mine ? 'bg-red-600' : 'bg-slate-900/70'
                  : 'bg-slate-600 hover:bg-slate-500'
              } ${t.revealed && !t.mine ? NUM_COLORS[t.count] : 'text-slate-100'}`}
            >
              {t.revealed ? (t.mine ? '💣' : t.count || '') : t.flagged ? '🚩' : ''}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">8×8 grid, 10 mines. Clear every safe tile to win.</p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
