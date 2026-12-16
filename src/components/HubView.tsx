import { useRef } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { QOTD_PUZZLE, TOP10_PUZZLE } from '../data/daily';
import type { DailyProgress, NavTab, PersonalStats, Player } from '../types';
import type { EloVoteOutcome } from '../utils/elo';
import { ThisOrThatView } from './ThisOrThatView';

/** Optional subtle presenter line; keep empty until an active sponsor is booked. */
const MATCHDAY_PRESENTER = '';

interface HubViewProps {
  dailyProgress: DailyProgress;
  stats: PersonalStats;
  eloMap: Record<string, number>;
  voteHistory: Record<string, [number, number]>;
  onRecordDuelVote: (
    playerA: Player,
    playerB: Player,
    outcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ) => void;
  onNavigate: (tab: NavTab, dailySubTab?: 'top10' | 'qotd') => void;
}

export function HubView({
  dailyProgress,
  stats,
  eloMap,
  voteHistory,
  onRecordDuelVote,
  onNavigate,
}: HubViewProps) {
  const reelRef = useRef<HTMLDivElement>(null);

  const top10State = dailyProgress.top10?.puzzleId === TOP10_PUZZLE.id ? dailyProgress.top10 : undefined;
  const qotdState = dailyProgress.qotd?.puzzleId === QOTD_PUZZLE.id ? dailyProgress.qotd : undefined;

  const scrollReel = (dir: -1 | 1) => {
    const el = reelRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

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
          eloMap={eloMap}
          voteHistory={voteHistory}
          onRecordVote={onRecordDuelVote}
          stats={stats}
          embedded
        />
      </section>

      {/* Horizontal Editorial Spread (Swipe / Scroll Chapters) */}
      <section aria-labelledby="chapters-heading">
        <div className="reel-header">
          <div>
            <h2 id="chapters-heading" className="mono-label" style={{ margin: 0, color: 'var(--text-primary)' }}>
              MORE ON TODAY&apos;S MATCHDAY
            </h2>
          </div>
          <div className="reel-controls">
            <button
              type="button"
              className="reel-arrow-btn"
              onClick={() => scrollReel(-1)}
              aria-label="Scroll chapters left"
            >
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="reel-arrow-btn"
              onClick={() => scrollReel(1)}
              aria-label="Scroll chapters right"
            >
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div ref={reelRef} className="editorial-reel">
          {/* Chapter 01: Daily Top-10 */}
          <button
            type="button"
            className="reel-chapter"
            onClick={() => onNavigate('daily', 'top10')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>01 · DAILY</span>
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
              <div className="reel-chapter-title">{TOP10_PUZZLE.title}</div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                {TOP10_PUZZLE.subtitle}
              </p>
            </div>

            <div style={{ width: '100%', display: 'grid', gap: '0.6rem' }}>
              <div className="top10-progress-track" aria-hidden="true">
                <div
                  className="top10-progress-fill"
                  style={{ width: `${Math.round(((top10State?.foundRanks.length ?? 0) / 10) * 100)}%` }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono-label" style={{ fontSize: '0.68rem' }}>ANY ORDER · STREAK {stats.top10Streak}</span>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  Play <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* Chapter 02: Question of the Day */}
          <button
            type="button"
            className="reel-chapter"
            onClick={() => onNavigate('daily', 'qotd')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>02 · DAILY</span>
              <span className={`broadcast-pill ${qotdState?.finished ? (qotdState.won ? 'win' : 'red') : 'accent'}`}>
                {qotdState?.finished
                  ? qotdState.won
                    ? `${qotdState.hintsRevealed} hints`
                    : 'Missed'
                  : '3 hints'}
              </span>
            </div>

            <div>
              <div className="reel-chapter-title">
                Question of the <span className="serif-italic">Day</span>
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                &ldquo;{QOTD_PUZZLE.question}&rdquo;
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>LEAGUE · CLUB · NATION</span>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                Answer <ArrowRight size={14} aria-hidden="true" />
              </span>
            </div>
          </button>

          {/* Chapter 03: Blind Draft Builder */}
          <button
            type="button"
            className="reel-chapter"
            onClick={() => onNavigate('draft')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="mono-label">03 · PASS &amp; PLAY</span>
              <span className="broadcast-pill">One device</span>
            </div>

            <div>
              <div className="reel-chapter-title">
                Blind <span className="serif-italic">Draft</span> Builder
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Pick n friends and a shared formation, load the pot by position, and flip mystery cards.
              </p>
            </div>

            {/* Minimalist 3-card preview strip */}
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }} aria-hidden="true">
              {['GK', 'MF', 'FWD'].map((pos) => (
                <div
                  key={pos}
                  style={{
                    flex: 1,
                    padding: '0.45rem 0.5rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-hairline)',
                    textAlign: 'center',
                  }}
                >
                  <span className="mono-label" style={{ fontSize: '0.66rem' }}>{pos}</span>
                </div>
              ))}
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>{stats.draftsCompleted} COMPLETED</span>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                Create <ArrowRight size={14} aria-hidden="true" />
              </span>
            </div>
          </button>

          {/* Chapter 04: Lineup Builder */}
          <button
            type="button"
            className="reel-chapter"
            onClick={() => onNavigate('lineup')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="mono-label">04 · UTILITY</span>
              <span className="broadcast-pill">PNG + link</span>
            </div>

            <div>
              <div className="reel-chapter-title">
                Lineup <span className="serif-italic">Builder</span>
              </div>
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Arrange an XI with database or custom names, export a clean pitch card, or share a tweak link.
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono-label" style={{ fontSize: '0.68rem' }}>{stats.lineupsExported} EXPORTED</span>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                Build XI <ArrowRight size={14} aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
