import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Leaderboard, InterstitialAd as Interstitial } from '@/components/Shared';
import { useGame } from '@/components/GameContext';
import { getGameMeta } from './registry';

interface Question {
  text: string;
  answer: number;
  choices: number[];
}

const ROUND_SECONDS = 30;

function makeQuestion(level: number): Question {
  const ops: string[] = level < 3 ? ['+', '-'] : ['+', '-', '×', '/'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = 5 + level * 4;
  let a: number, b: number, answer: number;
  switch (op) {
    case '+':
      a = 1 + Math.floor(Math.random() * max);
      b = 1 + Math.floor(Math.random() * max);
      answer = a + b;
      break;
    case '-':
      a = 1 + Math.floor(Math.random() * max);
      b = 1 + Math.floor(Math.random() * a);
      answer = a - b;
      break;
    case '×':
      a = 2 + Math.floor(Math.random() * (3 + level));
      b = 2 + Math.floor(Math.random() * (2 + level));
      answer = a * b;
      break;
    default: {
      b = 2 + Math.floor(Math.random() * 5);
      answer = 2 + Math.floor(Math.random() * 8);
      a = answer * b;
    }
  }
  const choices = new Set<number>([answer]);
  while (choices.size < 4) {
    const delta = 1 + Math.floor(Math.random() * Math.max(4, Math.floor(answer * 0.3)));
    choices.add(Math.random() < 0.5 ? answer + delta : Math.max(0, answer - delta));
  }
  return {
    text: `${a} ${op} ${b}`,
    answer,
    choices: [...choices].sort(() => Math.random() - 0.5),
  };
}

export default function MathSprint({ onBack }: { onBack: () => void }) {
  const meta = getGameMeta('mathsprint')!;
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const timerRef = useRef<number | null>(null);
  const { gameOver, endGame, dismissGameOver, leaderboard, submitScore, scoreSaved } = useGame({
    gameId: 'mathsprint',
    gameTitle: meta.title,
  });

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = () => {
    setRunning(true);
    setScore(0);
    setStreak(0);
    setTimeLeft(ROUND_SECONDS);
    setQuestion(makeQuestion(1));
    dismissGameOver();
  };

  const restart = () => {
    stopTimer();
    setRunning(false);
    setTimeLeft(ROUND_SECONDS);
    setScore(0);
    setStreak(0);
    setQuestion(null);
    dismissGameOver();
  };

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          stopTimer();
          setRunning(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return stopTimer;
  }, [running]);

  useEffect(() => {
    if (running && timeLeft === 0 && !gameOver) {
      endGame({ title: "Time's Up!", subtitle: `You answered ${score} correct in ${ROUND_SECONDS} seconds.`, won: true, score });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, running]);

  const answer = useCallback(
    (value: number) => {
      if (!question || !running || gameOver) return;
      if (value === question.answer) {
        const newStreak = streak + 1;
        setStreak(newStreak);
        setScore((s) => s + 1);
        setFlash('ok');
        setQuestion(makeQuestion(Math.min(6, Math.floor(newStreak / 3) + 1)));
      } else {
        setStreak(0);
        setFlash('bad');
      }
      setTimeout(() => setFlash(null), 250);
    },
    [question, running, gameOver, streak, score, endGame]
  );

  const barColor = timeLeft > 10 ? 'bg-emerald-500' : timeLeft > 5 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <GameShell
      title={meta.title}
      emoji={meta.emoji}
      onBack={onBack}
      onRestart={restart}
      hud={
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-3 text-sm">
            <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
              Score <span className="ml-1 font-bold text-cyan-400">{score}</span>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5">
              ⏱ <span className={`ml-1 font-bold ${timeLeft <= 5 ? 'text-rose-400' : 'text-emerald-400'}`}>{timeLeft}s</span>
            </div>
            {streak > 1 && (
              <div className="rounded-lg border border-amber-700 bg-amber-950/50 px-4 py-1.5">
                🔥 <span className="ml-1 font-bold text-amber-400">×{streak}</span>
              </div>
            )}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div className={`h-full rounded-full transition-all duration-1000 ${barColor}`} style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }} />
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        {!running && !gameOver ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
            <p className="text-4xl">⚡</p>
            <h2 className="mt-3 text-lg font-bold">Ready to sprint?</h2>
            <p className="mt-2 text-sm text-slate-400">
              Answer as many problems as you can in {ROUND_SECONDS} seconds. Streaks raise the difficulty — and your score.
            </p>
            <button
              onClick={start}
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 px-6 py-4 text-lg font-bold text-slate-950 transition active:scale-95 hover:brightness-110"
            >
              Start Sprint
            </button>
          </div>
        ) : (
          question && (
            <div
              className={`rounded-2xl border p-6 text-center transition-colors ${
                flash === 'ok' ? 'border-emerald-500 bg-emerald-950/30' : flash === 'bad' ? 'border-rose-500 bg-rose-950/30' : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <p data-testid="question" className="text-4xl font-bold tracking-wide">{question.text}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {question.choices.map((c) => (
                  <button
                    key={c}
                    onClick={() => answer(c)}
                    className="rounded-xl bg-slate-700 py-5 text-2xl font-bold text-white transition active:scale-95 hover:bg-slate-600"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <Leaderboard scores={leaderboard} onSave={submitScore} scoreSaved={scoreSaved} canSave={gameOver?.won && gameOver.score !== undefined} />
      </div>

      {gameOver && <Interstitial info={gameOver} onSkip={dismissGameOver} onRestart={start} />}
    </GameShell>
  );
}
