import type { Player } from '../types';

export interface EloVoteOutcome {
  winnerNewElo: number;
  loserNewElo: number;
  deltaWinner: number;
  deltaLoser: number;
  crowdPctA: number;
  crowdPctB: number;
  pickedMajority: boolean;
}

export function calculateDuelOutcome(
  playerA: Player,
  playerB: Player,
  eloMap: Record<string, number>,
  voteHistory: Record<string, [number, number]>,
  picked: 'A' | 'B',
  pairVoteCount: number
): EloVoteOutcome {
  const eloA = eloMap[playerA.id] ?? playerA.baseElo;
  const eloB = eloMap[playerB.id] ?? playerB.baseElo;

  // Expected score for A
  const expectedA = 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
  const expectedB = 1 - expectedA;

  // Spam-dampening: repeat votes on the same pair in a session decay K-factor
  const baseK = 24;
  const k = Math.max(4, Math.round(baseK / (1 + pairVoteCount * 0.75)));

  const winnerIsA = picked === 'A';
  const deltaA = Math.round(k * ((winnerIsA ? 1 : 0) - expectedA));
  const deltaB = Math.round(k * ((winnerIsA ? 0 : 1) - expectedB));

  // Seed virtual crowd baseline from Elo expectation + live user votes
  const pairKey = [playerA.id, playerB.id].sort().join('__');
  const [votesFirst, votesSecond] = voteHistory[pairKey] ?? [0, 0];
  const priorA = Math.round(expectedA * 20);
  const priorB = 20 - priorA;
  const aIsFirst = playerA.id < playerB.id;
  const totalA = priorA + (aIsFirst ? votesFirst : votesSecond) + (winnerIsA ? 1 : 0);
  const totalB = priorB + (aIsFirst ? votesSecond : votesFirst) + (winnerIsA ? 0 : 1);
  const total = totalA + totalB;
  const crowdPctA = Math.round((totalA / total) * 100);
  const crowdPctB = 100 - crowdPctA;

  const pickedMajority = winnerIsA ? crowdPctA >= crowdPctB : crowdPctB >= crowdPctA;

  return {
    winnerNewElo: winnerIsA ? eloA + deltaA : eloB + deltaB,
    loserNewElo: winnerIsA ? eloB + deltaB : eloA + deltaA,
    deltaWinner: winnerIsA ? deltaA : deltaB,
    deltaLoser: winnerIsA ? deltaB : deltaA,
    crowdPctA,
    crowdPctB,
    pickedMajority,
  };
}
