import {
  computeAsymmetricElo,
  type AsymmetricDuelResult,
  type PlayerRatingRecord,
} from '../../shared/elo.ts';
import type { Player } from '../types';

export interface EloVoteOutcome {
  winnerNewElo: number;
  loserNewElo: number;
  deltaWinner: number;
  deltaLoser: number;
  crowdPctA: number;
  crowdPctB: number;
}

export function calculateDuelOutcome(
  playerA: Player,
  playerB: Player,
  ratingsMap: Record<string, PlayerRatingRecord>,
  voteHistory: Record<string, [number, number]>,
  picked: 'A' | 'B',
  pairVoteCount: number
): EloVoteOutcome {
  const winner = picked === 'A' ? playerA : playerB;
  const loser = picked === 'A' ? playerB : playerA;
  const winnerRec = ratingsMap[winner.id] ?? { elo: winner.baseElo, votes: 0, wins: 0, losses: 0 };
  const loserRec = ratingsMap[loser.id] ?? { elo: loser.baseElo, votes: 0, wins: 0, losses: 0 };

  const pairKey = [playerA.id, playerB.id].sort().join('__');
  const pairVotes = voteHistory[pairKey] ?? [0, 0];

  const res: AsymmetricDuelResult = computeAsymmetricElo(
    winner,
    loser,
    winnerRec,
    loserRec,
    pairVotes,
    pairVoteCount
  );

  return {
    winnerNewElo: res.winnerNewElo,
    loserNewElo: res.loserNewElo,
    deltaWinner: res.deltaWinner,
    deltaLoser: res.deltaLoser,
    crowdPctA: picked === 'A' ? res.crowdPctWinner : res.crowdPctLoser,
    crowdPctB: picked === 'B' ? res.crowdPctWinner : res.crowdPctLoser,
  };
}
