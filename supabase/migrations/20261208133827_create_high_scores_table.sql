/*
# Create high_scores table for PuzzleVerse leaderboards

1. New Tables
- `high_scores` — one row per saved score
  - `id` (uuid, primary key)
  - `game_id` (text, not null) — which arcade game the score belongs to (e.g. '2048', 'minesweeper')
  - `player_name` (text, not null, default 'Anonymous') — display name entered by the player
  - `score` (integer, not null) — points achieved in that run
  - `created_at` (timestamptz, default now())
  - Index on `game_id` so per-game leaderboards sort quickly.

2. Security
- Enable RLS on `high_scores`.
- No sign-in exists in this app (single-tenant, public arcade), so policies target
  `anon` and `authenticated`: anyone may read scores, and anyone may insert a score.
  Deletes/updates are intentionally not granted — scores are immutable once saved.

3. Grants
- SELECT + INSERT granted to `anon` and `authenticated` so the Data API can reach the table.
- `service_role` grant included for completeness.

4. Notes
- The frontend validates names client-side (max 16 chars) and scores are game-generated,
  not trusted user input beyond the insert itself.
*/

CREATE TABLE IF NOT EXISTS high_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL,
  player_name text NOT NULL DEFAULT 'Anonymous',
  score integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_high_scores_game_score ON high_scores (game_id, score DESC);

ALTER TABLE high_scores ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON high_scores TO anon, authenticated;
GRANT SELECT, INSERT ON high_scores TO service_role;

DROP POLICY IF EXISTS "Anyone can view scores" ON high_scores;
CREATE POLICY "Anyone can view scores"
ON high_scores FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can submit a score" ON high_scores;
CREATE POLICY "Anyone can submit a score"
ON high_scores FOR INSERT
TO anon, authenticated
WITH CHECK (true);
