import { useCallback, useEffect, useState } from 'react';
import Home from '@/components/Home';
import { GlobalAdOverlay } from '@/components/Shared';
import { MUSIC_STYLES } from '@/games/registry';
import { setMusicStyle } from '@/lib/audio';
import Game2048 from '@/games/Game2048';
import MemoryMatch from '@/games/MemoryMatch';
import TicTacToe from '@/games/TicTacToe';
import SlidingTile from '@/games/SlidingTile';
import WordleClone from '@/games/WordleClone';
import ConnectFour from '@/games/ConnectFour';
import ColorFlood from '@/games/ColorFlood';
import Minesweeper from '@/games/Minesweeper';
import Sudoku from '@/games/Sudoku';
import MathSprint from '@/games/MathSprint';
import CubeTap from '@/games/CubeTap';
import TapAway from '@/games/TapAway';
import ColorSort from '@/games/ColorSort';
import FruitSlice from '@/games/FruitSlice';
import PixelBlast from '@/games/PixelBlast';
import ScrewMania from '@/games/ScrewMania';
import BlockEscape from '@/games/BlockEscape';

const GAME_COMPONENTS: Record<string, React.ComponentType<{ onBack: () => void }>> = {
  '2048': Game2048,
  memory: MemoryMatch,
  tictactoe: TicTacToe,
  sliding: SlidingTile,
  wordle: WordleClone,
  connect4: ConnectFour,
  flood: ColorFlood,
  minesweeper: Minesweeper,
  sudoku: Sudoku,
  mathsprint: MathSprint,
  cubetap: CubeTap,
  tapaway: TapAway,
  colorsort: ColorSort,
  fruitslice: FruitSlice,
  pixelblast: PixelBlast,
  screwmania: ScrewMania,
  blockescape: BlockEscape,
};

export default function App() {
  const [activeGame, setActiveGame] = useState<string | null>(null);

  const back = useCallback(() => {
    setActiveGame(null);
    window.scrollTo(0, 0);
  }, []);

  const play = useCallback((id: string) => {
    setActiveGame(id);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const onPop = () => setActiveGame(null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = activeGame ? `${activeGame} — PuzzleVerse` : 'PuzzleVerse — Puzzle Arcade';
  }, [activeGame]);

  useEffect(() => {
    // each game gets its own background track style; homepage defaults to arcade
    setMusicStyle(activeGame ? MUSIC_STYLES[activeGame] ?? 'arcade' : 'arcade');
  }, [activeGame]);

  if (activeGame) {
    const Game = GAME_COMPONENTS[activeGame];
    if (Game)
      return (
        <>
          <Game key={activeGame} onBack={back} />
          <GlobalAdOverlay />
        </>
      );
  }
  return (
    <>
      <Home onPlay={play} />
      <GlobalAdOverlay />
    </>
  );
}
