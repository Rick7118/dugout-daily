import { Fragment, useEffect, useRef, useState } from 'react';
import { Flame, ArrowRight, Check, X as XIcon } from 'lucide-react';
import { PLAYERS } from '../data/players';
import type { PersonalStats, Player } from '../types';
import { calculateDuelOutcome, type EloVoteOutcome } from '../utils/elo';

interface ThisOrThatViewProps {
  eloMap: Record<string, number>;
  voteHistory: Record<string, [number, number]>;
  onRecordVote: (
    playerA: Player,
    playerB: Player,
    outcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ) => void;
  stats: PersonalStats;
  embedded?: boolean;
}

function pickDuelPair(eloMap: Record<string, number>, excludeIds: string[] = []): [Player, Player] {
  const pool = PLAYERS.filter((p) => !excludeIds.includes(p.id));
  const list = pool.length >= 2 ? pool : PLAYERS;
  const first = list[Math.floor(Math.random() * list.length)];

  const closePeers = list.filter(
    (p) =>
      p.id !== first.id &&
      Math.abs((eloMap[p.id] ?? p.baseElo) - (eloMap[first.id] ?? first.baseElo)) <= 130
  );
  const secondPool = closePeers.length > 0 ? closePeers : list.filter((p) => p.id !== first.id);
  const second = secondPool[Math.floor(Math.random() * secondPool.length)];
  return [first, second];
}

export function ThisOrThatView({
  eloMap,
  voteHistory,
  onRecordVote,
  stats,
  embedded = false,
}: ThisOrThatViewProps) {
  const [pair, setPair] = useState<[Player, Player]>(() => pickDuelPair(eloMap));
  const [pairVoteCounts, setPairVoteCounts] = useState<Record<string, number>>({});
  const [lastResult, setLastResult] = useState<{
    picked: 'A' | 'B';
    outcome: EloVoteOutcome;
  } | null>(null);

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
    setPair(pickDuelPair(eloMap, [pair[0].id, pair[1].id]));
  };

  const handlePick = (picked: 'A' | 'B') => {
    if (lastResult) return;
    const [playerA, playerB] = pair;
    const pairKey = [playerA.id, playerB.id].sort().join('__');
    const priorCount = pairVoteCounts[pairKey] ?? 0;

    const outcome = calculateDuelOutcome(playerA, playerB, eloMap, voteHistory, picked, priorCount);
    setPairVoteCounts((prev) => ({ ...prev, [pairKey]: priorCount + 1 }));
    setLastResult({ picked, outcome });
    onRecordVote(playerA, playerB, outcome, picked);

    advanceTimerRef.current = window.setTimeout(() => {
      setLastResult(null);
      setPair(pickDuelPair(eloMap, [playerA.id, playerB.id]));
    }, 1050);
  };

  const [playerA, playerB] = pair;
  const eloA = eloMap[playerA.id] ?? playerA.baseElo;
  const eloB = eloMap[playerB.id] ?? playerB.baseElo;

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
            <span className="mono-label" style={{ color: 'var(--gold-amber)' }}>
              LIVE THIS-OR-THAT · TAP TO VOTE
            </span>
            <span className="broadcast-pill gold">
              <Flame size={12} aria-hidden="true" /> Streak <strong className="mono-font">{stats.duelStreak}</strong>
            </span>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ minBlockSize: '34px', padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
            onClick={nextDuel}
          >
            Skip <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : (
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
            <span className="mono-label" style={{ color: 'var(--gold-amber)' }}>[GLOBAL ELO DUELS]</span>
            <h1 className="serif-font" style={{ margin: '0.25rem 0 0', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
              This or <span className="serif-italic">That</span>
            </h1>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Vote to shift global Elo and keep your agree-with-crowd streak alive.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span className="broadcast-pill gold">
              <Flame size={13} aria-hidden="true" /> Streak <strong className="mono-font">{stats.duelStreak}</strong>
            </span>
            <span className="broadcast-pill">
              Best <strong className="mono-font">{stats.duelBestStreak}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Duel Stage */}
      <div className="duel-stage">
        {(['A', 'B'] as const).map((side, idx) => {
          const player = side === 'A' ? playerA : playerB;
          const elo = side === 'A' ? eloA : eloB;
          const isPicked = lastResult?.picked === side;
          const pct =
            lastResult === null ? null : side === 'A' ? lastResult.outcome.crowdPctA : lastResult.outcome.crowdPctB;
          const delta =
            lastResult === null
              ? null
              : isPicked
              ? lastResult.outcome.deltaWinner
              : lastResult.outcome.deltaLoser;

          const cardClass =
            isPicked && lastResult
              ? lastResult.outcome.pickedMajority
                ? 'duel-card picked-win'
                : 'duel-card picked-loss'
              : 'duel-card';

          return (
            <Fragment key={player.id}>
              {idx === 1 && (
                <div className="vs-badge" aria-hidden="true">
                  vs
                </div>
              )}
              <button
                type="button"
                className={cardClass}
                onClick={() => handlePick(side)}
                disabled={lastResult !== null}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span className="broadcast-pill">{player.position} · {player.era}</span>
                  <span className="mono-font" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    Elo {elo}
                    {delta !== null && (
                      <span style={{ color: delta >= 0 ? '#30D158' : '#FF453A', marginInlineStart: '0.35rem' }}>
                        {delta >= 0 ? `+${delta}` : delta}
                      </span>
                    )}
                  </span>
                </div>

                <div>
                  <div className="serif-font" style={{ fontSize: 'clamp(2rem, 4vw, 2.85rem)', lineHeight: 1.02 }}>
                    {player.name}
                  </div>
                  <div className="mono-label" style={{ fontSize: '0.72rem', marginTop: '0.45rem' }}>
                    {player.league}
                  </div>
                </div>

                {pct !== null ? (
                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                      <span className="mono-font" style={{ fontWeight: 600 }}>
                        {pct}% crowd
                      </span>
                      {isPicked && (
                        <span style={{ fontWeight: 600, color: lastResult.outcome.pickedMajority ? '#30D158' : '#FF453A' }}>
                          {lastResult.outcome.pickedMajority ? (
                            <><Check size={13} aria-hidden="true" /> Crowd pick</>
                          ) : (
                            <><XIcon size={13} aria-hidden="true" /> Upset pick</>
                          )}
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
    </div>
  );
}
