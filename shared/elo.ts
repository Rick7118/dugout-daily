import { PLAYERS, type Player } from './players.ts';

export interface PlayerRatingRecord {
  elo: number;
  votes: number;
  wins: number;
  losses: number;
}

export interface GlobalEloSnapshot {
  ratings: Record<string, PlayerRatingRecord>;
  pairVotes: Record<string, [number, number]>;
  totalVotes: number;
}

export interface AsymmetricDuelResult {
  winnerNewElo: number;
  loserNewElo: number;
  deltaWinner: number;
  deltaLoser: number;
  crowdPctWinner: number;
  crowdPctLoser: number;
}

export function createInitialSnapshot(): GlobalEloSnapshot {
  const ratings: Record<string, PlayerRatingRecord> = {};
  for (const p of PLAYERS) {
    ratings[p.id] = {
      elo: p.baseElo,
      votes: 0,
      wins: 0,
      losses: 0,
    };
  }
  return { ratings, pairVotes: {}, totalVotes: 0 };
}

/**
 * Dynamic provisional K-factor per player:
 * - <15 votes: K=42 (fast placement)
 * - 15..49 votes: K=26 (standard)
 * - 50+ votes: K=16 (stable veteran)
 */
export function getDynamicK(votes: number): number {
  if (votes < 15) return 42;
  if (votes < 50) return 26;
  return 16;
}

function clampElo(val: number): number {
  return Math.max(1000, Math.min(2400, Math.round(val)));
}

/**
 * Asymmetric Elo computation:
 * Winner and loser each use their own dynamic K-factor + upset weighting,
 * so wins and losses do NOT produce identical +/-13 deltas.
 */
export function computeAsymmetricElo(
  winner: Player,
  loser: Player,
  winnerRec: PlayerRatingRecord,
  loserRec: PlayerRatingRecord,
  pairVotesBefore: [number, number],
  spamCountForPair: number
): AsymmetricDuelResult {
  const eloW = winnerRec.elo ?? winner.baseElo;
  const eloL = loserRec.elo ?? loser.baseElo;

  const expectedW = 1 / (1 + Math.pow(10, (eloL - eloW) / 400));
  const expectedL = 1 - expectedW;

  const kW = getDynamicK(winnerRec.votes);
  const kL = getDynamicK(loserRec.votes);

  // Dampen repeated votes from the same client on the exact same pair
  const dampen = Math.max(0.2, 1 / (1 + spamCountForPair * 0.8));

  // Surprise / upset factor (0..1)
  const rawGain = kW * (1 - expectedW) * dampen;
  const rawDrop = kL * expectedL * dampen;

  const deltaWinner = Math.max(2, Math.round(rawGain));
  const deltaLoser = -Math.max(2, Math.round(rawDrop));

  const winnerNewElo = clampElo(eloW + deltaWinner);
  const loserNewElo = clampElo(eloL + deltaLoser);

  // Crowd % blends small Elo prior with real global vote counts
  const wIsFirst = winner.id < loser.id;
  const [votesFirst, votesSecond] = pairVotesBefore;
  const realW = wIsFirst ? votesFirst : votesSecond;
  const realL = wIsFirst ? votesSecond : votesFirst;

  const priorWeight = 6;
  const priorW = expectedW * priorWeight;
  const priorL = expectedL * priorWeight;

  const totalW = priorW + realW + 1;
  const totalL = priorL + realL;
  const crowdPctWinner = Math.max(1, Math.min(99, Math.round((totalW / (totalW + totalL)) * 100)));
  const crowdPctLoser = 100 - crowdPctWinner;

  return {
    winnerNewElo,
    loserNewElo,
    deltaWinner: winnerNewElo - eloW,
    deltaLoser: loserNewElo - eloL,
    crowdPctWinner,
    crowdPctLoser,
  };
}
