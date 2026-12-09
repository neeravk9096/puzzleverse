import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, X, Trophy, ChevronUp, Download, Music, Music2, Volume2, VolumeX, Star } from 'lucide-react';
import { saveScore } from '@/lib/supabase';
import { getUnlockedLevel } from '@/lib/progress';
import { getAudioSettings, subscribeAudio, toggleMusic, toggleSfx, setVolume, setMusicStyle, sfx, type MusicStyle } from '@/lib/audio';
import type { GameOverInfo } from './GameContext';
import type { HighScoreRow } from '@/lib/supabase';

/* ---------------------------------- Ads ---------------------------------- */

const ADSTERRA_BANNER_KEY = '31c11b6ab7abf28387b9fd40420b4c84';
const ADSTERRA_BANNER_SRC = 'https://bauval.org/22/31c11b6ab7abf28387b9fd40420b4c84';

/**
 * Adsterra 300×250 iframe banner. Each instance gets its own isolated frame so
 * multiple placements on one page don't clash over the shared `atOptions` global.
 */
export function AdsterraBanner({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(
      `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:#08080c;overflow:hidden}</style>` +
        `<script>atOptions = { 'key': '${ADSTERRA_BANNER_KEY}', 'format': 'iframe', 'height': 250, 'width': 300, 'params': {} };<\/script>` +
        `<script data-cfasync="false" src="${ADSTERRA_BANNER_SRC}"><\/script></head><body></body></html>`
    );
    doc.close();
    setReady(true);
  }, []);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-lg bg-[#08080c] ${className}`}
      style={{ width: 300, height: 250, maxWidth: '100%' }}
    >
      {!ready && <span className="absolute text-[13px] text-slate-500">Loading recommendation...</span>}
      <iframe
        ref={ref}
        title="Advertisement"
        width={300}
        height={250}
        scrolling="no"
        frameBorder={0}
        className="h-[250px] w-[300px] max-w-full border-0"
      />
    </div>
  );
}

export function BannerAd({ id, label }: { id: string; label: string }) {
  return (
    <div
      id={id}
      role="complementary"
      aria-label="Advertisement slot"
      className="w-full border-y border-slate-800 bg-slate-900/60"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-center px-4 py-3">
        <AdsterraBanner />
      </div>
      <div className="pb-2 text-center">
        <span className="text-[10px] uppercase tracking-widest text-slate-600">{label}</span>
      </div>
    </div>
  );
}

/** Dispatch from anywhere (e.g. after a level completes) to open the global ad overlay. */
export function showPuzzleAd() {
  window.dispatchEvent(new CustomEvent('pv:show-ad'));
}

/* ------------------------------ Audio controls ----------------------------- */

export function AudioControls({ compact = false }: { compact?: boolean }) {
  const [, force] = useState(0);
  useEffect(() => {
    const un = subscribeAudio(() => force((n) => n + 1));
    return () => {
      un();
    };
  }, []);
  const { music, sfx: sfxOn, volume } = getAudioSettings();
  const base = 'flex items-center justify-center rounded-full border transition active:scale-90';
  const size = compact ? 'h-9 w-9' : 'h-10 w-10';
  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => toggleMusic()}
        aria-label={music ? 'Turn music off' : 'Turn music on'}
        title={`Music ${music ? 'On' : 'Off'}`}
        className={`${base} ${size} ${
          music
            ? 'border-amber-400/60 bg-amber-400/10 text-amber-300 shadow-[0_0_10px_rgba(255,215,0,0.25)]'
            : 'border-slate-700 bg-slate-900 text-slate-500'
        }`}
      >
        {music ? <Music2 size={16} /> : <Music size={16} className="opacity-60" />}
      </button>
      <button
        onClick={() => toggleSfx()}
        aria-label={sfxOn ? 'Turn sound effects off' : 'Turn sound effects on'}
        title={`SFX ${sfxOn ? 'On' : 'Off'}`}
        className={`${base} ${size} ${
          sfxOn
            ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
            : 'border-slate-700 bg-slate-900 text-slate-500'
        }`}
      >
        {sfxOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        onChange={(e) => setVolume(parseInt(e.target.value, 10) / 100)}
        aria-label="Master volume"
        title={`Volume ${Math.round(volume * 100)}%`}
        className="h-1.5 w-14 cursor-pointer appearance-none rounded-full bg-slate-700 accent-amber-400 sm:w-20"
        style={{
          background: `linear-gradient(to right, #fbbf24 ${volume * 100}%, #334155 ${volume * 100}%)`,
        }}
      />
    </div>
  );
}

