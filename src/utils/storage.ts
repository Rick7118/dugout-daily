import { PLAYERS } from '../data/players';
import type { DailyProgress, PersonalStats } from '../types';

const KEYS = {
  STATS: 'mh_personal_stats_v1',
  DAILY: 'mh_daily_progress_v1',
  ELO: 'mh_global_elo_v1',
  VOTES: 'mh_duel_votes_v1',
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
  duelStreak: 0,
  duelBestStreak: 0,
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

export function loadEloMap(): Record<string, number> {
  const baseline: Record<string, number> = {};
  for (const p of PLAYERS) baseline[p.id] = p.baseElo;
  return { ...baseline, ...safeRead<Record<string, number>>(KEYS.ELO, {}) };
}

export function saveEloMap(eloMap: Record<string, number>): void {
  safeWrite(KEYS.ELO, eloMap);
}

export function loadVoteHistory(): Record<string, [number, number]> {
  return safeRead<Record<string, [number, number]>>(KEYS.VOTES, {});
}

export function saveVoteHistory(votes: Record<string, [number, number]>): void {
  safeWrite(KEYS.VOTES, votes);
}
