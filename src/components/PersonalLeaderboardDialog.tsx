import { useEffect, useRef } from 'react';
import { Trophy, X, Flame, Swords, Layers, ClipboardList } from 'lucide-react';
import { PLAYERS } from '../data/players';
import type { PersonalStats } from '../types';

interface PersonalLeaderboardDialogProps {
  open: boolean;
  onClose: () => void;
  stats: PersonalStats;
  eloMap: Record<string, number>;
}

export function PersonalLeaderboardDialog({
  open,
  onClose,
  stats,
  eloMap,
}: PersonalLeaderboardDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const topEloPlayers = [...PLAYERS]
    .map((p) => ({ ...p, elo: eloMap[p.id] ?? p.baseElo }))
    .sort((a, b) => b.elo - a.elo)
    .slice(0, 5);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      className="mh-dialog mh-drawer"
      aria-labelledby="personal-board-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) onClose();
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.05rem 1.2rem',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trophy size={18} color="#FFD60A" aria-hidden="true" />
          <h2 id="personal-board-title" className="display-font" style={{ margin: 0, fontSize: '1.15rem' }}>
            Personal Leaderboard
          </h2>
        </div>
        <button
          type="button"
          className="btn-secondary"
          style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem' }}
          onClick={onClose}
          aria-label="Close Personal Leaderboard"
          autoFocus
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div style={{ overflowY: 'auto', padding: '1.15rem', display: 'grid', gap: '0.9rem' }}>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Saved locally in this browser. Beat your own streaks and high scores.
        </p>

        {/* Daily Games */}
        <div className="mh-card" style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Flame size={16} color="#0A84FF" aria-hidden="true" />
            <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>Daily Games</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.7rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Top-10 Best</div>
              <div className="mono-font" style={{ fontSize: '1.35rem', fontWeight: 700, color: '#30D158' }}>
                {stats.top10BestScore}/10
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Streak {stats.top10Streak} • {stats.top10Played} played
              </div>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.7rem', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>QOTD Best</div>
              <div className="mono-font" style={{ fontSize: '1.35rem', fontWeight: 700, color: '#38BDF8' }}>
                {stats.qotdBestHints === null ? '—' : `${stats.qotdBestHints} hints`}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Streak {stats.qotdStreak} • {stats.qotdPlayed} played
              </div>
            </div>
          </div>
        </div>

        {/* This-or-That Streak */}
        <div className="mh-card" style={{ padding: '1rem', display: 'grid', gap: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Swords size={16} color="#FFD60A" aria-hidden="true" />
            <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>This-or-That Crowd Streak</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem', borderRadius: '12px' }}>
              <div className="mono-font" style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFD60A' }}>
                {stats.duelStreak}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Current</div>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem', borderRadius: '12px' }}>
              <div className="mono-font" style={{ fontSize: '1.2rem', fontWeight: 700, color: '#30D158' }}>
                {stats.duelBestStreak}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Best</div>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem', borderRadius: '12px' }}>
              <div className="mono-font" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                {stats.duelsVoted}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Votes</div>
            </div>
          </div>
        </div>

        {/* Activity Counts */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem' }}>
          <div className="mh-card" style={{ padding: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Layers size={17} color="#A1A1AA" aria-hidden="true" />
            <div>
              <div className="mono-font" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{stats.draftsCompleted}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Drafts</div>
            </div>
          </div>
          <div className="mh-card" style={{ padding: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ClipboardList size={17} color="#A1A1AA" aria-hidden="true" />
            <div>
              <div className="mono-font" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{stats.lineupsExported}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>XIs exported</div>
            </div>
          </div>
        </div>

        {/* Live Global Elo Top 5 */}
        <div className="mh-card" style={{ padding: '1rem', display: 'grid', gap: '0.55rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>Top 5 Global Elo</span>
            <span className="broadcast-pill">Live</span>
          </div>
          {topEloPlayers.map((p, idx) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.42rem 0.65rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.04)',
                fontSize: '0.86rem',
              }}
            >
              <span>
                <span className="mono-font" style={{ color: 'var(--text-muted)', marginInlineEnd: '0.5rem' }}>
                  {idx + 1}
                </span>
                {p.name}
              </span>
              <span className="mono-font" style={{ color: '#FFD60A', fontWeight: 600 }}>{p.elo}</span>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
