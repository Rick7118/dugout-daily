import { useState } from 'react';
import { Download, HelpCircle, Check, X as XIcon, Lightbulb } from 'lucide-react';
import { QOTD_PUZZLE, TOP10_PUZZLE } from '../data/daily';
import type { DailyProgress, PersonalStats } from '../types';
import { isFuzzyMatch } from '../utils/fuzzy';
import { downloadBroadcastCardPng } from '../utils/exportPng';

interface DailyViewProps {
  activeSubTab: 'top10' | 'qotd';
  onChangeSubTab: (sub: 'top10' | 'qotd') => void;
  dailyProgress: DailyProgress;
  onUpdateProgress: (next: DailyProgress) => void;
  stats: PersonalStats;
  onUpdateStats: (next: PersonalStats) => void;
}

export function DailyView({
  activeSubTab,
  onChangeSubTab,
  dailyProgress,
  onUpdateProgress,
  stats,
  onUpdateStats,
}: DailyViewProps) {
  const [top10Input, setTop10Input] = useState('');
  const [top10Feedback, setTop10Feedback] = useState<string | null>(null);
  const [qotdInput, setQotdInput] = useState('');
  const [qotdFeedback, setQotdFeedback] = useState<string | null>(null);

  const top10 =
    dailyProgress.top10?.puzzleId === TOP10_PUZZLE.id
      ? dailyProgress.top10
      : {
          puzzleId: TOP10_PUZZLE.id,
          foundRanks: [] as number[],
          wrongGuesses: [] as string[],
          livesLeft: 3,
          finished: false,
          won: false,
        };

  const qotd =
    dailyProgress.qotd?.puzzleId === QOTD_PUZZLE.id
      ? dailyProgress.qotd
      : {
          puzzleId: QOTD_PUZZLE.id,
          guesses: [] as string[],
          hintsRevealed: 0,
          finished: false,
          won: false,
        };

  const handleTop10Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (top10.finished) return;
    const raw = top10Input.trim();
    if (!raw) return;

    const matched = TOP10_PUZZLE.entries.find((entry) =>
      isFuzzyMatch(raw, entry.name, entry.aliases)
    );

    if (matched) {
      if (top10.foundRanks.includes(matched.rank)) {
        setTop10Feedback(`Already found #${matched.rank} (${matched.name}).`);
        setTop10Input('');
        return;
      }
      const nextFound = [...top10.foundRanks, matched.rank];
      const won = nextFound.length === TOP10_PUZZLE.entries.length;
      const nextTop10 = { ...top10, foundRanks: nextFound, finished: won, won };
      onUpdateProgress({ ...dailyProgress, top10: nextTop10 });
      setTop10Feedback(`✓ #${matched.rank} ${matched.name} (${matched.value})`);
      setTop10Input('');

      if (won) {
        const nextStreak = stats.top10LastId === TOP10_PUZZLE.id ? stats.top10Streak : stats.top10Streak + 1;
        onUpdateStats({
          ...stats,
          top10Played: stats.top10Played + 1,
          top10Wins: stats.top10Wins + 1,
          top10BestScore: Math.max(stats.top10BestScore, 10),
          top10Streak: nextStreak,
          top10LastId: TOP10_PUZZLE.id,
        });
      }
    } else {
      if (top10.wrongGuesses.some((w) => w.toLowerCase() === raw.toLowerCase())) {
        setTop10Feedback(`Already missed "${raw}" — try another name.`);
        setTop10Input('');
        return;
      }
      const nextLives = Math.max(0, top10.livesLeft - 1);
      const finished = nextLives === 0;
      const nextTop10 = {
        ...top10,
        wrongGuesses: [...top10.wrongGuesses, raw],
        livesLeft: nextLives,
        finished,
        won: false,
      };
      onUpdateProgress({ ...dailyProgress, top10: nextTop10 });
      setTop10Feedback(
        finished
          ? `✗ "${raw}" is not in the Top 10. Full time!`
          : `✗ "${raw}" is not in the Top 10. ${nextLives} ${nextLives === 1 ? 'life' : 'lives'} left.`
      );
      setTop10Input('');

      if (finished) {
        onUpdateStats({
          ...stats,
          top10Played: stats.top10Played + 1,
          top10BestScore: Math.max(stats.top10BestScore, top10.foundRanks.length),
          top10Streak: 0,
          top10LastId: TOP10_PUZZLE.id,
        });
      }
    }
  };

  const handleQotdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (qotd.finished) return;
    const raw = qotdInput.trim();
    if (!raw) return;

    if (isFuzzyMatch(raw, QOTD_PUZZLE.answer, QOTD_PUZZLE.aliases)) {
      const nextQotd = {
        ...qotd,
        guesses: [...qotd.guesses, raw],
        finished: true,
        won: true,
      };
      onUpdateProgress({ ...dailyProgress, qotd: nextQotd });
      setQotdFeedback(`✓ Correct! ${QOTD_PUZZLE.answer}`);
      setQotdInput('');

      const nextStreak = stats.qotdLastId === QOTD_PUZZLE.id ? stats.qotdStreak : stats.qotdStreak + 1;
      onUpdateStats({
        ...stats,
        qotdPlayed: stats.qotdPlayed + 1,
        qotdWins: stats.qotdWins + 1,
        qotdBestHints:
          stats.qotdBestHints === null
            ? qotd.hintsRevealed
            : Math.min(stats.qotdBestHints, qotd.hintsRevealed),
        qotdStreak: nextStreak,
        qotdLastId: QOTD_PUZZLE.id,
      });
    } else {
      const nextHints = Math.min(QOTD_PUZZLE.hints.length, qotd.hintsRevealed + 1);
      const outOfTries = qotd.hintsRevealed >= QOTD_PUZZLE.hints.length;
      const nextQotd = {
        ...qotd,
        guesses: [...qotd.guesses, raw],
        hintsRevealed: nextHints,
        finished: outOfTries,
        won: false,
      };
      onUpdateProgress({ ...dailyProgress, qotd: nextQotd });
      setQotdFeedback(
        outOfTries
          ? `✗ Full time! Answer: ${QOTD_PUZZLE.answer}`
          : `✗ Not "${raw}" — next hint unlocked.`
      );
      setQotdInput('');

      if (outOfTries) {
        onUpdateStats({
          ...stats,
          qotdPlayed: stats.qotdPlayed + 1,
          qotdStreak: 0,
          qotdLastId: QOTD_PUZZLE.id,
        });
      }
    }
  };

  // Arrange 1-5 on left column, 6-10 on right column
  const orderedTwoCol = [0, 1, 2, 3, 4].flatMap((rowIdx) => [
    TOP10_PUZZLE.entries[rowIdx],
    TOP10_PUZZLE.entries[rowIdx + 5],
  ]);

  const progressPct = Math.round((top10.foundRanks.length / TOP10_PUZZLE.entries.length) * 100);

  return (
    <div style={{ display: 'grid', gap: '1.15rem' }}>
      {/* iOS Segmented Control */}
      <div className="segmented-control" role="tablist" aria-label="Daily games" style={{ maxInlineSize: '400px' }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'top10'}
          className={`segment-btn ${activeSubTab === 'top10' ? 'active' : ''}`}
          onClick={() => onChangeSubTab('top10')}
        >
          Top-10 List {top10.finished ? `(${top10.foundRanks.length}/10)` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'qotd'}
          className={`segment-btn ${activeSubTab === 'qotd' ? 'active' : ''}`}
          onClick={() => onChangeSubTab('qotd')}
        >
          QOTD {qotd.finished ? (qotd.won ? '✓' : '✗') : ''}
        </button>
      </div>

      {activeSubTab === 'top10' ? (
        <section className="mh-card" aria-labelledby="top10-heading" style={{ display: 'grid', gap: '1rem' }}>
          {/* Header + 3 Referee Card Lives */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                <span className="broadcast-pill accent">Any order</span>
                <span className="broadcast-pill win mono-font">{top10.foundRanks.length}/10</span>
              </div>
              <h1 id="top10-heading" className="serif-font" style={{ margin: 0, fontSize: 'clamp(1.75rem, 3.2vw, 2.25rem)' }}>
                {TOP10_PUZZLE.title}
              </h1>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: '0.3rem' }} aria-label={`${top10.livesLeft} of 3 lives remaining`}>
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`ref-card ${idx < top10.livesLeft ? 'live' : 'lost'}`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {top10.livesLeft}/3 cards
              </span>
            </div>
          </div>

          <div className="top10-progress-track" aria-hidden="true">
            <div className="top10-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          {/* Guess Input Pinned Near Top */}
          {!top10.finished && (
            <form onSubmit={handleTop10Submit} style={{ display: 'flex', gap: '0.5rem' }}>
              <label htmlFor="top10-guess" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
                Enter a player name
              </label>
              <input
                id="top10-guess"
                type="text"
                className="mh-input"
                placeholder="Type a player name (e.g. Shearer, Henry)..."
                value={top10Input}
                onChange={(e) => setTop10Input(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                    e.preventDefault();
                  }
                }}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
              />
              <button type="submit" className="btn-primary btn-blue" style={{ flexShrink: 0 }}>
                Guess
              </button>
            </form>
          )}

          {/* Feedback + Wrong Guess Chips */}
          {top10Feedback && (
            <div role="status" style={{ fontSize: '0.85rem', color: top10Feedback.startsWith('✓') ? '#4ADE80' : '#F87171', fontWeight: 500 }}>
              {top10Feedback}
            </div>
          )}

          {top10.wrongGuesses.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Misses:</span>
              {top10.wrongGuesses.map((w) => (
                <span key={w} className="broadcast-pill red" style={{ fontSize: '0.72rem' }}>
                  <XIcon size={11} aria-hidden="true" /> {w}
                </span>
              ))}
            </div>
          )}

          {/* Compact 2-Column Scoreboard (1-5 left, 6-10 right) */}
          <div className="top10-board">
            {orderedTwoCol.map((entry) => {
              const found = top10.foundRanks.includes(entry.rank);
              const showMissed = top10.finished && !found;
              return (
                <div
                  key={entry.rank}
                  className={`top10-slot ${found ? 'found' : showMissed ? 'missed-reveal' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minInlineSize: 0 }}>
                    <span className="mono-font" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {entry.rank}
                    </span>
                    <span
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: found || showMissed ? 600 : 400,
                        color: found || showMissed ? 'var(--text-primary)' : 'var(--text-subtle)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {found || showMissed ? entry.name : '—'}
                    </span>
                  </div>
                  <span className="mono-font" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {found || showMissed ? entry.value : ''}
                  </span>
                </div>
              );
            })}
          </div>

          {top10.finished && (
            <div
              style={{
                padding: '1rem',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: top10.won ? '#30D158' : '#FFD60A' }}>
                  {top10.won ? 'Clean sheet — 10/10' : `Full time — ${top10.foundRanks.length}/10 found`}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Source: {TOP10_PUZZLE.source}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  downloadBroadcastCardPng({
                    mode: 'TOP-10',
                    matchdayId: TOP10_PUZZLE.id,
                    headline: TOP10_PUZZLE.title,
                    scoreLabel: `${top10.foundRanks.length}/10`,
                    subLabel: `${top10.livesLeft}/3 referee cards remaining`,
                    cells: TOP10_PUZZLE.entries.map((e) =>
                      top10.foundRanks.includes(e.rank) ? 'hit' : 'miss'
                    ),
                    streak: stats.top10Streak,
                  })
                }
              >
                <Download size={16} aria-hidden="true" /> Download Card
              </button>
            </div>
          )}
        </section>
      ) : (
        /* QOTD View */
        <section className="mh-card" aria-labelledby="qotd-heading" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="broadcast-pill accent">Question of the Day</span>
            <span className="mono-font" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {qotd.hintsRevealed}/3 hints
            </span>
          </div>

          <h1 id="qotd-heading" className="serif-font" style={{ margin: 0, fontSize: 'clamp(1.75rem, 3.2vw, 2.25rem)', lineHeight: 1.12 }}>
            {QOTD_PUZZLE.question}
          </h1>

          {!qotd.finished && (
            <form onSubmit={handleQotdSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
              <label htmlFor="qotd-guess" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
                Enter your answer
              </label>
              <input
                id="qotd-guess"
                type="text"
                className="mh-input"
                placeholder="Type player name..."
                value={qotdInput}
                onChange={(e) => setQotdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                    e.preventDefault();
                  }
                }}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
              />
              <button type="submit" className="btn-primary btn-blue" style={{ flexShrink: 0 }}>
                Submit
              </button>
            </form>
          )}

          {qotdFeedback && (
            <div role="status" style={{ fontSize: '0.86rem', color: qotdFeedback.startsWith('✓') ? '#4ADE80' : '#F87171', fontWeight: 500 }}>
              {qotdFeedback}
            </div>
          )}

          {/* Progressive Clue Ledger (Hairline Rows, Zero Bento Boxes) */}
          <div className="clue-ledger">
            {QOTD_PUZZLE.hints.map((hint, idx) => {
              const unlocked = qotd.finished || idx < qotd.hintsRevealed;
              return (
                <div key={hint.label} className="clue-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {unlocked ? <Lightbulb size={13} color="#38BDF8" aria-hidden="true" /> : <HelpCircle size={13} color="#71717A" aria-hidden="true" />}
                    <span className="mono-label" style={{ color: unlocked ? '#38BDF8' : 'var(--text-muted)' }}>
                      0{idx + 1} · {hint.label}
                    </span>
                  </div>
                  <div
                    className={unlocked ? 'serif-font' : ''}
                    style={{
                      fontSize: unlocked ? '1.35rem' : '0.88rem',
                      color: unlocked ? 'var(--text-primary)' : 'var(--text-subtle)',
                    }}
                  >
                    {unlocked ? hint.value : 'Locked until next miss'}
                  </div>
                  <span className="mono-label" style={{ fontSize: '0.68rem', color: unlocked ? '#30D158' : 'var(--text-subtle)' }}>
                    {unlocked ? 'OPEN' : 'LOCKED'}
                  </span>
                </div>
              );
            })}
          </div>

          {qotd.finished && (
            <div
              style={{
                padding: '1rem',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ maxInlineSize: '520px' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: qotd.won ? '#30D158' : '#FF453A' }}>
                  {qotd.won ? <><Check size={16} aria-hidden="true" /> {QOTD_PUZZLE.answer}</> : `Answer: ${QOTD_PUZZLE.answer}`}
                </div>
                <p style={{ margin: '0.25rem 0', fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                  {QOTD_PUZZLE.note}
                </p>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Source: {QOTD_PUZZLE.source}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  downloadBroadcastCardPng({
                    mode: 'QOTD',
                    matchdayId: QOTD_PUZZLE.id,
                    headline: 'Question of the Day',
                    scoreLabel: qotd.won ? `SOLVED (${qotd.hintsRevealed} HINTS)` : 'MISSED',
                    subLabel: QOTD_PUZZLE.answer,
                    cells: [
                      ...QOTD_PUZZLE.hints.map((_, i) => (i < qotd.hintsRevealed ? 'miss' : 'empty') as 'miss' | 'empty'),
                      qotd.won ? 'hit' : 'miss',
                    ],
                    streak: stats.qotdStreak,
                  })
                }
              >
                <Download size={16} aria-hidden="true" /> Download Card
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
