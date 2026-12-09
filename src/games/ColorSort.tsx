import { useCallback, useState } from 'react';
import { Undo2, PlusCircle } from 'lucide-react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

// Colors: index into a vivid palette
const COLORS = [
  { name: 'red', hex: '#ef4444' },
  { name: 'blue', hex: '#3b82f6' },
  { name: 'green', hex: '#22c55e' },
  { name: 'yellow', hex: '#eab308' },
  { name: 'purple', hex: '#a855f7' },
  { name: 'orange', hex: '#f97316' },
];

type Tube = number[]; // bottom → top

const CAPACITY = 4;
const TOTAL_LEVELS = 10;

interface Level {
  tubes: Tube[];
  colorCount: number;
}

function genLevel(level: number): Level {
  const colorCount = Math.min(COLORS.length, 2 + Math.floor((level + 1) / 2));
  const extraEmpty = level < 3 ? 2 : 1;
  // build a flat bag: each color exactly CAPACITY times
  const bag: number[] = [];
  for (let c = 0; c < colorCount; c++) {
    for (let k = 0; k < CAPACITY; k++) bag.push(c);
  }
  // shuffle
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  const tubes: Tube[] = [];
  for (let i = 0; i < colorCount; i++) {
    tubes.push(bag.slice(i * CAPACITY, (i + 1) * CAPACITY));
  }
  for (let i = 0; i < extraEmpty; i++) tubes.push([]);
  return { tubes, colorCount };
}

function solved(tubes: Tube[]): boolean {
  return tubes.every((t) => t.length === 0 || (t.length === CAPACITY && t.every((v) => v === t[0])));
}

function canPour(from: Tube, to: Tube): boolean {
  if (!from.length) return false;
  if (to.length >= CAPACITY) return false;
  return !to.length || to[to.length - 1] === from[from.length - 1];
}

export default function ColorSort({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('colorsort')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('colorsort'), TOTAL_LEVELS));
  const [state, setState] = useState<Level>(() => genLevel(Math.min(getUnlockedLevel('colorsort'), TOTAL_LEVELS)));
  const [history, setHistory] = useState<Level[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'colorsort', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setState(genLevel(lv));
    setHistory([]);
    setSelected(null);
    setMoves(0);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const checkWin = (tubes: Tube[]) => {
    if (!solved(tubes)) return;
    const isLast = level >= TOTAL_LEVELS;
    setUnlockedLevel('colorsort', level + 1);
    endGame({
      title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
      subtitle: isLast
        ? `Every tube sorted in ${moves + 1} moves. Master sorter!`
        : `Sorted in ${moves + 1} moves. Level ${level + 1} unlocked!`,
      won: true,
    });
  };

  const tapTube = (i: number) => {
    if (gameOver) return;
    if (selected === null) {
      if (state.tubes[i].length) setSelected(i);
      return;
    }
    if (selected === i) {
      setSelected(null);
      return;
    }
    const from = state.tubes[selected];
    const to = state.tubes[i];
    if (!canPour(from, to)) {
      setSelected(i);
      return;
    }
    const tubes = state.tubes.map((t) => [...t]);
    const color = tubes[selected][tubes[selected].length - 1];
    // pour all consecutive same-color layers
    while (
      tubes[selected].length &&
      tubes[selected][tubes[selected].length - 1] === color &&
      tubes[i].length < CAPACITY
    ) {
      tubes[selected].pop();
      tubes[i].push(color);
    }
    setHistory([...history, state]);
    setState({ ...state, tubes });
    setMoves(moves + 1);
    setSelected(null);
    checkWin(tubes);
  };

  const undo = () => {
    if (!history.length || gameOver) return;
    setState(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSelected(null);
  };

  const addTube = () => {
    if (gameOver || state.tubes.length >= state.colorCount + 3) return;
    setState({ ...state, tubes: [...state.tubes, []] });
    setSelected(null);
  };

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
          <div className="text-xs text-slate-500">Tap a tube, then a destination</div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="flex flex-wrap items-end justify-center gap-3 rounded-xl bg-slate-900/70 p-4">
          {state.tubes.map((tube, i) => {
            const isSel = selected === i;
            return (
              <button
                key={i}
                onClick={() => tapTube(i)}
                className="relative flex h-32 w-11 flex-col-reverse justify-start overflow-hidden rounded-b-xl rounded-t-lg border-2 bg-slate-800/40 transition active:scale-95"
                style={{
                  borderColor: isSel ? '#22d3ee' : 'rgba(148,163,184,0.35)',
                  boxShadow: isSel ? '0 0 12px rgba(34,211,238,0.5)' : undefined,
                  transform: isSel ? 'translateY(-6px)' : undefined,
                }}
                aria-label={`Tube ${i + 1}`}
              >
                {tube.map((c, j) => (
                  <div
                    key={j}
                    className="animate-pour w-full"
                    style={{
                      height: `${100 / CAPACITY}%`,
                      background: COLORS[c].hex,
                      opacity: 0.92,
                      borderTop: j === tube.length - 1 ? '3px solid rgba(255,255,255,0.25)' : undefined,
                    }}
                  />
                ))}
                {tube.length === CAPACITY && tube.every((v) => v === tube[0]) && (
                  <span className="absolute right-0.5 top-0.5 text-xs">✓</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            onClick={undo}
            disabled={!history.length}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800 disabled:opacity-40"
          >
            <Undo2 size={15} /> Undo
          </button>
          <button
            onClick={addTube}
            disabled={state.tubes.length >= state.colorCount + 3}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800 disabled:opacity-40"
          >
            <PlusCircle size={15} /> +1 Extra Tube
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Pour matching colors until every tube holds one single color (or is empty).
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
