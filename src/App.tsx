import { useEffect, useRef, useState } from 'react';
import { Home, CalendarDays, Swords, Layers, ClipboardList, Trophy, X } from 'lucide-react';
import type { DailyProgress, NavTab, PersonalStats, Player } from './types';
import type { EloVoteOutcome } from './utils/elo';
import {
  loadDailyProgress,
  loadEloMap,
  loadPersonalStats,
  loadVoteHistory,
  saveDailyProgress,
  saveEloMap,
  savePersonalStats,
  saveVoteHistory,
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
  const [stats, setStats] = useState<PersonalStats>(loadPersonalStats);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(loadDailyProgress);
  const [eloMap, setEloMap] = useState<Record<string, number>>(loadEloMap);
  const [voteHistory, setVoteHistory] = useState<Record<string, [number, number]>>(loadVoteHistory);

  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const feedbackDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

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

  const handleRecordDuelVote = (
    playerA: Player,
    playerB: Player,
    outcome: EloVoteOutcome,
    picked: 'A' | 'B'
  ) => {
    const winnerId = picked === 'A' ? playerA.id : playerB.id;
    const loserId = picked === 'A' ? playerB.id : playerA.id;
    const nextElo = {
      ...eloMap,
      [winnerId]: outcome.winnerNewElo,
      [loserId]: outcome.loserNewElo,
    };
    setEloMap(nextElo);
    saveEloMap(nextElo);

    const pairKey = [playerA.id, playerB.id].sort().join('__');
    const [vFirst, vSecond] = voteHistory[pairKey] ?? [0, 0];
    const pickedFirst = winnerId < loserId;
    const nextVotes: Record<string, [number, number]> = {
      ...voteHistory,
      [pairKey]: [vFirst + (pickedFirst ? 1 : 0), vSecond + (pickedFirst ? 0 : 1)],
    };
    setVoteHistory(nextVotes);
    saveVoteHistory(nextVotes);

    const nextStreak = outcome.pickedMajority ? stats.duelStreak + 1 : 0;
    updateStats({
      ...stats,
      duelsVoted: stats.duelsVoted + 1,
      duelStreak: nextStreak,
      duelBestStreak: Math.max(stats.duelBestStreak, nextStreak),
    });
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
                className={`desktop-nav-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => navigate(id)}
                aria-current={activeTab === id ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="trophy-btn"
              onClick={() => setLeaderboardOpen(true)}
              aria-label="Open Personal Leaderboard"
            >
              <Trophy size={16} color="#F59E0B" aria-hidden="true" />
              <span className="mono-font">{stats.duelBestStreak + stats.top10Streak}</span>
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
            eloMap={eloMap}
            voteHistory={voteHistory}
            onRecordDuelVote={handleRecordDuelVote}
            onNavigate={navigate}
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
            eloMap={eloMap}
            voteHistory={voteHistory}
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
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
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

      {/* Personal Leaderboard Slide-Over Drawer */}
      <PersonalLeaderboardDialog
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        stats={stats}
        eloMap={eloMap}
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderBottom: '1px solid var(--border-card)' }}>
          <h2 id="feedback-modal-title" className="display-font" style={{ margin: 0, fontSize: '1.35rem' }}>
            Feedback &amp; Partnerships
          </h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem' }}
            onClick={() => setFeedbackOpen(false)}
            aria-label="Close Feedback Modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
          {feedbackSent ? (
            <div className="mh-card" style={{ borderColor: '#22C55E', textAlign: 'center' }}>
              <div className="display-font" style={{ fontSize: '1.3rem', color: '#22C55E' }}>
                Note Logged!
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Backend submission endpoint will connect here next.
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
              <button type="submit" className="btn-primary">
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
