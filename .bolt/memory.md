# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal with 10 playable games in one React SPA.
- Audience: casual puzzle players, primarily on mobile browsers; desktop also supported.
- Games implemented: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Monetization: real ads via **Adsterra** (user-provided snippet); sticky top/bottom banner slots (`id="banner-ad"`) plus an interstitial ad overlay after every win/game-over with 5-second countdown before Skip unlocks.
- Deployment target: static hosts (must work out of the box, including subdirectory hosting).

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy (e.g. "Play Now", "Back to Arcade").
- Emojis used as game icons/identity on cards.

## Visual design & UX direction

- Dark UI theme, clean and modern; homepage is a 10-card game grid (emoji icon, title, description, Play Now button).
- Consistent per-game top bar: "Back to Arcade" + Restart buttons on every game.
- Touch-first interactions: swipe controls (2048), big tap targets, long-press/right-click for flagging mines.
- PWA: installable, offline-capable; "Install app" banner when permitted; PWA assets use relative paths for subfolder hosting.
- Interstitial overlay pattern shared across all games, now restyled to the user's Adsterra snippet: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill that turns gold when ready, `#111116` modal on `rgba(0,0,0,0.85)` blurred backdrop, `#08080c` ad container (min-height 250px) with "Loading recommendation..." placeholder.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry and shell components; per-game ad banner slots inside games.
- Sliding Tile Puzzle generated always-solvable; Sudoku limited to easy 4×4 for scope.
- Supabase powers a global high-score leaderboard: win prompts name entry, saves to shared Top Players across devices.
- **Ad overlay architecture:** rather than pasting the user's raw HTML/script into index.html (would conflict with the existing React interstitial), the overlay was rebuilt as a React component matching the snippet's exact look/behavior. A global `showPuzzleAd()` function (exposed via small `pv-ad.js` included in build output) is callable from anywhere; existing win/game-over flow triggers it automatically. A clearly marked ad container inside the modal awaits the Adsterra banner script.
- **Blank-screen fix (deployed):** Supabase client init is lazy/background-safe — app renders and games work even if Supabase is unavailable (leaderboard just stays empty).
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`, root `div#root` verified.
- All game components build initial state safely on first mount; verified via build + typecheck. Interactive touch feel not yet user-tested on a real device.

## Open questions & assumptions

- Actual Adsterra banner/script code not yet provided; container holds a placeholder until wired in.
- Touch feel and game difficulty levels unverified by the user on a real device.
- Leaderboard requires the two Supabase public env vars set on the deployed host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics not confirmed.
- SPA is single-route in practice; `_redirects` fallback exists for safety if routes are added later.