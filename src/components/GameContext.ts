import { useEffect, useState } from 'react';
import { fetchTopScores, saveScore, type HighScoreRow } from '@/lib/supabase';

export interface GameOverInfo {
  title: string;
  subtitle: string;
  /** true when the run was a win — used for score saving + confetti styling */
  won: boolean;
  /** optional score to record for the leaderboard (undefined = don't save) */
  score?: number;
}

export function useGame(opts: {
  gameId: string;
  gameTitle: string;
  /** true when a LOWER number is the better score (e.g. time in seconds) */
  lowerIsBetter?: boolean;
}) {
  const { gameId, gameTitle, lowerIsBetter = false } = opts;
  const [gameOver, setGameOver] = useState<GameOverInfo | null>(null);
  const [leaderboard, setLeaderboard] = useState<HighScoreRow[]>([]);
  const [scoreSaved, setScoreSaved] = useState(false);

  const refreshScores = () => {
    fetchTopScores(gameId).then((rows) => setLeaderboard(rows));
  };

  useEffect(() => {
    refreshScores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  const endGame = (info: Omit<GameOverInfo, 'won'> & { won: boolean }) => {
    setGameOver(info);
    setScoreSaved(false);
    refreshScores();
  };

  const submitScore = async (playerName: string) => {
    if (!gameOver || gameOver.score === undefined) return;
    const ok = await saveScore(gameId, playerName || 'Anonymous', gameOver.score);
    if (ok) {
      setScoreSaved(true);
      refreshScores();
    }
  };

  const bestScore = leaderboard.length
    ? lowerIsBetter
      ? Math.min(...leaderboard.map((r) => r.score))
      : Math.max(...leaderboard.map((r) => r.score))
    : null;

  return { gameOver, endGame, dismissGameOver: () => setGameOver(null), leaderboard, submitScore, scoreSaved, bestScore };
}
