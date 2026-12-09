# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal, now **14 playable games** in one React SPA (vite-react).
- Original 10: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- **New batch (user-requested):** Cube Tap (isometric arrow-block slide-out, 10 levels, 3D view toggle, move counter, bump/shake on blocked), Tap Away (straight + L-turn arrow tiles, 5 lives, 10 levels), Color Sort (tube pour puzzle, Undo, +1 Extra Tube, 10 levels), Fruit Slice (wooden-board match-3, swap, slice animation, combo multipliers, falling refills, fruit-collection goals, 20 moves, 8 levels).
- Audience: casual puzzle players, primarily mobile browsers; desktop also supported.
- Monetization: real ads via **Adsterra** — banner slots, interstitial overlay, Social Bar, popunder (user-supplied snippets).
- Deployment target: static hosts (works out of the box, including subdirectory hosting).

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy ("Play Now", "Back to Arcade", "Combo ×3!").
- Emojis as game icons on cards; dark-luxury/arcade styling for new-game CTAs (golden "PLAY" buttons, golden border glow on new cards).

## Visual design & UX direction

- Dark UI theme; homepage is a game card grid (emoji icon, title, description, Play Now). **New games' 4 cards are visually distinct**: golden glow border, "Level n" badge (live from saved progress), golden PLAY button — classic 10 keep original card style.
- Consistent per-game top bar: "Back to Arcade" + Restart on every game.
- Touch-first: swipe (2048), big tap targets, long-press/right-click mine flagging; smooth slide/pour/launch animations in new games; blocked-action feedback via shake/bump animations.
- PWA: installable, offline-capable; "Install app" banner; relative asset paths for subfolder hosting.
- Interstitial pattern shared across all games: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill turning gold when ready, `#111116` modal on blurred backdrop, `#08080c` ad container (min-height 250px) with "Loading recommendation..." placeholder.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry and shell components; per-game ad banner slots inside games.
- **Interstitial is a React component** matching the Adsterra snippet look; global `showPuzzleAd()` (via `pv-ad.js` in build output) callable anywhere; triggered by win/game-over flow — **now also on new-game level completion, Restart, and Next Level clicks**.
- **Banner wiring:** user's 300×250 Adsterra iframe banner (key `31c11b6a...`, bauval.org) live in every ad slot. Shared `atOptions` global means each placement embeds the banner in its own **isolated iframe** so multiple slots work independently.
- **Level progress persistence (new):** unlocked-level progress per new game stored in **localStorage**; homepage card badges read live from it.
- Supabase global high-score leaderboard; lazy/background-safe client init — app renders even if Supabase unavailable (leaderboard stays empty).
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`.
- Build + typecheck verified after adding the 4 games; all 14 games in registry.

## Open questions & assumptions

- New games' difficulty curves and touch feel unverified on a real device (user was told to tap through).
- Ad revenue/performance of the four Adsterra channels unconfirmed; isolated-iframe banner placements untested in production.
- Leaderboard needs two Supabase public env vars on host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics unconfirmed.
- New games' level counts are fixed (8–10 per game) — no level editor/generator; extensibility undecided.
- Fruit Slice per-level fruit targets and move counts are hand-tuned; balance untested.