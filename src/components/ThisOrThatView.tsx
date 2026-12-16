import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Trophy } from 'lucide-react';
import type { PlayerRatingRecord } from '../../shared/elo.ts';
import { PLAYERS } from '../data/players';
import { POSITION_ORDER } from '../data/formations';
import type { PersonalStats, Player, Position } from '../types';
import { normalizeText } from '../utils/fuzzy';
import { calculateDuelOutcome, type EloVoteOutcome } from '../utils/elo';

interface ThisOrThatViewProps {
  ratingsMap: Record<string, PlayerRatingRecord>;
  voteHistory: Record<string, [number, number]>;
  totalGlobalVotes?: number;
  activeSubTab?: 'duel' | 'leaderboard';
  onChangeSubTab?: (sub: 'duel' | 'leaderboard') => void;
  onRecordVote: (
    playerA: Player,
    playerB: Player,
    optimisticOutcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ) => Promise<EloVoteOutcome> | EloVoteOutcome;
  stats: PersonalStats;
  embedded?: boolean;
  onOpenLeaderboard?: () => void;
}

/**
 * Diverse matchmaking across skill tiers so Elo gains/losses vary meaningfully:
 * - 55% close peers (|diff| <= 140)
 * - 25% cross-tier upset potential (140 < |diff| <= 380)
 * - 20% pure wildcard across any players
 */
function pickDuelPair(
  ratingsMap: Record<string, PlayerRatingRecord>,
  excludeIds: string[] = []
): [Player, Player] {
  const pool = PLAYERS.filter((p) => !excludeIds.includes(p.id));
  const list = pool.length >= 2 ? pool : PLAYERS;
  const first = list[Math.floor(Math.random() * list.length)];
  const firstElo = ratingsMap[first.id]?.elo ?? first.baseElo;

  const others = list.filter((p) => p.id !== first.id);
  const roll = Math.random();

  let candidates: Player[];
  if (roll < 0.55) {
    candidates = others.filter((p) => Math.abs((ratingsMap[p.id]?.elo ?? p.baseElo) - firstElo) <= 140);
  } else if (roll < 0.8) {
    candidates = others.filter((p) => {
      const diff = Math.abs((ratingsMap[p.id]?.elo ?? p.baseElo) - firstElo);
      return diff > 140 && diff <= 380;
    });
  } else {
    candidates = others;
  }

  const finalPool = candidates.length > 0 ? candidates : others;
  const second = finalPool[Math.floor(Math.random() * finalPool.length)];
  return [first, second];
}

