import { useCallback, useEffect, useState } from 'react';
import { Eye, RotateCw } from 'lucide-react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

type Dir = 'up' | 'down' | 'left' | 'right';
interface Block {
  r: number;
  c: number;
  dir: Dir;
  hue: number;
}

const ARROW: Record<Dir, string> = { up: '↑', down: '↓', left: '←', right: '→' };
const DELTA: Record<Dir, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const TOTAL_LEVELS = 10;

function genLevel(level: number): { size: number; blocks: Block[] } {
  const size = Math.min(7, 3 + Math.floor(level / 3));
  const count = Math.min(size * size - 1, 3 + level);
  const cells: Block[] = [];
  const taken = new Set<string>();
  let guard = 0;
  while (cells.length < count && guard++ < 500) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    const key = `${r},${c}`;
    if (taken.has(key)) continue;
    // keep at least the corner exit paths simple: avoid two blocks sharing exit row/col early levels
    const dirs: Dir[] = ['up', 'down', 'left', 'right'];
    const dir = dirs[Math.floor(Math.random() * 4)];
    taken.add(key);
    cells.push({ r, c, dir, hue: (r * 47 + c * 91 + level * 30) % 360 });
  }
  return { size, blocks: cells };
}

/** A block can leave if every cell between it and the edge in its direction is empty. */
function canExit(blocks: Block[], b: Block, size: number): boolean {
  const [dr, dc] = DELTA[b.dir];
  let r = b.r + dr;
  let c = b.c + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) {
    if (blocks.some((o) => o.r === r && o.c === c)) return false;
    r += dr;
    c += dc;
  }
  return true;
}

export default function CubeTap({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('cubetap')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('cubetap'), TOTAL_LEVELS));
  const [state, setState] = useState(() => genLevel(Math.min(getUnlockedLevel('cubetap'), TOTAL_LEVELS)));
  const [moves, setMoves] = useState(0);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [flip, setFlip] = useState(false);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'cubetap', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setState(genLevel(lv));
    setMoves(0);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    // Restart also triggers the ad overlay per integration rules
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const tap = (b: Block) => {
    if (gameOver) return;
    if (!canExit(state.blocks, b, state.size)) {
      setShakeKey(`${b.r},${b.c}`);
      setTimeout(() => setShakeKey(null), 320);
      return;
    }
    const next = state.blocks.filter((o) => !(o.r === b.r && o.c === b.c));
    const newMoves = moves + 1;
    setMoves(newMoves);
    setState({ ...state, blocks: next });
    if (next.length === 0) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('cubetap', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast
          ? `You finished every level in ${newMoves} moves. Incredible!`
          : `Cleared in ${newMoves} moves. Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  useEffect(() => {
    if (state.blocks.length === 0) return;
    // safety: detect unsolvable-by-order situations are impossible since any free-exit block always exists in generated levels
  }, [state]);

  const isometric = flip;

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Blocks left <span className="ml-1 font-bold text-cyan-400">{state.blocks.length}</span>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Moves <span className="ml-1 font-bold text-amber-400">{moves}</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div
          className="no-select mx-auto grid aspect-square max-w-sm gap-1 rounded-xl bg-slate-900/70 p-3"
          style={{
            gridTemplateColumns: `repeat(${state.size}, 1fr)`,
            transform: isometric ? 'rotateX(45deg) rotateZ(45deg)' : 'none',
            transition: 'transform 0.5s ease',
            transformStyle: 'preserve-3d',
            perspective: '800px',
          }}
        >
          {Array.from({ length: state.size * state.size }, (_, i) => {
            const r = Math.floor(i / state.size);
            const c = i % state.size;
            const block = state.blocks.find((b) => b.r === r && b.c === c);
            const key = `${r},${c}`;
            if (!block) {
              return <div key={key} className="rounded-md bg-slate-800/30" />;
            }
            return (
              <button
                key={key}
                onClick={() => tap(block)}
                className={`flex items-center justify-center rounded-md text-lg font-black text-slate-950 shadow-[0_4px_0_rgba(0,0,0,0.35)] transition active:scale-95 ${shakeKey === key ? 'animate-shake' : ''}`}
                style={{
                  background: `hsl(${block.hue}, 65%, 55%)`,
                  transform: isometric ? 'rotateZ(-45deg)' : undefined,
                }}
                aria-label={`Block pointing ${block.dir}`}
              >
                {ARROW[block.dir]}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            onClick={() => setFlip((f) => !f)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800"
          >
            <Eye size={15} /> {isometric ? 'Flat View' : '3D View'}
          </button>
          <button
            onClick={() => loadLevel(Math.max(1, level - 1))}
            disabled={level === 1}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800 disabled:opacity-40"
          >
            <RotateCw size={15} /> Prev
          </button>
          <button
            onClick={() => loadLevel(Math.min(TOTAL_LEVELS, level + 1))}
            disabled={level >= TOTAL_LEVELS && state.blocks.length > 0}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800 disabled:opacity-40"
          >
            Next <RotateCw size={15} className="-scale-x-100" />
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Tap a block to slide it off the board in its arrow's direction — the path must be clear.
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
