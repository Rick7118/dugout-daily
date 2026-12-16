import { useEffect, useMemo, useRef, useState } from 'react';
import { Home, CalendarDays, Swords, Layers, ClipboardList, Trophy, X } from 'lucide-react';
import type { GlobalEloSnapshot, PlayerRatingRecord } from '../shared/elo.ts';
import type { DailyProgress, NavTab, PersonalStats, Player } from './types';
import type { EloVoteOutcome } from './utils/elo';
import {
  getOrCreateClientId,
  loadDailyProgress,
  loadPersonalStats,
  loadRatingsMap,
  loadVoteHistory,
  saveDailyProgress,
  savePersonalStats,
  saveRatingsMap,
  saveVoteHistory,
  toEloMap,
} from './utils/storage';
import { PersonalLeaderboardDialog } from './components/PersonalLeaderboardDialog';
import { HubView } from './components/HubView';
import { MegaFooter } from './components/MegaFooter';
import { DailyView } from './components/DailyView';
import { ThisOrThatView } from './components/ThisOrThatView';
import { DraftBuilderView } from './components/DraftBuilderView';
import { LineupBuilderView } from './components/LineupBuilderView';

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof Home }[] = [
  { id: 'hub', label: 'Hub', Icon: Home },
  { id: 'daily', label: 'Daily', Icon: CalendarDays },
  { id: 'duels', label: 'Duels', Icon: Swords },
  { id: 'draft', label: 'Draft', Icon: Layers },
  { id: 'lineup', label: 'Lineup', Icon: ClipboardList },
];

