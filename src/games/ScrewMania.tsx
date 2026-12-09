import { useCallback, useState } from 'react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

const COLORS = [
  { name: 'red', hex: '#ef4444' },
  { name: 'blue', hex: '#3b82f6' },
  { name: 'green', hex: '#22c55e' },
  { name: 'yellow', hex: '#eab308' },
];
const TOTAL_LEVELS = 10;
const HOLES = 5;

interface Screw {
  id: number;
  color: number;
  /** plate this screw pins down */
  plate: number;
  /** position on the board (percent) where the screw graphic sits */
  platePos: { x: number; y: number };
}

interface Plate {
  id: number;
  x: number; // percent
  y: number;
  w: number; // percent
  h: number;
  hue: number;
  dropped: boolean;
}

interface LevelState {
  screws: Screw[];
  plates: Plate[];
}

function genLevel(level: number): LevelState {
  const plateCount = Math.min(6, 2 + Math.floor(level / 2));
  const colorCount = Math.min(COLORS.length, 2 + Math.floor(level / 3));
  const plates: Plate[] = [];
  const screws: Screw[] = [];
  let id = 0;
  for (let p = 0; p < plateCount; p++) {
    const w = 34 + Math.random() * 20;
    const h = 26 + Math.random() * 18;
    const x = 5 + Math.random() * (90 - w);
    const y = 5 + Math.random() * (80 - h);
    const plate: Plate = { id: p, x, y, w, h, hue: (p * 61 + level * 29) % 360, dropped: false };
    // 4 corner screws; color chosen from active palette
    const corners: Array<[number, number]> = [[x + 6, y + 12], [x + w - 6, y + 12], [x + 6, y + h - 12], [x + w - 6, y + h - 12]];
    corners.forEach(([cx, cy]) => {
      screws.push({ id: id++, color: Math.floor(Math.random() * colorCount), plate: p, platePos: { x: cx, y: cy } });
    });
    plates.push(plate);
  }
  return { screws, plates };
}

export default function ScrewMania({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('screwmania')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('screwmania'), TOTAL_LEVELS));
  const [state, setState] = useState<LevelState>(() => genLevel(Math.min(getUnlockedLevel('screwmania'), TOTAL_LEVELS)));
  const [boxes, setBoxes] = useState<Record<number, number[]>>({});
  const [holes, setHoles] = useState<Array<{ id: number; color: number }>>([]);
  const [dropping, setDropping] = useState<number[]>([]);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'screwmania', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setState(genLevel(lv) as LevelState);
    setBoxes({});
    setHoles([]);
    setDropping([]);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const removeScrew = (screw: Screw) => {
    if (gameOver) return;
    // try matching color box first
    const boxHas = (boxes[screw.color] ?? []).length;
    if (boxHas < 6) {
      setBoxes((b) => ({ ...b, [screw.color]: [...(b[screw.color] ?? []), screw.id] }));
    } else if (holes.length < HOLES) {
      setHoles((h) => [...h, { id: screw.id, color: screw.color }]);
    } else {
      return; // no space — must clear boxes first (not possible: boxes cap 6, colors ≤ 4, holes exist)
    }

    const remaining = state.screws.filter((s) => s.id !== screw.id);
    const plateUnpinned = (plateId: number) => !remaining.some((s) => s.plate === plateId);
    const plates = state.plates.map((p) => ({ ...p, dropped: p.dropped || plateUnpinned(p.id) }));
    const justDropped = plates.filter((p) => p.dropped && !state.plates.find((o) => o.id === p.id)!.dropped).map((p) => p.id);
    if (justDropped.length) setDropping(justDropped);

    setState({ screws: remaining, plates });

    if (!remaining.length) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('screwmania', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast ? 'Every plate unscrewed and dropped. Master mechanic!' : `Board cleared! Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  const remainingScrews = state.screws.length;

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Screws left <span className="ml-1 font-bold text-cyan-400">{remainingScrews}</span>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5">
            {Array.from({ length: HOLES }, (_, i) => (
              <span key={i} className="h-3 w-3 rounded-full border border-slate-600 bg-slate-800" />
            ))}
            <span className="ml-1 text-xs text-slate-500">{HOLES - holes.length} empty</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        {/* Color boxes */}
        <div className="mb-3 grid grid-cols-4 gap-2">
          {COLORS.map((col, i) => {
            const count = boxes[i] ?? [];
            return (
              <div key={col.name} className="rounded-lg border-2 bg-slate-900/70 p-2 text-center" style={{ borderColor: col.hex }}>
                <div className="mx-auto flex h-6 items-center justify-center gap-0.5">
                  {Array.from({ length: 6 }, (_, j) => (
                    <span
                      key={j}
                      className="h-2.5 w-2.5 rounded-full border"
                      style={{
                        borderColor: col.hex,
                        background: j < count.length ? col.hex : 'transparent',
                      }}
                    />
                  ))}
                </div>
                <span className="mt-1 block text-[10px] font-semibold text-slate-400">{count.length}/6</span>
              </div>
            );
          })}
        </div>

        {/* Board */}
        <div className="no-select relative mx-auto aspect-[4/3] max-w-sm overflow-hidden rounded-xl border-4 border-slate-700 bg-slate-800/60">
          {state.plates.filter((p) => !p.dropped || dropping.includes(p.id)).map((p) => (
            <div
              key={p.id}
              className={`absolute rounded-lg border-2 shadow-lg ${dropping.includes(p.id) ? 'animate-plate-drop' : ''}`}
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.w}%`,
                height: `${p.h}%`,
                background: `hsla(${p.hue}, 60%, 60%, 0.75)`,
                borderColor: `hsl(${p.hue}, 70%, 75%)`,
                backdropFilter: 'blur(1px)',
              }}
            >
              {state.screws
                .filter((s) => s.plate === p.id)
                .map((s) => {
                  const pos = s.platePos;
                  return (
                    <button
                      key={s.id}
                      onClick={() => removeScrew(s)}
                      className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 shadow transition active:scale-75 hover:brightness-110"
                      style={{
                        left: `${((pos.x - p.x) / p.w) * 100}%`,
                        top: `${((pos.y - p.y) / p.h) * 100}%`,
                        background: COLORS[s.color].hex,
                      }}
                      aria-label={`Remove ${COLORS[s.color].name} screw`}
                    >
                      <span className="mx-auto block h-0.5 w-2.5 rotate-45 bg-slate-900/70" />
                    </button>
                  );
                })}
            </div>
          ))}
        </div>

        <p className="mt-3 text-center text-xs text-slate-500">
          Tap screws to box them by color. Remove all pins from a plate and it drops off the board.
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
