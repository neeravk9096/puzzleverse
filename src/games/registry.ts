export const GAMES = [
  { id: '2048', title: '2048', emoji: '🔢', desc: 'Slide and merge the numbers', accent: 'from-amber-500 to-orange-600' },
  { id: 'memory', title: 'Memory Match', emoji: '🧠', desc: 'Find every matching pair', accent: 'from-cyan-500 to-blue-600' },
  { id: 'tictactoe', title: 'Tic-Tac-Toe', emoji: '❌', desc: 'Beat the simple AI', accent: 'from-rose-500 to-pink-600' },
  { id: 'sliding', title: 'Sliding Puzzle', emoji: '🧩', desc: 'Order the tiles 1–8', accent: 'from-emerald-500 to-teal-600' },
  { id: 'wordle', title: 'Word Guess', emoji: '🔤', desc: 'Crack the 5-letter word', accent: 'from-lime-500 to-green-600' },
  { id: 'connect4', title: 'Connect Four', emoji: '🔴', desc: 'Drop chips, line up four', accent: 'from-red-500 to-rose-600' },
  { id: 'flood', title: 'Color Flood', emoji: '🌈', desc: 'Fill the board in fewest moves', accent: 'from-fuchsia-500 to-purple-600' },
  { id: 'minesweeper', title: 'Minesweeper', emoji: '💣', desc: 'Clear the 8×8 minefield', accent: 'from-slate-400 to-slate-600' },
  { id: 'sudoku', title: 'Mini Sudoku', emoji: '🍄', desc: 'A friendly 4×4 logic grid', accent: 'from-indigo-400 to-blue-500' },
  { id: 'mathsprint', title: 'Math Sprint', emoji: '⚡', desc: 'Beat the clock with quick math', accent: 'from-yellow-400 to-amber-500' },
] as const;

export type GameId = (typeof GAMES)[number]['id'];

export function getGameMeta(id: string) {
  return GAMES.find((g) => g.id === id);
}