export function App() {
  const initialParams = new URLSearchParams(window.location.search);
  const sharedXi = initialParams.get('xi');

  const [activeTab, setActiveTab] = useState<NavTab>(sharedXi ? 'lineup' : 'hub');
  const [dailySubTab, setDailySubTab] = useState<'top10' | 'qotd'>('top10');
  const [duelSubTab, setDuelSubTab] = useState<'duel' | 'leaderboard'>('duel');

  const [stats, setStats] = useState<PersonalStats>(loadPersonalStats);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(loadDailyProgress);
  const [ratingsMap, setRatingsMap] = useState<Record<string, PlayerRatingRecord>>(loadRatingsMap);
  const [voteHistory, setVoteHistory] = useState<Record<string, [number, number]>>(loadVoteHistory);
  const [totalGlobalVotes, setTotalGlobalVotes] = useState<number>(0);

  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const feedbackDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const clientIdRef = useRef<string>(getOrCreateClientId());

  const eloMap = useMemo(() => toEloMap(ratingsMap), [ratingsMap]);

  // Hydrate global Elo ratings from Vercel / Dev API on mount
  useEffect(() => {
    let active = true;
    fetch('/api/elo', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<GlobalEloSnapshot>) : null))
      .then((data) => {
        if (!active || !data?.ratings) return;
        setRatingsMap((prev) => {
          const merged = { ...prev, ...data.ratings };
          saveRatingsMap(merged);
          return merged;
        });
        if (data.pairVotes) {
          setVoteHistory(data.pairVotes);
          saveVoteHistory(data.pairVotes);
        }
        if (typeof data.totalVotes === 'number') {
          setTotalGlobalVotes(data.totalVotes);
        }
      })
      .catch(() => {
        // Offline / static fallback uses cached ratings
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const dialog = feedbackDialogRef.current;
    if (!dialog) return;
    if (feedbackOpen && !dialog.open) dialog.showModal();
    else if (!feedbackOpen && dialog.open) dialog.close();
  }, [feedbackOpen]);

  const updateStats = (next: PersonalStats) => {
    setStats(next);
    savePersonalStats(next);
  };

  const updateDailyProgress = (next: DailyProgress) => {
    setDailyProgress(next);
    saveDailyProgress(next);
  };

  const handleRecordDuelVote = async (
    playerA: Player,
    playerB: Player,
    optimisticOutcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ): Promise<EloVoteOutcome> => {
    const winner = picked === 'A' ? playerA : playerB;
    const loser = picked === 'A' ? playerB : playerA;

    // Increment personal vote count right away
    updateStats({
      ...stats,
      duelsVoted: stats.duelsVoted + 1,
    });

    try {
      const resp = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          winnerId: winner.id,
          loserId: loser.id,
          clientId: clientIdRef.current,
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          ratings: Record<string, PlayerRatingRecord>;
          pairVotes: Record<string, [number, number]>;
          totalVotes: number;
          outcome: {
            winnerNewElo: number;
            loserNewElo: number;
            deltaWinner: number;
            deltaLoser: number;
            crowdPctWinner: number;
            crowdPctLoser: number;
          };
        };
        setRatingsMap(data.ratings);
        saveRatingsMap(data.ratings);
        setVoteHistory(data.pairVotes);
        saveVoteHistory(data.pairVotes);
        setTotalGlobalVotes(data.totalVotes);

        return {
          winnerNewElo: data.outcome.winnerNewElo,
          loserNewElo: data.outcome.loserNewElo,
          deltaWinner: data.outcome.deltaWinner,
          deltaLoser: data.outcome.deltaLoser,
          crowdPctA: picked === 'A' ? data.outcome.crowdPctWinner : data.outcome.crowdPctLoser,
          crowdPctB: picked === 'B' ? data.outcome.crowdPctWinner : data.outcome.crowdPctLoser,
        };
      }
    } catch {
      // Fallback below if network/API unreachable
    }

    const winnerRec = ratingsMap[winner.id] ?? { elo: winner.baseElo, votes: 0, wins: 0, losses: 0 };
    const loserRec = ratingsMap[loser.id] ?? { elo: loser.baseElo, votes: 0, wins: 0, losses: 0 };
    const nextRatings: Record<string, PlayerRatingRecord> = {
      ...ratingsMap,
      [winner.id]: {
        elo: optimisticOutcome.winnerNewElo,
        votes: winnerRec.votes + 1,
        wins: winnerRec.wins + 1,
        losses: winnerRec.losses,
      },
      [loser.id]: {
        elo: optimisticOutcome.loserNewElo,
        votes: loserRec.votes + 1,
        wins: loserRec.wins,
        losses: loserRec.losses + 1,
      },
    };
    setRatingsMap(nextRatings);
    saveRatingsMap(nextRatings);

    const pairKey = [playerA.id, playerB.id].sort().join('__');
    const [vFirst, vSecond] = voteHistory[pairKey] ?? [0, 0];
    const pickedFirst = winner.id < loser.id;
    const nextVotes: Record<string, [number, number]> = {
      ...voteHistory,
      [pairKey]: [vFirst + (pickedFirst ? 1 : 0), vSecond + (pickedFirst ? 0 : 1)],
    };
    setVoteHistory(nextVotes);
    saveVoteHistory(nextVotes);

    return optimisticOutcome;
  };

  const navigate = (tab: NavTab, sub?: 'top10' | 'qotd') => {
    setActiveTab(tab);
    if (sub) setDailySubTab(sub);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="app-shell">
      {/* Persistent Top Header + Desktop Nav */}
      <header className="top-header">
        <div className="top-header-inner">
          <button type="button" className="brand-btn" onClick={() => navigate('hub')}>
            <span className="brand-crest" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="#F5F5F7" strokeWidth="1.8" />
                <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" stroke="#F5F5F7" strokeWidth="1.5" fill="rgba(255,255,255,0.16)" />
              </svg>
            </span>
            <span>
              <span className="brand-title">Matchday Hub</span>
              <span className="brand-sub">Daily &amp; anytime football</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`desktop-nav-btn ${activeTab === id && !(id === 'duels' && duelSubTab === 'leaderboard') ? 'active' : ''}`}
                onClick={() => {
                  if (id === 'duels') setDuelSubTab('duel');
                  navigate(id);
                }}
                aria-current={activeTab === id ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              className={`desktop-nav-btn ${activeTab === 'duels' && duelSubTab === 'leaderboard' ? 'active' : ''}`}
              onClick={() => {
                setDuelSubTab('leaderboard');
                navigate('duels');
              }}
            >
              <Trophy size={15} aria-hidden="true" />
              <span>Rankings</span>
            </button>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="trophy-btn mobile-only-rankings"
              onClick={() => {
                setDuelSubTab('leaderboard');
                navigate('duels');
              }}
              aria-label="Open Global Elo Leaderboard"
            >
              <Trophy size={15} color="#FFD60A" aria-hidden="true" />
              <span>Rankings</span>
            </button>
            <button
              type="button"
              className="trophy-btn"
              onClick={() => setLeaderboardOpen(true)}
              aria-label="Open Personal Stats"
            >
              <span className="mono-font">{stats.duelsVoted}</span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Stats</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'hub' && (
          <HubView
            dailyProgress={dailyProgress}
            stats={stats}
            ratingsMap={ratingsMap}
            voteHistory={voteHistory}
            onRecordDuelVote={handleRecordDuelVote}
            onNavigate={navigate}
            onOpenLeaderboard={() => {
              setDuelSubTab('leaderboard');
              navigate('duels');
            }}
          />
        )}

        {activeTab === 'daily' && (
          <DailyView
            activeSubTab={dailySubTab}
            onChangeSubTab={setDailySubTab}
            dailyProgress={dailyProgress}
            onUpdateProgress={updateDailyProgress}
            stats={stats}
            onUpdateStats={updateStats}
          />
        )}

        {activeTab === 'duels' && (
          <ThisOrThatView
            ratingsMap={ratingsMap}
            voteHistory={voteHistory}
            totalGlobalVotes={totalGlobalVotes}
            activeSubTab={duelSubTab}
            onChangeSubTab={setDuelSubTab}
            onRecordVote={handleRecordDuelVote}
            stats={stats}
          />
        )}

        {activeTab === 'draft' && (
          <DraftBuilderView
            eloMap={eloMap}
            onDraftCompleted={() =>
              updateStats({ ...stats, draftsCompleted: stats.draftsCompleted + 1 })
            }
          />
        )}

        {activeTab === 'lineup' && (
          <LineupBuilderView
            eloMap={eloMap}
            initialSharedXi={sharedXi}
            onExported={() =>
              updateStats({ ...stats, lineupsExported: stats.lineupsExported + 1 })
            }
          />
        )}
      </main>

      {/* Full-Bleed Illustrated Mega Footer (Hub Only) */}
      {activeTab === 'hub' && (
        <MegaFooter
          onNavigate={navigate}
          onOpenLeaderboard={() => {
            setDuelSubTab('leaderboard');
            navigate('duels');
          }}
          onOpenFeedback={() => {
            setFeedbackSent(false);
            setFeedbackOpen(true);
          }}
        />
      )}

      {/* Persistent Bottom Navigation Bar (Mobile) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => navigate(id)}
            aria-current={activeTab === id ? 'page' : undefined}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Personal Stats & Global Top 5 Drawer */}
      <PersonalLeaderboardDialog
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        stats={stats}
        ratingsMap={ratingsMap}
        totalGlobalVotes={totalGlobalVotes}
        onOpenFullLeaderboard={() => {
          setDuelSubTab('leaderboard');
          navigate('duels');
        }}
      />

      {/* Suggest a Puzzle / Support / Partner Modal */}
      <dialog
        ref={feedbackDialogRef}
        className="mh-dialog mh-modal"
        aria-labelledby="feedback-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setFeedbackOpen(false);
        }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          pressedOutsideRef.current = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        }}
        onPointerUp={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (pressedOutsideRef.current && out) setFeedbackOpen(false);
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderBottom: '1px solid var(--border-hairline)' }}>
          <h2 id="feedback-modal-title" className="display-font" style={{ margin: 0, fontSize: '1.25rem' }}>
            Feedback &amp; Partnerships
          </h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem' }}
            onClick={() => setFeedbackOpen(false)}
            aria-label="Close Feedback Modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
          {feedbackSent ? (
            <div className="mh-card" style={{ borderColor: '#30D158', textAlign: 'center' }}>
              <div className="display-font" style={{ fontSize: '1.2rem', color: '#30D158' }}>
                Note Logged
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Thank you — feedback endpoint will persist notes in the next update.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFeedbackSent(true);
              }}
              style={{ display: 'grid', gap: '0.65rem' }}
            >
              <label htmlFor="fb-type" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Topic
              </label>
              <select id="fb-type" className="mh-input">
                <option>Report a Stat Error</option>
                <option>Suggest a Top-10 / QOTD Puzzle</option>
                <option>Sponsor / Matchday Partnership</option>
              </select>
              <label htmlFor="fb-msg" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Details
              </label>
              <input
                id="fb-msg"
                type="text"
                className="mh-input"
                required
                placeholder="Share a stat source, puzzle idea, or contact..."
              />
              <button type="submit" className="btn-primary btn-blue">
                Send Note
              </button>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}

export default App;
