import { useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

const ANSWERS = ['planet', 'quartz', 'jigsaw', 'kelp', 'matrix', 'vortex', 'glyph', 'blaze', 'crisp', 'dwell', 'ember', 'flint', 'grasp', 'hover', 'ivory', 'jumbo', 'knack', 'lunar', 'mirth', 'nudge'];
const KEYBOARD = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

const STATE_STYLES = {
  correct: 'bg-emerald-600 border-emerald-600 text-white',
  present: 'bg-amber-500 border-amber-500 text-white',
  absent: 'bg-slate-700 border-slate-700 text-slate-400',
  empty: 'border-slate-700 bg-slate-900 text-slate-100',
  pending: 'border-slate-600 bg-slate-900 text-slate-100',
};

type LetterState = keyof typeof STATE_STYLES;

function evaluate(guess: string, answer: string): LetterState[] {
  const result: LetterState[] = Array(5).fill('absent');
  const pool: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) result[i] = 'correct';
    else pool[answer[i]] = (pool[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] !== 'correct' && pool[guess[i]] > 0) {
      result[i] = 'present';
      pool[guess[i]]--;
    }
  }
  return result;
}

export default function WordleClone({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('wordle')!;
  const [answer, setAnswer] = useState(() => ANSWERS[Math.floor(Math.random() * ANSWERS.length)]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [shake, setShake] = useState(false);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'wordle',
    gameTitle: meta.title,
  });

  const restart = () => {
    setAnswer(ANSWERS[Math.floor(Math.random() * ANSWERS.length)]);
    setGuesses([]);
    setCurrent('');
    dismissGameOver();
  };

  const submit = () => {
    if (current.length !== 5) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }
    const next = [...guesses, current];
    setGuesses(next);
    setCurrent('');
    if (current === answer) {
      const score = Math.max(100, 600 - next.length * 100);
      endGame({ title: 'You Got It!', subtitle: `"${answer}" solved in ${next.length} ${next.length === 1 ? 'guess' : 'guesses'}. Score: ${score}.`, won: true, score });
    } else if (next.length >= 6) {
      endGame({ title: 'Out of Guesses', subtitle: `The word was "${answer}".`, won: false });
    }
  };

  const pressKey = (k: string) => {
    if (gameOver) return;
    if (k === 'enter') submit();
    else if (k === 'back') setCurrent((c) => c.slice(0, -1));
    else if (current.length < 5 && /^[a-z]$/.test(k)) setCurrent((c) => c + k);
  };

  const keyStates: Record<string, LetterState> = {};
  guesses.forEach((g) => {
    const states = evaluate(g, answer);
    g.split('').forEach((ch, i) => {
      const prev = keyStates[ch];
      if (states[i] === 'correct' || prev === undefined || (states[i] === 'present' && prev === 'absent')) {
        keyStates[ch] = states[i];
      }
    });
  });

  const rows = Array.from({ length: 6 }, (_, r) => {
    if (r < guesses.length) return { letters: guesses[r].padEnd(5), states: evaluate(guesses[r], answer), pending: false };
    if (r === guesses.length) return { letters: current.padEnd(5), states: null, pending: true };
    return { letters: '     ', states: null, pending: false };
  });

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="flex items-center justify-center gap-3 text-sm">
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-slate-400">
            Guess <span className="font-bold text-cyan-400">{guesses.length + (gameOver ? 0 : 1)}</span> of 6
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-sm">
        <div className={`space-y-1.5 ${shake ? 'animate-pop-in' : ''}`}>
          {rows.map((row, r) => (
            <div key={r} className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }, (_, c) => {
                const ch = row.letters[c]?.trim() ?? '';
                const state = row.states ? row.states[c] : ch ? 'pending' : 'empty';
                return (
                  <div
                    key={c}
                    className={`flex aspect-square items-center justify-center rounded-lg border-2 text-xl font-bold uppercase ${STATE_STYLES[state]}`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {!gameOver && (
          <div className="mt-5 space-y-1.5">
            {KEYBOARD.map((rowKeys, ri) => (
              <div key={ri} className="flex justify-center gap-1">
                {ri === 2 && (
                  <button onClick={() => pressKey('enter')} className="rounded-lg bg-slate-700 px-2.5 py-3 text-xs font-semibold text-slate-100 active:scale-95 hover:bg-slate-600">
                    ENTER
                  </button>
                )}
                {rowKeys.split('').map((k) => (
                  <button
                    key={k}
                    onClick={() => pressKey(k)}
                    className={`min-w-[8.5%] flex-1 rounded-lg py-3 text-sm font-semibold uppercase transition active:scale-95 ${
                      keyStates[k] === 'correct' ? STATE_STYLES.correct
                      : keyStates[k] === 'present' ? STATE_STYLES.present
                      : keyStates[k] === 'absent' ? STATE_STYLES.absent
                      : 'bg-slate-600 text-slate-100 hover:bg-slate-500'
                    }`}
                  >
                    {k}
                  </button>
                ))}
                {ri === 2 && (
                  <button onClick={() => pressKey('back')} className="rounded-lg bg-slate-700 px-2.5 py-3 text-xs font-semibold text-slate-100 active:scale-95 hover:bg-slate-600">
                    ⌫
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mx-auto mt-6 max-w-md">
          <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
        </div>
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={restart} />}
    </GameShell>
  );
}
