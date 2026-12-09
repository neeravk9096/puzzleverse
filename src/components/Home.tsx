import { GAMES } from '@/games/registry';
import { getUnlockedLevel } from '@/lib/progress';
import { AdsterraBanner, InstallPrompt } from './Shared';

export default function Home({ onPlay }: { onPlay: (id: string) => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="safe-top" />
      <header className="mx-auto w-full max-w-4xl px-4 pb-6 pt-8 text-center sm:pt-12">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-medium text-cyan-300">
          🧩 10 games · Free · No signup
        </div>
        <h1 className="bg-gradient-to-r from-cyan-300 via-sky-400 to-emerald-300 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          PuzzleVerse
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate-400 sm:text-base">
          Your pocket arcade of classic puzzle games. Pick one, beat your best, share the glory.
        </p>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4">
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
          {GAMES.map((game) => (
            <div
              key={game.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg ${
                game.golden
                  ? 'border-amber-500/40 shadow-[0_0_18px_rgba(255,193,7,0.15)] hover:border-amber-400 hover:shadow-amber-900/30'
                  : 'border-slate-800 hover:border-slate-600 hover:shadow-cyan-900/20'
              }`}
            >
              <div className={`relative flex h-20 items-center justify-center bg-gradient-to-br text-4xl sm:h-24 sm:text-5xl ${game.accent}`}>
                <span className="drop-shadow-md transition-transform group-hover:scale-110">{game.emoji}</span>
                {game.hasLevels && (
                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300 ring-1 ring-amber-400/50">
                    Level {getUnlockedLevel(game.id)}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <h3 className="text-sm font-bold sm:text-base">{game.title}</h3>
                <p className="mt-0.5 flex-1 text-xs text-slate-400">{game.desc}</p>
                <button
                  onClick={() => onPlay(game.id)}
                  className={`mt-3 w-full rounded-lg py-2.5 text-sm font-semibold transition active:scale-95 ${
                    game.golden
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-[0_2px_10px_rgba(255,193,7,0.35)] hover:brightness-110'
                      : 'bg-slate-700 text-white group-hover:bg-cyan-500 group-hover:text-slate-950'
                  }`}
                >
                  {game.golden ? 'PLAY' : 'Play Now'}
                </button>
              </div>
            </div>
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