export function ThisOrThatView({
  ratingsMap,
  voteHistory,
  totalGlobalVotes = 0,
  activeSubTab = 'duel',
  onChangeSubTab,
  onRecordVote,
  stats,
  embedded = false,
  onOpenLeaderboard,
}: ThisOrThatViewProps) {
  const [pair, setPair] = useState<[Player, Player]>(() => pickDuelPair(ratingsMap));
  const [pairVoteCounts, setPairVoteCounts] = useState<Record<string, number>>({});
  const [lastResult, setLastResult] = useState<{
    picked: 'A' | 'B';
    outcome: EloVoteOutcome;
  } | null>(null);

  // Leaderboard filters
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | 'Active' | 'Legend'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const nextDuel = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setLastResult(null);
    setPair(pickDuelPair(ratingsMap, [pair[0].id, pair[1].id]));
  };

  const handlePick = async (picked: 'A' | 'B') => {
    if (lastResult) return;
    const [playerA, playerB] = pair;
    const pairKey = [playerA.id, playerB.id].sort().join('__');
    const priorCount = pairVoteCounts[pairKey] ?? 0;

    const optimistic = calculateDuelOutcome(playerA, playerB, ratingsMap, voteHistory, picked, priorCount);
    setPairVoteCounts((prev) => ({ ...prev, [pairKey]: priorCount + 1 }));
    setLastResult({ picked, outcome: optimistic });

    const finalOutcome = await onRecordVote(playerA, playerB, optimistic, picked);
    setLastResult({ picked, outcome: finalOutcome });

    advanceTimerRef.current = window.setTimeout(() => {
      setLastResult(null);
      setPair(pickDuelPair(ratingsMap, [playerA.id, playerB.id]));
    }, 1250);
  };

  const rankedPlayers = useMemo(() => {
    const q = normalizeText(searchQuery);
    return [...PLAYERS]
      .map((p) => {
        const rec = ratingsMap[p.id];
        return {
          ...p,
          elo: rec?.elo ?? p.baseElo,
          votes: rec?.votes ?? 0,
          wins: rec?.wins ?? 0,
          losses: rec?.losses ?? 0,
        };
      })
      .sort((a, b) => b.elo - a.elo)
      .map((p, idx) => ({ ...p, globalRank: idx + 1 }))
      .filter((p) => {
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        if (eraFilter !== 'ALL' && p.era !== eraFilter) return false;
        if (!q) return true;
        return (
          normalizeText(p.name).includes(q) ||
          p.aliases.some((a) => normalizeText(a).includes(q))
        );
      });
  }, [ratingsMap, posFilter, eraFilter, searchQuery]);

  const [playerA, playerB] = pair;
  const eloA = ratingsMap[playerA.id]?.elo ?? playerA.baseElo;
  const eloB = ratingsMap[playerB.id]?.elo ?? playerB.baseElo;

  return (
    <div style={{ display: 'grid', gap: embedded ? '0.9rem' : '1.25rem' }}>
      {embedded ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.65rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>
              LIVE GLOBAL ELO · PICK YOUR PREFERENCE
            </span>
            <span className="broadcast-pill mono-font">{stats.duelsVoted} votes</span>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            {onOpenLeaderboard && (
              <button
                type="button"
                className="btn-secondary"
                style={{ minBlockSize: '34px', padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                onClick={onOpenLeaderboard}
              >
                <Trophy size={13} color="#FFD60A" aria-hidden="true" /> Leaderboard
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              style={{ minBlockSize: '34px', padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
              onClick={nextDuel}
            >
              Skip <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.85rem',
            }}
          >
            <div>
              <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>[GLOBAL ELO ENGINE]</span>
              <h1 className="serif-font" style={{ margin: '0.25rem 0 0', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
                This or <span className="serif-italic">That</span>
              </h1>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                No right or wrong answers — every vote shifts the shared global Elo ranking across all users.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="broadcast-pill mono-font">{totalGlobalVotes} global votes</span>
              <span className="broadcast-pill accent mono-font">You: {stats.duelsVoted}</span>
            </div>
          </div>

          {onChangeSubTab && (
            <div className="segmented-control" role="tablist" aria-label="Duels and Leaderboard" style={{ maxInlineSize: '420px' }}>
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'duel'}
                className={`segment-btn ${activeSubTab === 'duel' ? 'active' : ''}`}
                onClick={() => onChangeSubTab('duel')}
              >
                Live Duels
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'leaderboard'}
                className={`segment-btn ${activeSubTab === 'leaderboard' ? 'active' : ''}`}
                onClick={() => onChangeSubTab('leaderboard')}
              >
                Global Leaderboard
              </button>
            </div>
          )}
        </div>
      )}

      {/* Duel Stage */}
      {(embedded || activeSubTab === 'duel') && (
        <>
          <div className="duel-stage">
            {(['A', 'B'] as const).map((side, idx) => {
              const player = side === 'A' ? playerA : playerB;
              const elo = side === 'A' ? eloA : eloB;
              const isPicked = lastResult?.picked === side;
              const pct =
                lastResult === null
                  ? null
                  : side === 'A'
                  ? lastResult.outcome.crowdPctA
                  : lastResult.outcome.crowdPctB;
              const delta =
                lastResult === null
                  ? null
                  : isPicked
                  ? lastResult.outcome.deltaWinner
                  : lastResult.outcome.deltaLoser;

              return (
                <Fragment key={player.id}>
                  {idx === 1 && (
                    <div className="vs-badge" aria-hidden="true">
                      vs
                    </div>
                  )}
                  <button
                    type="button"
                    className={`duel-card ${isPicked ? 'picked-selected' : ''}`}
                    onClick={() => handlePick(side)}
                    disabled={lastResult !== null}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.4rem' }}>
                      <span className="broadcast-pill">{player.position} · {player.era}</span>
                      <span className="mono-font" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                        Elo {elo}
                        {delta !== null && (
                          <span style={{ color: delta >= 0 ? '#30D158' : '#A1A1AA', marginInlineStart: '0.35rem' }}>
                            {delta >= 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>

                    <div>
                      <div className="serif-font" style={{ fontSize: 'clamp(1.85rem, 4vw, 2.75rem)', lineHeight: 1.02 }}>
                        {player.name}
                      </div>
                      <div className="mono-label" style={{ fontSize: '0.72rem', marginTop: '0.38rem' }}>
                        {player.league}
                      </div>
                    </div>

                    {pct !== null ? (
                      <div style={{ width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.32rem' }}>
                          <span className="mono-font" style={{ fontWeight: 600, color: isPicked ? '#60A5FA' : 'var(--text-muted)' }}>
                            {pct}% voted
                          </span>
                          {isPicked && (
                            <span className="mono-label" style={{ fontSize: '0.68rem', color: '#60A5FA' }}>
                              YOUR PICK
                            </span>
                          )}
                        </div>
                        <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                          <div
                            style={{
                              height: '100%',
                              width: `${pct}%`,
                              background: isPicked ? '#0A84FF' : 'rgba(255, 255, 255, 0.35)',
                              transition: 'width 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.82rem', color: '#60A5FA', fontWeight: 500 }}>
                        Tap to vote
                      </div>
                    )}
                  </button>
                </Fragment>
              );
            })}
          </div>

          {!embedded && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-secondary" onClick={nextDuel}>
                Skip duel <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Global Elo Leaderboard Tab */}
      {!embedded && activeSubTab === 'leaderboard' && (
        <section className="mh-card" aria-labelledby="global-lb-heading" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
            <div>
              <h2 id="global-lb-heading" className="serif-font" style={{ margin: 0, fontSize: '1.65rem' }}>
                Global Elo <span className="serif-italic">Rankings</span>
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Dynamic asymmetric Elo updated across all user votes ({PLAYERS.length} players).
              </p>
            </div>
            <div className="segmented-control">
              {(['ALL', 'Active', 'Legend'] as const).map((era) => (
                <button
                  key={era}
                  type="button"
                  className={`segment-btn ${eraFilter === era ? 'active' : ''}`}
                  style={{ minBlockSize: '32px', padding: '0.2rem 0.65rem', fontSize: '0.76rem' }}
                  onClick={() => setEraFilter(era)}
                >
                  {era === 'ALL' ? 'All Eras' : era}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
            <input
              type="search"
              className="mh-input"
              style={{ flex: '1 1 200px', minInlineSize: 0 }}
              placeholder="Search player on leaderboard..."
              aria-label="Search player on global leaderboard"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <div className="segmented-control">
              {(['ALL', ...POSITION_ORDER] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`segment-btn ${posFilter === pos ? 'active' : ''}`}
                  style={{ minBlockSize: '32px', padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
                  onClick={() => setPosFilter(pos)}
                >
                  {pos === 'ALL' ? 'All' : pos}
                </button>
              ))}
            </div>
          </div>

          <div className="leaderboard-ledger">
            {rankedPlayers.map((p) => (
              <div key={p.id} className="leaderboard-row">
                <span className="mono-font" style={{ fontSize: '0.84rem', color: p.globalRank <= 3 ? '#FFD60A' : 'var(--text-muted)', fontWeight: 700 }}>
                  #{p.globalRank}
                </span>
                <div style={{ minInlineSize: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.94rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}
                  </div>
                  <div className="mono-label" style={{ fontSize: '0.66rem' }}>
                    {p.position} · {p.era}
                  </div>
                </div>
                <div className="leaderboard-meta-desktop mono-label" style={{ fontSize: '0.7rem' }}>
                  {p.league}
                </div>
                <div className="leaderboard-meta-desktop mono-font" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {p.wins}W–{p.losses}L
                </div>
                <span className="mono-font" style={{ fontSize: '0.95rem', fontWeight: 700, color: p.globalRank <= 3 ? '#FFD60A' : 'var(--text-primary)' }}>
                  {p.elo}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
