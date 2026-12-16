export type Position = 'GK' | 'CB' | 'LB' | 'RB' | 'MF' | 'FWD';

export type NavTab = 'hub' | 'daily' | 'duels' | 'draft' | 'lineup';

export interface Player {
  id: string;
  name: string;
  shortName: string;
  aliases: string[];
  position: Position;
  league: string;
  era: 'Active' | 'Legend';
  baseElo: number;
}

export interface FormationSlot {
  id: string;
  position: Position;
  label: string;
  /** Percentage from left (0-100) on vertical pitch */
  x: number;
  /** Percentage from top (0-100) on vertical pitch (FWD near top, GK near bottom) */
  y: number;
}

export interface Formation {
  id: string;
  name: string;
  size: 5 | 7 | 11;
  counts: Record<Position, number>;
  slots: FormationSlot[];
}

export interface Top10Entry {
  rank: number;
  name: string;
  value: string;
  aliases: string[];
}

export interface Top10Puzzle {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  rankBy: string;
  source: string;
  entries: Top10Entry[];
}

export interface QotdHint {
  label: string;
  value: string;
}

export interface QotdPuzzle {
  id: string;
  question: string;
  answer: string;
  aliases: string[];
  hints: QotdHint[];
  source: string;
  note: string;
}

export interface LineupSlotValue {
  slotId: string;
  position: Position;
  label: string;
  x: number;
  y: number;
  name: string;
  playerId?: string;
  elo?: number;
}

export interface MatchEvent {
  minute: number;
  teamIndex: number;
  scorer: string;
  detail: string;
}

export interface SimMatchResult {
  teamAIndex: number;
  teamBIndex: number;
  scoreA: number;
  scoreB: number;
  events: MatchEvent[];
}

export interface DraftSquadResult {
  memberIndex: number;
  memberName: string;
  avgElo: number;
  totalElo: number;
  points: number;
  gf: number;
  ga: number;
  wins: number;
  draws: number;
  losses: number;
  slots: LineupSlotValue[];
}

export interface PersonalStats {
  top10Played: number;
  top10Wins: number;
  top10BestScore: number;
  top10Streak: number;
  top10LastId: string | null;
  qotdPlayed: number;
  qotdWins: number;
  qotdBestHints: number | null;
  qotdStreak: number;
  qotdLastId: string | null;
  duelsVoted: number;
  duelStreak: number;
  duelBestStreak: number;
  draftsCompleted: number;
  lineupsExported: number;
}

export interface DailyProgress {
  top10?: {
    puzzleId: string;
    foundRanks: number[];
    wrongGuesses: string[];
    livesLeft: number;
    finished: boolean;
    won: boolean;
  };
  qotd?: {
    puzzleId: string;
    guesses: string[];
    hintsRevealed: number;
    finished: boolean;
    won: boolean;
  };
}
