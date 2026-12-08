# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal with 10 playable games in one React SPA.
- Audience: casual puzzle players, primarily on mobile browsers; desktop also supported.
- Games implemented: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Monetization scaffolding: sticky top/bottom banner ad slots (`id="banner-ad"`) and an interstitial ad overlay after every win/game-over with a 5-second countdown before Skip unlocks. Ads are placeholders, not real networks.
- Deployment target: static hosts (must work out of the box, including subdirectory hosting).

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy (e.g. "Play Now", "Back to Arcade").
- Emojis used as game icons/identity on cards.

## Visual design & UX direction

- Dark UI theme, clean and modern; homepage is a 10-card game grid (emoji icon, title, description, Play Now button).
- Consistent per-game top bar: "Back to Arcade" + Restart buttons on every game.
- Touch-first interactions: swipe controls (2048), big tap targets, long-press/right-click for flagging mines.
- PWA: installable, offline-capable, app icon; "Install app" banner shown when browser permits; PWA references (icon, manifest, service worker) use relative paths for subfolder hosting.
- Interstitial overlay pattern shared across all games after game end.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry and shell components; per-game ad banner slots inside games.
- Sliding Tile Puzzle generated always-solvable; Sudoku limited to easy 4×4 for scope.
- Supabase powers a global high-score leaderboard: win prompts name entry, saves to shared Top Players across devices.
- **Blank-screen fix (deployed):** Supabase client was created at module load; missing public env vars on the static host crashed before React mounted. Client init is now lazy/background-safe — app renders and games work even if Supabase is unavailable (leaderboard just stays empty).
- Static-host hardening: `base: './'` in vite config (relative JS/CSS asset links), `public/_redirects` with `/* /index.html 200`, root `div#root` in index.html verified against `src/main.tsx` mount.
- All game components reviewed to build initial state safely on first mount (no undefined errors).
- Verified via build + typecheck; interactive touch feel not yet user-tested on a real device.

## Open questions & assumptions

- Touch feel and game difficulty levels unverified by the user on a real device.
- Real ad network integration not yet chosen; slots are placeholders.
- Leaderboard requires the two Supabase public env vars set on the deployed host; offline/degraded behavior for score saving (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics not confirmed.
- SPA is single-route in practice; `_redirects` fallback exists for safety if routes are added later.