function AdModal({ onSkip, children }: { onSkip: () => void; children: React.ReactNode }) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    // pause background music while the interstitial is open
    window.dispatchEvent(new CustomEvent('pv:ad-open'));
    return () => {
      window.dispatchEvent(new CustomEvent('pv:ad-close'));
    };
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  return (
    <div className="animate-overlay fixed inset-0 z-[999999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-[420px] flex-col gap-3 rounded-xl border border-[#2a2a35] bg-[#111116] p-3.5 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="rounded bg-amber-400/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
            Sponsored Ad
          </span>
          <button
            onClick={onSkip}
            disabled={countdown > 0}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              countdown > 0
                ? 'cursor-not-allowed border-slate-600 bg-slate-800 text-slate-400'
                : 'border-amber-400 bg-amber-400 text-black hover:brightness-110'
            }`}
          >
            {countdown > 0 ? `Skip in ${countdown}s` : 'Skip Ad ✖'}
          </button>
        </div>

        {/* Adsterra 300×250 banner renders inside this container. */}
        <AdsterraBanner />

        {children}
      </div>
    </div>
  );
}

export function InterstitialAd({
  info,
  onSkip,
  onRestart,
}: {
  info: GameOverInfo;
  onSkip: () => void;
  onRestart: () => void;
}) {
  return (
    <AdModal onSkip={onSkip}>
      <div className="text-center">
        <h2 className={`text-xl font-bold ${info.won ? 'text-emerald-400' : 'text-rose-400'}`}>
          {info.title}
        </h2>
        <p className="mt-1 text-sm text-slate-400">{info.subtitle}</p>
      </div>
      <button
        onClick={onRestart}
        className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition active:scale-95 hover:bg-cyan-400"
      >
        <RotateCcw size={18} /> Play Again
      </button>
    </AdModal>
  );
}

/** App-level overlay triggered by showPuzzleAd() — a pure ad with no game text. */
export function GlobalAdOverlay() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('pv:show-ad', handler);
    return () => window.removeEventListener('pv:show-ad', handler);
  }, []);

  if (!open) return null;
  return (
    <AdModal onSkip={() => setOpen(false)}>
      <button
        onClick={() => setOpen(false)}
        className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
      >
        Continue Playing
      </button>
    </AdModal>
  );
}

/* ------------------------------- Star counter ------------------------------ */

/** Reads total levels cleared across all golden games from localStorage. */
export function getTotalStars(): number {
  const ids = ['cubetap', 'tapaway', 'colorsort', 'fruitslice', 'pixelblast', 'screwmania', 'blockescape'];
  return ids.reduce((sum, id) => {
    const lv = getUnlockedLevel(id);
    // a level is "cleared" when the next one is unlocked; cap at the game's level count
    return sum + Math.max(0, Math.min(lv - 1, id === 'fruitslice' ? 8 : 10));
  }, 0);
}

export function useStarCount() {
  const [stars, setStars] = useState(getTotalStars);
  useEffect(() => {
    const update = () => setStars(getTotalStars());
    window.addEventListener('pv:stars-changed', update);
    window.addEventListener('focus', update);
    return () => {
      window.removeEventListener('pv:stars-changed', update);
      window.removeEventListener('focus', update);
    };
  }, []);
  return stars;
}

export function notifyStarsChanged() {
  window.dispatchEvent(new CustomEvent('pv:stars-changed'));
}

/* --------------------------------- Shell --------------------------------- */

export interface GameShellProps {
  title: string;
  emoji: string;
  onBack: () => void;
  onRestart: () => void;
  children: React.ReactNode;
  hud?: React.ReactNode;
  footer?: React.ReactNode;
  /** which background-music style this game plays */
  musicStyle?: MusicStyle;
}

export function GameShell({ title, emoji, onBack, onRestart, children, hud, footer, musicStyle = 'arcade' }: GameShellProps) {
  const stars = useStarCount();
  useEffect(() => {
    setMusicStyle(musicStyle);
  }, [musicStyle]);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="safe-top sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-3">
          <button
            onClick={() => {
              sfx.pop();
              onBack();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800"
          >
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Arcade</span>
            <span className="sm:hidden">Arcade</span>
          </button>
          <h1 className="flex-1 truncate text-center text-base font-bold sm:text-lg">
            {emoji} {title}
          </h1>
          <AudioControls compact />
          <button
            onClick={() => {
              sfx.pop();
              onRestart();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition active:scale-95 hover:bg-slate-800"
          >
            <RotateCcw size={16} /> <span className="hidden sm:inline">Restart</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
        {hud && <div className="mx-auto max-w-4xl px-3 pb-3">{hud}</div>}
        <div className="mx-auto flex max-w-4xl items-center justify-end px-3 pb-2">
          <span className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
            <Star size={11} className="fill-amber-300" /> {stars} cleared
          </span>
        </div>
      </header>

      <BannerAd id="banner-ad-top" label="Top banner" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-4">{children}</main>

      {footer && <div className="mx-auto w-full max-w-4xl px-3 pb-4">{footer}</div>}

      <BannerAd id="banner-ad-bottom" label="Bottom banner" />
      <div className="safe-bottom" />
    </div>
  );
}

/* ------------------------------- Leaderboard ------------------------------ */

export function Leaderboard({
  scores,
  lowerIsBetter = false,
  onSave,
  scoreSaved,
  canSave,
}: {
  scores: HighScoreRow[];
  lowerIsBetter?: boolean;
  onSave?: (name: string) => void;
  scoreSaved?: boolean;
  canSave?: boolean;
}) {
  const [name, setName] = useState('');
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-400">
        <Trophy size={16} /> Top Players
      </h3>
      {canSave && !scoreSaved && onSave && (
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 16))}
            placeholder="Your name"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
          <button
            onClick={() => onSave(name)}
            className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition active:scale-95 hover:bg-amber-400"
          >
            <ChevronUp size={14} /> Save
          </button>
        </div>
      )}
      {scoreSaved && <p className="mt-3 text-sm text-emerald-400">Score saved!</p>}
      {scores.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No scores yet — be the first!</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {scores.map((s, i) => (
            <li key={`${s.created_at}-${i}`} className="flex items-center justify-between rounded-lg bg-slate-800/60 px-3 py-1.5 text-sm">
              <span className="text-slate-300">
                <span className="mr-2 font-semibold text-slate-500">#{i + 1}</span>
                {s.player_name}
              </span>
              <span className="font-bold text-cyan-400">{s.score}</span>
            </li>
          ))}
        </ol>
      )}
      {lowerIsBetter && <p className="mt-2 text-xs text-slate-500">Lower score is better</p>}
    </div>
  );
}

/* ------------------------------ Install hint ------------------------------ */

export function InstallPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      (window as any).__puzzleVerseInstall = e;
      if (!localStorage.getItem('pv-install-dismissed')) setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!visible) return null;

  return (
    <div className="mx-auto mb-6 flex max-w-4xl items-center justify-between gap-3 rounded-xl border border-cyan-800 bg-cyan-950/40 px-4 py-3">
      <p className="text-sm text-cyan-200">Install PuzzleVerse for full-screen play.</p>
      <div className="flex gap-2">
        <button
          onClick={() => {
            const ev = (window as any).__puzzleVerseInstall;
            if (ev) ev.prompt();
            setVisible(false);
          }}
          className="flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
        >
          <Download size={14} /> Install
        </button>
        <button
          onClick={() => {
            localStorage.setItem('pv-install-dismissed', '1');
            setVisible(false);
          }}
          className="rounded-lg px-2 py-1.5 text-slate-400 hover:bg-slate-800"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
