import { createInitialSnapshot, type PlayerRatingRecord } from '../../shared/elo.ts';
import type { DailyProgress, PersonalStats } from '../types';

const KEYS = {
  STATS: 'mh_personal_stats_v2',
  DAILY: 'mh_daily_progress_v1',
  RATINGS: 'mh_global_ratings_v2',
  VOTES: 'mh_duel_votes_v2',
  CLIENT_ID: 'mh_client_id_v1',
};

export const DEFAULT_STATS: PersonalStats = {
  top10Played: 0,
  top10Wins: 0,
  top10BestScore: 0,
  top10Streak: 0,
  top10LastId: null,
  qotdPlayed: 0,
  qotdWins: 0,
  qotdBestHints: null,
  qotdStreak: 0,
  qotdLastId: null,
  duelsVoted: 0,
  draftsCompleted: 0,
  lineupsExported: 0,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(KEYS.CLIENT_ID);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `c_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    localStorage.setItem(KEYS.CLIENT_ID, generated);
    return generated;
  } catch {
    return 'anon';
  }
}

export function loadPersonalStats(): PersonalStats {
  return { ...DEFAULT_STATS, ...safeRead<Partial<PersonalStats>>(KEYS.STATS, {}) };
}

export function savePersonalStats(stats: PersonalStats): void {
  safeWrite(KEYS.STATS, stats);
}

export function loadDailyProgress(): DailyProgress {
  return safeRead<DailyProgress>(KEYS.DAILY, {});
}

export function saveDailyProgress(progress: DailyProgress): void {
  safeWrite(KEYS.DAILY, progress);
}

export function loadRatingsMap(): Record<string, PlayerRatingRecord> {
  const baseline = createInitialSnapshot().ratings;
  const cached = safeRead<Record<string, PlayerRatingRecord>>(KEYS.RATINGS, {});
  return { ...baseline, ...cached };
}

export function saveRatingsMap(ratings: Record<string, PlayerRatingRecord>): void {
  safeWrite(KEYS.RATINGS, ratings);
}

export function toEloMap(ratings: Record<string, PlayerRatingRecord>): Record<string, number> {
  const map: Record<string, number> = {};
  for (const [id, rec] of Object.entries(ratings)) {
    map[id] = rec.elo;
  }
  return map;
}

export function loadVoteHistory(): Record<string, [number, number]> {
  return safeRead<Record<string, [number, number]>>(KEYS.VOTES, {});
}

export function saveVoteHistory(votes: Record<string, [number, number]>): void {
  safeWrite(KEYS.VOTES, votes);
}
