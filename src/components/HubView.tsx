import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { PlayerRatingRecord } from '../../shared/elo.ts';
import { QOTD_PUZZLE, TOP10_PUZZLE } from '../data/daily';
import { PLAYERS } from '../data/players';
import type { DailyProgress, NavTab, PersonalStats, Player } from '../types';
import type { EloVoteOutcome } from '../utils/elo';
import { ThisOrThatView } from './ThisOrThatView';

const PLAYERS_BY_ID: Record<string, Player> = Object.fromEntries(PLAYERS.map((p) => [p.id, p]));

/** Optional subtle presenter line; keep empty until an active sponsor is booked. */
const MATCHDAY_PRESENTER = '';

interface HubViewProps {
  dailyProgress: DailyProgress;
  stats: PersonalStats;
  ratingsMap: Record<string, PlayerRatingRecord>;
  voteHistory: Record<string, [number, number]>;
  onRecordDuelVote: (
    playerA: Player,
    playerB: Player,
    optimisticOutcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ) => Promise<EloVoteOutcome> | EloVoteOutcome;
  onNavigate: (tab: NavTab, dailySubTab?: 'top10' | 'qotd') => void;
  onOpenLeaderboard: () => void;
}

export function HubView({
  dailyProgress,
  stats,
  ratingsMap,
  voteHistory,
  onRecordDuelVote,
  onNavigate,
  onOpenLeaderboard,
}: HubViewProps) {
  const top10State = dailyProgress.top10?.puzzleId === TOP10_PUZZLE.id ? dailyProgress.top10 : undefined;
  const qotdState = dailyProgress.qotd?.puzzleId === QOTD_PUZZLE.id ? dailyProgress.qotd : undefined;

  return (
    <div style={{ display: 'grid', gap: '2.25rem' }}>
      {/* Front-Page Editorial Masthead */}
      <section className="frontpage-masthead" aria-label="Matchday front page">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.55rem', flexWrap: 'wrap' }}>
            <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>
              [MATCHDAY · {TOP10_PUZZLE.id}]
            </span>
            {MATCHDAY_PRESENTER && (
              <span className="mono-label">SUPPORTED BY {MATCHDAY_PRESENTER}</span>
            )}
          </div>
          <h1 className="serif-font" style={{ margin: 0, fontSize: 'clamp(2.4rem, 5.5vw, 3.65rem)' }}>
            Playable from <span className="serif-italic">kickoff.</span>
          </h1>
        </div>

        <div className="frontpage-stats">
          <div>
            <div className="serif-font" style={{ fontSize: '1.85rem' }}>{stats.top10Streak}</div>
            <div className="mono-label" style={{ fontSize: '0.64rem' }}>TOP-10 STREAK</div>
          </div>
          <div>
            <div className="serif-font" style={{ fontSize: '1.85rem' }}>{stats.qotdStreak}</div>
            <div className="mono-label" style={{ fontSize: '0.64rem' }}>QOTD STREAK</div>
          </div>
          <div>
            <div className="serif-font" style={{ fontSize: '1.85rem', color: 'var(--gold-amber)' }}>
              {stats.duelsVoted}
            </div>
            <div className="mono-label" style={{ fontSize: '0.64rem' }}>DUELS VOTED</div>
          </div>
        </div>
      </section>

      {/* Above the Fold: Live Playable This-or-That Duel (0 Clicks to Play) */}
      <section className="frontpage-stage" aria-label="Live playable duel">
        <ThisOrThatView
          ratingsMap={ratingsMap}
          voteHistory={voteHistory}
          onRecordVote={onRecordDuelVote}
          stats={stats}
          embedded
          onOpenLeaderboard={onOpenLeaderboard}
        />
      </section>

      {/* Live Global Elo Leaderboard Preview (Visible Right on the Hub) */}
      <section className="editorial-spread-section" aria-labelledby="hub-elo-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <h2 id="hub-elo-heading" className="mono-label" style={{ margin: 0, color: 'var(--text-primary)' }}>
            GLOBAL ELO LEADERBOARD · LIVE TOP 8
          </h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ minBlockSize: '34px', padding: '0.25rem 0.85rem', fontSize: '0.8rem' }}
            onClick={onOpenLeaderboard}
          >
            All {Object.keys(ratingsMap).length || 114} Players <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>

        <div className="leaderboard-ledger">
          {Object.entries(ratingsMap)
            .map(([id, rec]) => {
              const player = PLAYERS_BY_ID[id];
              return player ? { ...player, ...rec } : null;
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .sort((a, b) => b.elo - a.elo)
            .slice(0, 8)
            .map((p, idx) => (
              <div key={p.id} className="leaderboard-row">
                <span className="mono-font" style={{ fontSize: '0.84rem', color: idx < 3 ? '#FFD60A' : 'var(--text-muted)', fontWeight: 700 }}>
                  #{idx + 1}
                </span>
                <div style={{ minInlineSize: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
                <span className="mono-font" style={{ fontSize: '0.94rem', fontWeight: 700, color: idx < 3 ? '#FFD60A' : 'var(--text-primary)' }}>
                  {p.elo}
                </span>
              </div>
            ))}
        </div>
      </section>

      {/* Newspaper Spread 1: Daily Games (Open Columns, Zero Boxes, Visible Together) */}
      <section className="editorial-spread-section" aria-labelledby="daily-spread-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 id="daily-spread-heading" className="mono-label" style={{ margin: 0, color: 'var(--text-primary)' }}>
            DAILY SLATE · REFRESHES AT MIDNIGHT
          </h2>
          <span className="mono-label">2 GAMES</span>
        </div>

        <div className="spread-pair">
          {/* Top-10 Column */}
          <button
            type="button"
            className="spread-col"
            onClick={() => onNavigate('daily', 'top10')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.4rem' }}>
              <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>01 · TOP-10 LIST</span>
              <span className={`broadcast-pill ${top10State?.finished ? 'win' : 'accent'}`}>
                {top10State?.finished ? (
                  <><CheckCircle2 size={12} aria-hidden="true" /> {top10State.foundRanks.length}/10</>
                ) : top10State ? (
                  `${top10State.foundRanks.length}/10 live`
                ) : (
                  '3 lives'
                )}
              </span>
            </div>

            <div>
              <div className="spread-col-title">{TOP10_PUZZLE.title}</div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)', maxInlineSize: '46ch' }}>
                {TOP10_PUZZLE.subtitle}
              </p>
            </div>

            <div style={{ width: '100%', display: 'grid', gap: '0.65rem' }}>
              <div className="top10-progress-track" aria-hidden="true">
                <div
                  className="top10-progress-fill"
                  style={{ width: `${Math.round(((top10State?.foundRanks.length ?? 0) / 10) * 100)}%` }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono-label" style={{ fontSize: '0.68rem' }}>STREAK {stats.top10Streak}</span>
                <span className="spread-cta">
                  {top10State?.finished ? 'View result' : 'Play Top-10'} <ArrowRight size={15} aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* QOTD Column */}
          <button
            type="button"
            className="spread-col"
            onClick={() => onNavigate('daily', 'qotd')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.4rem' }}>
              <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>02 · QUESTION OF THE DAY</span>
              <span className={`broadcast-pill ${qotdState?.finished ? (qotdState.won ? 'win' : 'red') : 'accent'}`}>
                {qotdState?.finished
                  ? qotdState.won
                    ? `${qotdState.hintsRevealed} hints`
                    : 'Missed'
                  : '3 hints'}
              </span>
            </div>

            <div>
              <div className="spread-col-title">
                Question of the <span className="serif-italic">Day</span>
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.9rem', color: 'var(--text-primary)', maxInlineSize: '46ch' }}>
                &ldquo;{QOTD_PUZZLE.question}&rdquo;
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>LEAGUE · CLUB · NATION</span>
              <span className="spread-cta">
                {qotdState?.finished ? 'View answer' : 'Answer QOTD'} <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Newspaper Spread 2: Group & Utility Modes (Visible Together) */}
      <section className="editorial-spread-section" aria-labelledby="tools-spread-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 id="tools-spread-heading" className="mono-label" style={{ margin: 0, color: 'var(--text-primary)' }}>
            BUILD &amp; PASS-AND-PLAY · ANYTIME
          </h2>
          <span className="mono-label">UNLIMITED</span>
        </div>

        <div className="spread-pair">
          {/* Blind Draft Builder Column */}
          <button
            type="button"
            className="spread-col"
            onClick={() => onNavigate('draft')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.4rem' }}>
              <span className="mono-label">03 · PASS &amp; PLAY</span>
              <span className="broadcast-pill">One device</span>
            </div>

            <div>
              <div className="spread-col-title">
                Blind <span className="serif-italic">Draft</span> Builder
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)', maxInlineSize: '46ch' }}>
                Pick n friends and a shared formation, load the position pot, and flip face-down cards to settle the winner.
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>
                GK · CB · LB · RB · MF · FWD
              </span>
              <span className="spread-cta">
                Create a Draft <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </button>

          {/* Lineup Builder Column */}
          <button
            type="button"
            className="spread-col"
            onClick={() => onNavigate('lineup')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.4rem' }}>
              <span className="mono-label">04 · SQUAD TOOL</span>
              <span className="broadcast-pill">PNG + link</span>
            </div>

            <div>
              <div className="spread-col-title">
                Lineup <span className="serif-italic">Builder</span>
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)', maxInlineSize: '46ch' }}>
                Build an XI with database or custom names, export a clean pitch card, or share a tweak link before kickoff.
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>
                {stats.lineupsExported} EXPORTED
              </span>
              <span className="spread-cta">
                Build an XI <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
