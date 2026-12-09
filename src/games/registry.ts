export interface GameMeta {
  id: string;
  title: string;
  emoji: string;
  desc: string;
  accent: string;
  /** renders the golden PLAY button instead of the standard Play Now */
  golden?: boolean;
  /** shows a LEVEL n badge from saved progress */
  hasLevels?: boolean;
  /** '3d' = Trending 3D category, 'brain' = Brain & Logic category */
  tags?: ('3d' | 'brain')[];
}

export const GAMES: GameMeta[] = [
  { id: '2048', title: '2048', emoji: '🔢', desc: 'Slide and merge the numbers', accent: 'from-amber-500 to-orange-600', tags: ['brain'] },
  { id: 'memory', title: 'Memory Match', emoji: '🧠', desc: 'Find every matching pair', accent: 'from-cyan-500 to-blue-600', tags: ['brain'] },
  { id: 'tictactoe', title: 'Tic-Tac-Toe', emoji: '❌', desc: 'Beat the simple AI', accent: 'from-rose-500 to-pink-600' },
  { id: 'sliding', title: 'Sliding Puzzle', emoji: '🧩', desc: 'Order the tiles 1–8', accent: 'from-emerald-500 to-teal-600', tags: ['brain'] },
  { id: 'wordle', title: 'Word Guess', emoji: '🔤', desc: 'Crack the 5-letter word', accent: 'from-lime-500 to-green-600', tags: ['brain'] },
  { id: 'connect4', title: 'Connect Four', emoji: '🔴', desc: 'Drop chips, line up four', accent: 'from-red-500 to-rose-600' },
  { id: 'flood', title: 'Color Flood', emoji: '🌈', desc: 'Fill the board in fewest moves', accent: 'from-fuchsia-500 to-purple-600', tags: ['brain'] },
  { id: 'minesweeper', title: 'Minesweeper', emoji: '💣', desc: 'Clear the 8×8 minefield', accent: 'from-slate-400 to-slate-600', tags: ['brain'] },
  { id: 'sudoku', title: 'Mini Sudoku', emoji: '🍄', desc: 'A friendly 4×4 logic grid', accent: 'from-indigo-400 to-blue-500', tags: ['brain'] },
  { id: 'mathsprint', title: 'Math Sprint', emoji: '⚡', desc: 'Beat the clock with quick math', accent: 'from-yellow-400 to-amber-500', tags: ['brain'] },
  { id: 'cubetap', title: 'Cube Tap', emoji: '🧊', desc: 'Slide arrow blocks off the board', accent: 'from-cyan-400 to-teal-600', golden: true, hasLevels: true, tags: ['3d', 'brain'] },
  { id: 'tapaway', title: 'Tap Away', emoji: ' ➡️', desc: 'Launch every arrow out of the grid', accent: 'from-orange-400 to-red-600', golden: true, hasLevels: true, tags: ['3d'] },
  { id: 'colorsort', title: 'Color Sort', emoji: '🧪', desc: 'Pour liquids until each tube is one color', accent: 'from-sky-400 to-indigo-600', golden: true, hasLevels: true, tags: ['3d', 'brain'] },
  { id: 'fruitslice', title: 'Fruit Slice', emoji: '🍎', desc: 'Match 3 juicy fruits on the cutting board', accent: 'from-rose-400 to-amber-500', golden: true, hasLevels: true, tags: ['3d'] },
  { id: 'pixelblast', title: 'Pixel Blast', emoji: '💥', desc: 'Blast the pixel picture away', accent: 'from-violet-400 to-fuchsia-600', golden: true, hasLevels: true, tags: ['3d'] },
  { id: 'screwmania', title: 'Screw Mania', emoji: '🔧', desc: 'Unscrew the plates, fill the boxes', accent: 'from-teal-400 to-emerald-600', golden: true, hasLevels: true, tags: ['3d', 'brain'] },
  { id: 'blockescape', title: 'Block Escape', emoji: '🚪', desc: 'Slide the main block to the gate', accent: 'from-orange-400 to-amber-600', golden: true, hasLevels: true, tags: ['3d', 'brain'] },
];

export function getGameMeta(id: string) {
  return GAMES.find((g) => g.id === id);
}

/** Background music style per game (see src/lib/audio.ts). */
export const MUSIC_STYLES: Record<string, 'action' | 'arcade' | 'chill'> = {
  // 140 BPM phonk — fast action
  pixelblast: 'action',
  fruitslice: 'action',
  cubetap: 'action',
  tapaway: 'action',
  // 125 BPM synthwave — logic & escape
  blockescape: 'arcade',
  screwmania: 'arcade',
  tictactoe: 'arcade',
  connect4: 'arcade',
  memory: 'arcade',
  minesweeper: 'arcade',
  mathsprint: 'arcade',
  // 95 BPM lo-fi chill — focus / grid puzzles
  colorsort: 'chill',
  '2048': 'chill',
  sliding: 'chill',
  sudoku: 'chill',
  wordle: 'chill',
  flood: 'chill',
};
