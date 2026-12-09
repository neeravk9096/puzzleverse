# Project memory

## Product intent & audience

- **PuzzleVerse** — puzzle arcade web portal, now **17 playable games** in one React SPA (vite-react).
- Classic 10: 2048, Memory Match, Tic-Tac-Toe (vs AI), Sliding Tile Puzzle, Wordle-style word guess, Connect Four (vs AI), Color Flood, Minesweeper (8×8), 4×4 Sudoku, Math Sprint (30s timer).
- Golden batch 1: Cube Tap (isometric arrow-block slide-out, 3D toggle), Tap Away (straight + L-turn arrows, 5 lives), Color Sort (tube pour, Undo, Extra Tube), Fruit Slice (match-3, combos, fruit-collection goals).
- Golden batch 2: Pixel Blast (voxel-blasting cannon, 10 levels), Screw Mania (screw-plate unscrewing with gravity, 10 levels), Block Escape (6×6 sliding puzzle with right-wall exit, 10 levels).
- Audience: casual puzzle players, primarily mobile; desktop supported.
- Monetization: real ads via **Adsterra** — banner slots, interstitial overlay, Social Bar, popunder (user-supplied snippets).
- Deployment target: static hosts (works out of the box, including subdirectory hosting).
- **Audio system:** per-game-group music styles — action (140 BPM cyberpunk/phonk: Pixel Blast, Fruit Slice, Cube Tap, Tap Away), arcade (125 BPM trap/synthwave: Block Escape, Screw Mania, Tic-Tac-Toe, Connect Four, Memory, Minesweeper, Math Sprint), chill (95 BPM lo-fi: Color Sort, 2048, Sliding Puzzle, Sudoku, Word Guess, Color Flood). Bass-boosted Web Audio compressor/limiter (+7 dB low punch, peak clamping for mobile speakers). Master volume slider (default 90%) in every game top bar alongside Music/SFX toggles. Optional MP3 overrides: `public/music/action.mp3|arcade.mp3|chill.mp3` auto-play on loop, falling back to built-in Web Audio synth beats. Music auto-pauses during interstitial, resumes on skip; audio prefs persist to localStorage.

## Brand personality & voice

- Fun, arcade-y, playful but polished; concise UI copy ("Play Now", "Back to Arcade", "Combo ×3!").
- Emojis as icons on classic cards; golden "PLAY" buttons + border glow on all 7 new-game cards.

## Visual design & UX direction

- Dark UI; homepage is a game card grid. All 7 newer games share a distinct card style: golden glow border, live "Level n" badge (from saved progress), golden PLAY button; classic 10 keep original style.
- Consistent per-game top bar: "Back to Arcade" + Restart; now includes Music/SFX toggles and gold volume slider.
- Touch-first: swipes, big tap targets, long-press/right-click flagging; smooth animations; blocked-action feedback via shake/bump.
- PWA: installable, offline-capable; "Install app" banner; relative asset paths for subfolder hosting.
- Interstitial pattern shared by all games: gold (`#ffd700`) "Sponsored Ad" badge, "Skip in 5s" pill turning gold, `#111116` modal on blurred backdrop, `#08080c` ad container (min-height 250px) with loading placeholder.

## Decisions, constraints & rationale

- Vite + React SPA; shared game registry + shell components; per-game ad banner slots. Build + typecheck verified with all 17 games registered.
- **Music style mapped centrally** in game registry (game ID → style), applied at game mount — avoids editing 17 individual game files.
- Interstitial is a React component matching Adsterra snippet look; global `showPuzzleAd()` (via `pv-ad.js`) triggered by win/game-over, level completion, Restart, Next Level across golden games.
- Banner wiring: user's 300×250 Adsterra iframe banner in every slot; shared `atOptions` global, each placement in its own isolated iframe so multiple slots work independently.
- Level progress persistence per golden game in localStorage; homepage badges read live from it.
- Supabase global high-score leaderboard; lazy/background-safe client init — app renders even if Supabase unavailable.
- Static-host hardening: `base: './'`, `public/_redirects` with `/* /index.html 200`.
- Audio engine uses Web Audio with bass-boost compressor/limiter chain; MP3 override path checked at runtime per style; chill style randomizes marimba arpeggio per bar to avoid repetition.

## Open questions & assumptions

- Audio unverified by ear in dev environment — loudness/balance per style and per game needs user listening test on mobile.
- Presence of `public/music/*.mp3` override files not yet confirmed; fallback path assumed working.
- Difficulty curves/touch feel of golden games unverified on a real device.
- Ad revenue/performance of the four Adsterra channels unconfirmed; isolated-iframe banner placements untested in production.
- Leaderboard needs two Supabase public env vars on host; offline/degraded score-saving behavior (queue vs. drop) unresolved.
- Word guess uses a static word list; "daily word" rotation semantics unconfirmed.
- Golden games have fixed level counts (8–10 each); no level editor/generator; extensibility undecided.
- Fruit Slice per-level targets, Pixel Blast ammo budgets, Screw Mania plate layouts hand-tuned; balance untested.