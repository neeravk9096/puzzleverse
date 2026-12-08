import { useEffect, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

const ICONS = ['🌟', '🎈', '🍉', '🚀', '🐬', '🎃', '🎲', '🌵'];

interface Card {
  id: number;
  icon: string;
  flipped: boolean;
  matched: boolean;
}

function deal(): Card[] {
  const deck = [...ICONS, ...ICONS]
    .map((icon, i) => ({ icon, sort: Math.random(), id: i }))
    .sort((a, b) => a.sort - b.sort)
    .map((c, i) => ({ id: i, icon: c.icon, flipped: false, matched: false }));
  return deck;
}

export default function MemoryMatch({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('memory')!;
  const [cards, setCards] = useState<Card[]>(deal);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'memory',
    gameTitle: meta.title,
  });

  const restart = () => {
    setCards(deal());
    setSelected([]);
    setMoves(0);
    setLock(false);
    dismissGameOver();
  };

  const flip = (id: number) => {
    if (lock) return;
    const card = cards[id];
    if (card.flipped || card.matched) return;

    const next = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    setCards(next);
    const sel = [...selected, id];
    setSelected(sel);

    if (sel.length === 2) {
      setMoves((m) => m + 1);
      setLock(true);
      const [a, b] = sel;
      if (next[a].icon === next[b].icon) {
        setTimeout(() => {
          const matched = next.map((c) => (c.id === a || c.id === b ? { ...c, matched: true } : c));
          setCards(matched);
          setSelected([]);
          setLock(false);
          if (matched.every((c) => c.matched)) {
            const score = Math.max(100, 500 - moves * 10);
            endGame({ title: 'You Win!', subtitle: `All pairs found in ${moves + 1} moves. Score: ${score}.`, won: true, score });
          }
        }, 400);
      } else {
        setTimeout(() => {
          setCards((cs) => cs.map((c) => (c.id === a || c.id === b ? { ...c, flipped: false } : c)));
          setSelected([]);
          setLock(false);
        }, 800);
      }
    }
  };

  useEffect(() => {
    if (cards.length && cards.every((c) => c.matched) && moves > 0 && !gameOver) {
      // fallback safety (handled in flip timeout normally)
    }
  }, [cards, moves, gameOver]);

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
            Pairs <span className="font-bold text-emerald-400">{cards.filter((c) => c.matched).length / 2}/8</span>
          </div>
        </div>
      }
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-2 sm:gap-3">
        {cards.map((card) => (
          <button
            key={card.id}
            onClick={() => flip(card.id)}
            className={`flex aspect-square items-center justify-center rounded-xl text-3xl transition-all duration-200 active:scale-95 sm:text-4xl ${
              card.matched
                ? 'bg-emerald-900/50 opacity-60 ring-2 ring-emerald-500'
                : card.flipped
                ? 'bg-slate-700 ring-2 ring-cyan-500'
                : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            <span className={card.flipped || card.matched ? 'animate-flip' : 'opacity-0'}>
              {card.flipped || card.matched ? card.icon : '?'}
            </span>
          </button>
        ))}
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
