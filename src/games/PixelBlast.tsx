import { useCallback, useEffect, useState } from 'react';
import { GameShell, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';
import { getUnlockedLevel, setUnlockedLevel } from '@/lib/progress';

const PALETTE = [
  { name: 'red', hex: '#ef4444' },
  { name: 'blue', hex: '#3b82f6' },
  { name: 'green', hex: '#22c55e' },
  { name: 'yellow', hex: '#eab308' },
];
const TOTAL_LEVELS = 10;
const GRID = 10;

/** Pixel-art shapes: flat 10x10 grids, 0 = empty, 1..4 = palette color index */
const SHAPES: number[][] = [
  // Heart
  [
    0,0,1,1,0,0,1,1,0,0,
    0,1,1,1,1,1,1,1,1,0,
    0,1,1,1,1,1,1,1,1,0,
    0,1,1,1,1,1,1,1,1,0,
    0,0,1,1,1,1,1,1,0,0,
    0,0,0,1,1,1,1,0,0,0,
    0,0,0,0,1,1,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
  ],
  // Star
  [
    0,0,0,0,2,2,0,0,0,0,
    0,0,0,0,2,2,0,0,0,0,
    0,0,2,2,2,2,2,2,0,0,
    0,2,2,2,2,2,2,2,2,0,
    2,2,2,2,2,2,2,2,2,2,
    0,2,2,2,2,2,2,2,2,0,
    0,0,2,2,2,2,2,2,0,0,
    0,2,2,2,0,0,2,2,2,0,
    2,2,2,0,0,0,0,2,2,2,
    0,0,0,0,0,0,0,0,0,0,
  ],
  // Crown
  [
    0,3,0,0,0,0,0,0,3,0,
    0,3,3,0,0,0,0,3,3,0,
    0,3,3,3,0,0,3,3,3,0,
    0,3,3,3,3,3,3,3,3,0,
    0,3,3,3,3,3,3,3,3,0,
    0,3,3,3,3,3,3,3,3,0,
    0,0,3,3,3,3,3,3,0,0,
    0,0,0,3,3,3,3,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
  ],
  // Diamond
  [
    0,0,0,0,1,2,0,0,0,0,
    0,0,0,0,1,2,0,0,0,0,
    0,0,0,1,1,2,2,0,0,0,
    0,0,1,1,1,2,2,2,0,0,
    0,1,1,1,1,2,2,2,2,0,
    0,3,1,1,1,2,2,2,4,0,
    0,0,3,1,1,2,2,4,0,0,
    0,0,0,3,1,2,4,0,0,0,
    0,0,0,0,3,4,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,
  ],
];

interface Particle {
  id: number;
  x: number;
  y: number;
  hex: string;
}

function levelGrid(level: number): number[] {
  const base = SHAPES[(level - 1) % SHAPES.length];
  if (level <= 4) return [...base];
  // later levels: recolor some cells to add more colors / density
  return base.map((v) => (v === 0 ? 0 : (v + level) % PALETTE.length || 1));
}

export default function PixelBlast({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('pixelblast')!;
  const [level, setLevel] = useState(() => Math.min(getUnlockedLevel('pixelblast'), TOTAL_LEVELS));
  const [grid, setGrid] = useState<number[]>(() => levelGrid(Math.min(getUnlockedLevel('pixelblast'), TOTAL_LEVELS)));
  const [ammo, setAmmo] = useState<Record<number, number>>({ 0: 8, 1: 8, 2: 8, 3: 8 });
  const [particles, setParticles] = useState<Particle[]>([]);
  const [pulse, setPulse] = useState<number | null>(null);
  const { gameOver, endGame, dismissGameOver } = useGame({ gameId: 'pixelblast', gameTitle: meta.title });

  const loadLevel = useCallback((lv: number) => {
    setLevel(lv);
    setGrid(levelGrid(lv));
    setAmmo({ 0: 8, 1: 8, 2: 8, 3: 8 });
    setParticles([]);
    dismissGameOver();
  }, [dismissGameOver]);

  const restart = useCallback(() => {
    loadLevel(level);
    window.dispatchEvent(new CustomEvent('pv:show-ad'));
  }, [level, loadLevel]);

  const blast = (color: number) => {
    if (gameOver) return;
    if ((ammo[color] ?? 0) <= 0) return;
    // find outermost blocks of this color: any block with an empty neighbor edge (or board edge)
    const targets: number[] = [];
    grid.forEach((v, i) => {
      if (v - 1 !== ((color + 1) % 4) && v !== color + 1) {
        // grid values: 1..4 map to palette 0..3
      }
      if (v === color + 1) {
        const r = Math.floor(i / GRID), c = i % GRID;
        const neighbors = [r > 0 ? i - GRID : -1, r < GRID - 1 ? i + GRID : -1, c > 0 ? i - 1 : -1, c < GRID - 1 ? i + 1 : -1];
        const exposed = neighbors.some((n) => n === -1 || grid[n] === 0);
        if (exposed) targets.push(i);
      }
    });
    if (!targets.length) return;

    setAmmo((a) => ({ ...a, [color]: (a[color] ?? 0) - 1 }));
    setPulse(color);
    setTimeout(() => setPulse(null), 200);

    // particle explosion at each blast point
    const parts: Particle[] = [];
    targets.slice(0, 6).forEach((i) => {
      const r = Math.floor(i / GRID), c = i % GRID;
      for (let k = 0; k < 4; k++) {
        parts.push({
          id: Math.random(),
          x: (c / GRID) * 100 + Math.random() * 8 - 4,
          y: (r / GRID) * 100 + Math.random() * 8 - 4,
          hex: PALETTE[color].hex,
        });
      }
    });
    setParticles((p) => [...p, ...parts]);
    setTimeout(() => setParticles((p) => p.filter((x) => !parts.includes(x))), 500);

    const next = [...grid];
    targets.forEach((i) => (next[i] = 0));
    setGrid(next);

    if (next.every((v) => v === 0)) {
      const isLast = level >= TOTAL_LEVELS;
      setUnlockedLevel('pixelblast', level + 1);
      endGame({
        title: isLast ? 'All Levels Complete!' : `Level ${level} Cleared!`,
        subtitle: isLast ? 'Every pixel picture blasted to bits!' : `Picture destroyed! Level ${level + 1} unlocked!`,
        won: true,
      });
    }
  };

  const remaining = grid.filter((v) => v !== 0).length;

  useEffect(() => {
    if (remaining === 0) return;
  }, [remaining]);

  return (
    <GameShell
      title={`${meta.title} — Level ${level}/${TOTAL_LEVELS}`}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
            Pixels left <span className="ml-1 font-bold text-cyan-400">{remaining}</span>
          </div>
          <div className="text-xs text-slate-500">Blast outer layers first</div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="no-select relative mx-auto aspect-square max-w-sm overflow-hidden rounded-xl border border-slate-700 bg-slate-900/70 p-2">
          <div className="grid h-full w-full gap-0.5" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }}>
            {grid.map((v, i) => (
              <div
                key={i}
                className="aspect-square rounded-[2px]"
                style={{ background: v ? PALETTE[v - 1].hex : 'transparent' }}
              />
            ))}
          </div>
          {particles.map((p) => (
            <span
              key={p.id}
              className="animate-burst pointer-events-none absolute h-2 w-2 rounded-full"
              style={{ left: `${p.x}%`, top: `${p.y}%`, background: p.hex }}
            />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {PALETTE.map((col, i) => (
            <button
              key={col.name}
              onClick={() => blast(i)}
              disabled={(ammo[i] ?? 0) <= 0}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 py-3 transition active:scale-90 disabled:opacity-40 ${
                pulse === i ? 'scale-110' : ''
              }`}
              style={{ borderColor: col.hex, background: `${col.hex}22` }}
            >
              <span className="h-6 w-6 rounded-full" style={{ background: col.hex }} />
              <span className="text-xs font-bold text-slate-200">×{ammo[i] ?? 0}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          Tap a cannon to blast all exposed pixels of its color. Run out of ammo and you can't clear the picture!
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
