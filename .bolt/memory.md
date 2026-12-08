# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal with 10 playable games in one React SPA.
- Audience: casual puzzle players, primarily on mobile browsers; desktop also supported.
- Games implemented: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Monetization: real ads via **Adsterra** across four channels — banner slots, interstitial overlay, Social Bar, popunder (user-supplied snippets).
- Deployment target: static hosts (must work out of the box, including subdirectory hosting).

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy (e.g. "Play Now", "Back to Arcade").
- Emojis used as game icons/identity on cards.

## Visual design & UX direction

- Dark UI theme, clean and modern; homepage is a 10-card game grid (emoji icon, title, description, Play Now button).
- Consistent per-game top bar: "Back to Arcade" + Restart buttons on every game.
- Touch-first interactions: swipe controls (2048), big tap targets, long-press/right-click for flagging mines.
- PWA: installable, offline-capable; "Install app" banner when permitted; PWA assets use relative paths for subfolder hosting.
- Interstitial overlay pattern shared across all games: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill that turns gold when ready, `#111116` modal on blurred dark backdrop, `#08080c` ad container (min-height 250px) with "Loading recommendation..." placeholder while banners load.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry and shell components; per-game ad banner slots inside games.
- Sliding Tile Puzzle generated always-solvable; Sudoku limited to easy 4×4 for scope.
- Supabase powers a global high-score leaderboard: win prompts name entry, saves to shared Top Players across devices.
- **Ad architecture:** the interstitial is a React component matching the Adsterra snippet's look/behavior; a global `showPuzzleAd()` (exposed via small `pv-ad.js` in build output) is callable from anywhere and triggered by win/game-over flow.
- **Banner wiring (done):** user's 300×250 Adsterra iframe banner (`key: 31c11b6a...`, bauval.org source) is live in every ad slot — interstitial container, homepage top/bottom banners, and top/bottom slots inside all 10 games. Because that banner format uses a shared `atOptions` global (one copy per page), each placement embeds the banner in its own **isolated iframe** so multiple slots work independently.
- **Blank-screen fix (deployed):** Supabase client init is lazy/background-safe — app renders and games work even if Supabase is unavailable (leaderboard just stays empty).
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`, root `div#root` verified.
- All game components build initial state safely on first mount; verified via build + typecheck. Interactive touch feel not yet user-tested on a real device.

## Open questions & assumptions

- Touch feel and game difficulty levels unverified by the user on a real device.
- Actual ad revenue/performance of the four Adsterra channels not yet confirmed; isolated-iframe banner placements untested in production.
- Leaderboard requires the two Supabase public env vars set on the deployed host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics not confirmed.
- SPA is single-route in practice; `_redirects` fallback exists for safety if routes are added later.