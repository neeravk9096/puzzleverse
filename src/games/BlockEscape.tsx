import { useCallback, useState } from 'react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

const COLS = 6;
const ROWS = 6;
const TOTAL_LEVELS = 10;

/** Horizontal blocks only move left/right; vertical blocks move up/down. Target exits right. */
interface Block {
  id: number;
  r: number;
  c: number;
  len: number;
  vertical: boolean;
  main?: boolean;
  hue: number;
}

interface Level {
  blocks: Block[];
  exitRow: number;
}

function canPlace(blocks: Block[], ignore: number, r: number, c: number, len: number, vertical: boolean): boolean {
  for (let k = 0; k < len; k++) {
    const rr = vertical ? r + k : r;
    const cc = vertical ? c : c + k;
    if (rr >= ROWS || cc >= COLS) return false;
    for (const b of blocks) {
      if (b.id === ignore) continue;
      for (let j = 0; j < b.len; j++) {
        const br = b.vertical ? b.r + j : b.r;
        const bc = b.vertical ? b.c : b.c + j;
        if (br === rr && bc === cc) return false;
      }
    }
  }
  return true;
}

function genLevel(level: number): Level {
  const blocks: Block[] = [];
  let id = 0;
  const exitRow = 2;
  // main block always starts left of center on exit row
  blocks.push({ id: id++, r: exitRow, c: 0 + (level % 2), len: 2, vertical: false, main: true, hue: 16 });
  let guard = 0;
  const target = 4 + Math.min(6, level);
  while (blocks.length < target && guard++ < 300) {
    const vertical = Math.random() < 0.45;
    const len = Math.random() < 0.6 ? 2 : 3;
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (r === exitRow && !vertical && c + len > 2) continue; // keep exit lane mostly clear at spawn
    if (!canPlace(blocks, -1, r, c, len, vertical)) continue;
    blocks.push({ id: id++, r, c, len, vertical, hue: (id * 53 + level * 41) % 360 });
  }
  return { blocks, exitRow };
}

export default function BlockEscape({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('blockescape')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('blockescape'), TOTAL_LEVELS));
  const [state, setState] = useState<Level>(() => genLevel(Math.min(getUnlockedLevel('blockescape'), TOTAL_LEVELS)));
  const [moves, setMoves] = useState(0);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'blockescape', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setState(genLevel(lv));
    setMoves(0);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const move = (block: Block, dir: 1 | -1) => {
    if (gameOver) return;
    const delta = { r: block.vertical ? dir : 0, c: block.vertical ? 0 : dir };
    const nr = block.r + delta.r;
    const nc = block.c + delta.c;
    if (nr < 0 || nc < 0) return;
    if (!canPlace(state.blocks, block.id, nr, nc, block.len, block.vertical)) return;
    const blocks = state.blocks.map((b) => (b.id === block.id ? { ...b, r: nr, c: nc } : b));
    setState({ ...state, blocks });
    const newMoves = moves + 1;
    setMoves(newMoves);

    // win: main block's right edge reaches or passes the right wall on exit row
    const main = blocks.find((b) => b.main)!;
    const rightEdge = main.c + main.len - 1;
    if (rightEdge === COLS - 1 && main.r === state.exitRow) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('blockescape', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast
          ? `The main block escaped in ${newMoves} moves. Puzzle master!`
          : `Escaped in ${newMoves} moves! Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  const cell = (r: number, c: number): Block | undefined =>
    state.blocks.find((b) => {
      for (let k = 0; k < b.len; k++) {
        const br = b.vertical ? b.r + k : b.r;
        const bc = b.vertical ? b.c : b.c + k;
        if (br === r && bc === c) return true;
      }
      return false;
    });

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Moves <span className="ml-1 font-bold text-cyan-400">{moves}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Get the <span className="font-bold text-orange-400">orange block</span> to the gate →
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="relative mx-auto max-w-sm rounded-xl border-2 border-slate-600 bg-slate-900/70 p-2">
          {/* exit gate marker */}
          <div
            className="absolute -right-1 h-[14.5%] w-2 rounded-r bg-gradient-to-r from-transparent to-amber-400"
            style={{ top: `${(state.exitRow / ROWS) * 100 + 3}%` }}
          />
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
            {Array.from({ length: ROWS * COLS }, (_, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const b = cell(r, c);
              const isMain = b?.main;
              return (
                <div
                  key={i}
                  className={`aspect-square rounded-md ${b ? 'shadow-[0_3px_0_rgba(0,0,0,0.4)]' : 'bg-slate-800/30'}`}
                  style={b ? { background: `hsl(${b.hue}, ${isMain ? '85%' : '60%'}, ${isMain ? '55%' : '50%'})` } : undefined}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {state.blocks.map((b) => {
            const vertical = b.vertical;
            return (
              <div key={b.id} className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5">
                <span className="h-3 w-3 rounded" style={{ background: `hsl(${b.hue}, 70%, 55%)` }} />
                {vertical ? (
                  <>
                    <button onClick={() => move(b, -1)} disabled={!!gameOver} className="px-2 text-slate-300 active:scale-90 hover:text-white">↑</button>
                    <button onClick={() => move(b, 1)} disabled={!!gameOver} className="px-2 text-slate-300 active:scale-90 hover:text-white">↓</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => move(b, -1)} disabled={!!gameOver} className="px-2 text-slate-300 active:scale-90 hover:text-white">←</button>
                    <button onClick={() => move(b, 1)} disabled={!!gameOver} className="px-2 text-slate-300 active:scale-90 hover:text-white">→</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Tap a block's arrows to slide it. Clear the exit lane so the orange block can drive out the right side.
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
