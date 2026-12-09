import { useMemo, useState } from 'react';
import { Sparkles, Boxes, Brain } from 'lucide-react';
import { GAMES, type GameMeta } from '@/games/registry';
import { getUnlockedLevel } from '@/lib/progress';
import { sfx } from '@/lib/audio';
import { AdsterraBanner, InstallPrompt, AudioControls, useStarCount } from './Shared';

type Filter = 'all' | '3d' | 'brain';

const FILTERS: Array<{ id: Filter; label: string; icon: React.ReactNode }> = [
  { id: 'all', label: 'All Games', icon: <Sparkles size={13} /> },
  { id: '3d', label: 'Trending 3D', icon: <Boxes size={13} /> },
  { id: 'brain', label: 'Brain & Logic', icon: <Brain size={13} /> },
];

function Card({ game, onPlay }: { game: GameMeta; onPlay: (id: string) => void }) {
  const level = game.hasLevels ? getUnlockedLevel(game.id) : null;
  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-slate-900/60 backdrop-blur transition-all duration-200 hover:-translate-y-1 active:scale-[0.98] ${
        game.golden
          ? 'border-amber-400/50 shadow-[0_0_20px_rgba(255,215,0,0.18),inset_0_1px_0_rgba(255,255,255,0.15)] hover:border-amber-300 hover:shadow-[0_0_30px_rgba(255,215,0,0.3),inset_0_1px_0_rgba(255,255,255,0.2)]'
          : 'border-slate-700/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-cyan-400/50 hover:shadow-[0_0_20px_rgba(34,211,238,0.15),inset_0_1px_0_rgba(255,255,255,0.12)]'
      }`}
    >
      <div className={`relative flex h-20 items-center justify-center overflow-hidden bg-gradient-to-br text-4xl sm:h-24 sm:text-5xl ${game.accent}`}>
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
        <span className="relative drop-shadow-lg transition-transform duration-200 group-hover:scale-110 group-active:scale-95">{game.emoji}</span>
        {level !== null && (
          <span className="absolute left-2 top-2 rounded-full border border-amber-300/60 bg-black/60 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 shadow">
            Level {level}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="text-sm font-bold sm:text-base">{game.title}</h3>
        <p className="mt-0.5 flex-1 text-xs text-slate-400">{game.desc}</p>
        <button
          onClick={() => {
            sfx.pop();
            onPlay(game.id);
          }}
          className={`mt-3 w-full rounded-lg py-2.5 text-sm font-black uppercase tracking-wide transition-all duration-150 active:scale-95 ${
            game.golden
              ? 'bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_3px_0_#8a6100,0_6px_16px_rgba(255,193,7,0.4)] hover:brightness-110 active:shadow-[0_1px_0_#8a6100]'
              : 'bg-slate-700 text-white shadow-[0_3px_0_rgba(0,0,0,0.4)] group-hover:bg-cyan-500 group-hover:text-slate-950 group-hover:shadow-[0_3px_0_rgba(0,0,0,0.3)]'
          }`}
        >
          {game.golden ? 'Play' : 'Play Now'}
        </button>
      </div>
    </div>
  );
}

export default function Home({ onPlay }: { onPlay: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const stars = useStarCount();

  const games = useMemo(
    () => (filter === 'all' ? GAMES : GAMES.filter((g) => g.tags?.includes(filter))),
    [filter]
  );

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 animate-pulse rounded-full bg-amber-500/10 blur-3xl" style={{ animationDuration: '7s' }} />
        <div className="absolute -right-24 top-1/3 h-96 w-96 animate-pulse rounded-full bg-violet-600/10 blur-3xl" style={{ animationDuration: '9s' }} />
        <div className="absolute -left-24 bottom-0 h-80 w-80 animate-pulse rounded-full bg-cyan-500/5 blur-3xl" style={{ animationDuration: '11s' }} />
      </div>

      <div className="safe-top" />
      <header className="relative mx-auto w-full max-w-4xl px-4 pb-4 pt-6 text-center sm:pt-9">
        <div className="mx-auto mb-4 flex items-center justify-between">
          <span className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300">
            ⭐ {stars} Levels Cleared
          </span>
          <AudioControls />
        </div>
        <h1
          className="text-4xl font-black tracking-tight sm:text-5xl"
          style={{
            background: 'linear-gradient(180deg, #ffe98a 0%, #ffd700 45%, #b8860b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 2px 8px rgba(255,215,0,0.35))',
          }}
        >
          PuzzleVerse
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Your premium pocket arcade — 17 handcrafted puzzle games.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                sfx.pop();
                setFilter(f.id);
              }}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                filter === f.id
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300 shadow-[0_0_12px_rgba(255,215,0,0.2)]'
                  : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
            >
              {f.icon} {f.label}
            </button>
          ))}
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-4xl flex-1 px-4">
        <InstallPrompt />

        <div id="banner-ad" className="mb-6 w-full rounded-xl border border-slate-800 bg-slate-900/60">
          <div className="flex items-center justify-center px-4 py-3">
            <AdsterraBanner />
          </div>
          <div className="pb-2 text-center">
            <span className="text-[10px] uppercase tracking-widest text-slate-600">Top banner</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {games.map((game) => (
            <Card key={game.id} game={game} onPlay={onPlay} />
          ))}
        </div>

        <div id="banner-ad-bottom" className="mt-6 w-full rounded-xl border border-slate-800 bg-slate-900/60">
          <div className="flex items-center justify-center px-4 py-3">
            <AdsterraBanner />
          </div>
          <div className="pb-2 text-center">
            <span className="text-[10px] uppercase tracking-widest text-slate-600">Bottom banner</span>
          </div>
        </div>

        <p className="py-8 text-center text-xs text-slate-600">
          PuzzleVerse — install it to your home screen for offline play.
        </p>
      </main>
      <div className="safe-bottom" />
    </div>
  );
}
