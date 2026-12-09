# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal, now **17 playable games** in one React SPA (vite-react).
- Classic 10: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Golden batch 1 (user-requested): Cube Tap (isometric arrow-block slide-out, 3D toggle), Tap Away (straight + L-turn arrows, 5 lives), Color Sort (tube pour, Undo, Extra Tube), Fruit Slice (match-3, combos, fruit-collection goals).
- **Golden batch 2 (latest):** Pixel Blast (pixel-art picture of colored voxels top, color-coded cannon pods with ammo below; tapping a matching cannon blasts exposed pixels with particle explosions; 10 levels), Screw Mania (overlapping acrylic plates pinned by colored screws; color boxes + 5 spare holes; last-screw plates drop with gravity physics; 10 levels), Block Escape (Klotski/Unblock Me sliding puzzle, 6×6 grid, right-wall exit gate, per-block arrow controls, move counter; 10 levels).
- Audience: casual puzzle players, primarily mobile; desktop supported.
- Monetization: real ads via **Adsterra** — banner slots, interstitial overlay, Social Bar, popunder (user-supplied snippets).
- Deployment target: static hosts (works out of the box, including subdirectory hosting).

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy ("Play Now", "Back to Arcade", "Combo ×3!").
- Emojis as icons on classic cards; golden "PLAY" buttons + border glow on all 7 new-game cards.

## Visual design & UX direction

- Dark UI; homepage is a game card grid. **All 7 newer games share a distinct card style**: golden glow border, live "Level n" badge (from saved progress), golden PLAY button; classic 10 keep original style.
- Consistent per-game top bar: "Back to Arcade" + Restart.
- Touch-first: swipes, big tap targets, long-press/right-click flagging; smooth animations (slide, pour, gravity drop, particle blasts); blocked-action feedback via shake/bump.
- PWA: installable, offline-capable; "Install app" banner; relative asset paths for subfolder hosting.
- Interstitial pattern shared by all games: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill turning gold, `#111116` modal on blurred backdrop, `#08080c` ad container (min-height 250px) with loading placeholder.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry + shell components; per-game ad banner slots. Build + typecheck verified with all 17 games registered.
- **Interstitial is a React component** matching Adsterra snippet look; global `showPuzzleAd()` (via `pv-ad.js`) triggered by win/game-over, level completion, Restart, and Next Level clicks across all golden games.
- **Banner wiring:** user's 300×250 Adsterra iframe banner (key `31c11b6a...`, bauval.org) in every slot; shared `atOptions` global with each placement in its own **isolated iframe** so multiple slots work independently.
- **Level progress persistence:** unlocked-level progress per golden game in **localStorage**; homepage badges read live from it.
- Supabase global high-score leaderboard; lazy/background-safe client init — app renders even if Supabase unavailable.
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`.
- New batch 2 mechanics use typed shared data (e.g. flat `number[]` shape arrays for pixel art); Pixel Blast strips only *exposed* pixels (layer-by-layer constraint); Block Escape uses per-block arrow controls on a 6×6 grid.

## Open questions & assumptions

- Difficulty curves/touch feel of all 7 golden games unverified on a real device (user told to tap through).
- Ad revenue/performance of the four Adsterra channels unconfirmed; isolated-iframe banner placements untested in production.
- Leaderboard needs two Supabase public env vars on host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics unconfirmed.
- Golden games have fixed level counts (8–10 each) — no level editor/generator; extensibility undecided.
- Fruit Slice per-level targets and Pixel Blast ammo budgets / Screw Mania plate layouts are hand-tuned; balance untested.