# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal, now **17 playable games** in one React SPA (vite-react).
- Classic 10: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Golden batch 1: Cube Tap, Tap Away, Color Sort, Fruit Slice (match-3 with combos and fruit-collection goals).
- Golden batch 2: Pixel Blast (voxel-blasting cannon, 10 levels), Screw Mania (screw-plate unscrewing, gravity, 10 levels), Block Escape (6×6 sliding puzzle, 10 levels).
- Audience: casual puzzle players, primarily mobile; desktop supported.
- Monetization: real ads via **Adsterra** — banner slots, interstitial overlay, Social Bar, popunder (user-supplied snippets).
- Deployment target: static hosts (works out of the box, including subdirectory hosting).
- **Audio system:** per-game-group music styles — action (140 BPM cyberpunk/phonk), arcade (125 BPM trap/synthwave), chill (95 BPM lo-fi). Bass-boosted Web Audio compressor/limiter. Master volume slider (default 90%) in every game top bar with Music/SFX toggles. Optional MP3 overrides `public/music/{action,arcade,chill}.mp3` fallback to synth beats. Music pauses during interstitial, resumes on skip; audio prefs persist to localStorage.

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy ("Play Now", "Back to Arcade", "Combo ×3!").
- User prefers **one unified visual style across all 17 games** — rejected the earlier "golden" two-tier distinction between classic and newer game cards.
- Emojis as icons on classic cards; level badges retained on newer cards.

## Visual design & UX direction

- Dark UI; homepage is a game card grid. **All 17 cards now share a unified design (user-requested):** dark slate background `#12151e`, subtle border; hover/focus lights border bright cyan (`#00d2ff` / `#06b6d4`).
- Unified CTA: "PLAY NOW" button on all cards — default dark charcoal with white text; on card hover turns bright cyan with dark bold text (matches Math Sprint hover state). Golden card overrides removed.
- The 7 newer cards keep a live "LEVEL n" pill badge (from saved progress).
- Consistent per-game top bar: "Back to Arcade" + Restart + Music/SFX toggles + gold volume slider.
- Touch-first: swipes, big tap targets, long-press/right-click flagging; smooth animations; blocked-action feedback via shake/bump.
- PWA: installable, offline-capable; "Install app" banner; relative asset paths for subfolder hosting.
- Interstitial pattern: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill turning gold, `#111116` modal on blurred backdrop, `#08080c` ad container (min-height 250px).

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry + shell components; per-game ad banner slots. Build + typecheck verified with all 17 games registered.
- **Homepage card unification done in the shared Card component** — single styling path for all 17 games; level-badge logic and saved-progress reading untouched.
- Music style mapped centrally in game registry (game ID → style), applied at game mount — avoids editing 17 individual game files.
- Interstitial is a React component matching Adsterra snippet look; global `showPuzzleAd()` (via `pv-ad.js`) triggered by win/game-over, level completion, Restart, Next Level across golden games.
- Banner wiring: user's 300×250 Adsterra iframe banner in every slot; shared `atOptions` global, each placement in its own isolated iframe so multiple slots work independently.
- Level progress persistence per golden game in localStorage; homepage badges read live from it.
- Supabase global high-score leaderboard; lazy/background-safe client init — app renders even if Supabase unavailable.
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`.
- Audio engine uses Web Audio with bass-boost compressor/limiter chain; MP3 override checked at runtime per style; chill style randomizes marimba arpeggio per bar.

## Open questions & assumptions

- Audio unverified by ear — loudness/balance per style and per game needs user listening test on mobile.
- Presence of `public/music/*.mp3` override files not yet confirmed; fallback path assumed working.
- Difficulty curves/touch feel of golden games unverified on a real device.
- Ad revenue/performance of the four Adsterra channels unconfirmed; isolated-iframe banner placements untested in production.
- Leaderboard needs two Supabase public env vars on host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics unconfirmed.
- Golden games have fixed level counts (8–10 each); no level editor/generator; extensibility undecided.
- Fruit Slice per-level targets, Pixel Blast ammo budgets, Screw Mania plate layouts hand-tuned; balance untested.
- User may want unified styling applied to in-game chrome (top bars, modals) next — currently only homepage cards are unified; gold accents remain in top-bar volume slider and interstitial badges.