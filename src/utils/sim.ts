import type { DraftSquadResult, LineupSlotValue, MatchEvent, SimMatchResult } from '../types';

function pickScorer(slots: LineupSlotValue[]): string {
  const fwds = slots.filter((s) => s.position === 'FWD');
  const mfs = slots.filter((s) => s.position === 'MF');
  const defs = slots.filter((s) => s.position === 'CB' || s.position === 'LB' || s.position === 'RB');
  const roll = Math.random();
  const pool =
    roll < 0.62 && fwds.length > 0
      ? fwds
      : roll < 0.9 && mfs.length > 0
      ? mfs
      : defs.length > 0
      ? defs
      : slots;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return picked?.name || 'Forward';
}

/** Pure match sim: lineups in, scoreline + events out */
export function simulateMatch(
  teamAIndex: number,
  slotsA: LineupSlotValue[],
  eloA: number,
  teamBIndex: number,
  slotsB: LineupSlotValue[],
  eloB: number
): SimMatchResult {
  const diff = (eloA - eloB) / 140;
  const lambdaA = Math.max(0.55, Math.min(3.4, 1.45 + diff * 0.75));
  const lambdaB = Math.max(0.55, Math.min(3.4, 1.45 - diff * 0.75));

  const sampleGoals = (lambda: number): number => {
    let l = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > l && k < 6);
    return k - 1;
  };

  const scoreA = sampleGoals(lambdaA);
  const scoreB = sampleGoals(lambdaB);

  const events: MatchEvent[] = [];
  for (let i = 0; i < scoreA; i++) {
    events.push({
      minute: Math.floor(Math.random() * 88) + 2,
      teamIndex: teamAIndex,
      scorer: pickScorer(slotsA),
      detail: 'Goal',
    });
  }
  for (let i = 0; i < scoreB; i++) {
    events.push({
      minute: Math.floor(Math.random() * 88) + 2,
      teamIndex: teamBIndex,
      scorer: pickScorer(slotsB),
      detail: 'Goal',
    });
  }
  events.sort((a, b) => a.minute - b.minute);

  return { teamAIndex, teamBIndex, scoreA, scoreB, events };
}

export function runDraftTournament(
  members: { name: string; slots: LineupSlotValue[] }[],
  eloMap: Record<string, number>
): {
  standings: DraftSquadResult[];
  matches: SimMatchResult[];
  paperWinnerIndex: number;
  simWinnerIndex: number;
} {
  const results: DraftSquadResult[] = members.map((m, idx) => {
    const totalElo = m.slots.reduce((sum, s) => sum + (s.playerId ? eloMap[s.playerId] ?? s.elo ?? 1600 : s.elo ?? 1600), 0);
    const avgElo = Math.round(totalElo / Math.max(1, m.slots.length));
    return {
      memberIndex: idx,
      memberName: m.name,
      avgElo,
      totalElo,
      points: 0,
      gf: 0,
      ga: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      slots: m.slots,
    };
  });

  const matches: SimMatchResult[] = [];
  for (let i = 0; i < results.length; i++) {
    for (let j = i + 1; j < results.length; j++) {
      const sim = simulateMatch(
        i,
        results[i].slots,
        results[i].avgElo,
        j,
        results[j].slots,
        results[j].avgElo
      );
      matches.push(sim);

      results[i].gf += sim.scoreA;
      results[i].ga += sim.scoreB;
      results[j].gf += sim.scoreB;
      results[j].ga += sim.scoreA;

      if (sim.scoreA > sim.scoreB) {
        results[i].points += 3;
        results[i].wins += 1;
        results[j].losses += 1;
      } else if (sim.scoreB > sim.scoreA) {
        results[j].points += 3;
        results[j].wins += 1;
        results[i].losses += 1;
      } else {
        results[i].points += 1;
        results[j].points += 1;
        results[i].draws += 1;
        results[j].draws += 1;
      }
    }
  }

  const byPaper = [...results].sort((a, b) => b.avgElo - a.avgElo);
  const bySim = [...results].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdDiff = (b.gf - b.ga) - (a.gf - a.ga);
    if (gdDiff !== 0) return gdDiff;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return b.avgElo - a.avgElo;
  });

  return {
    standings: bySim,
    matches,
    paperWinnerIndex: byPaper[0].memberIndex,
    simWinnerIndex: bySim[0].memberIndex,
  };
}
