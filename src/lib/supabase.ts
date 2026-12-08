import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Lazy singleton: the app must render (and games must stay playable) even when
// the deployed static host has no Supabase env vars — leaderboards just stay
// empty instead of crashing the whole bundle at import time.
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  if (!client) {
    try {
      client = createClient(supabaseUrl, supabaseAnonKey);
    } catch {
      return null;
    }
  }
  return client;
}

export interface HighScoreRow {
  game_id: string;
  player_name: string;
  score: number;
  created_at: string;
}

export async function saveScore(gameId: string, playerName: string, score: number) {
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db
    .from('high_scores')
    .insert({ game_id: gameId, player_name: playerName, score });
  return !error;
}

export async function fetchTopScores(gameId: string, limit = 5): Promise<HighScoreRow[]> {
  const db = getSupabase();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from('high_scores')
      .select('game_id, player_name, score, created_at')
      .eq('game_id', gameId)
      .order('score', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}
