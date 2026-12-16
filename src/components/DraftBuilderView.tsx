import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Sparkles, Shuffle, Trophy, RotateCcw, Users, X, ArrowRight } from 'lucide-react';
import { FORMATIONS, POSITION_LABELS, POSITION_ORDER } from '../data/formations';
import { PLAYERS } from '../data/players';
import type { DraftSquadResult, LineupSlotValue, Player, Position, SimMatchResult } from '../types';
import { normalizeText } from '../utils/fuzzy';
import { runDraftTournament } from '../utils/sim';
import { VerticalPitch } from './VerticalPitch';

interface DraftBuilderViewProps {
  eloMap: Record<string, number>;
  onDraftCompleted: () => void;
}

type Stage = 'setup' | 'pot' | 'draw' | 'reveal';
type PoolFilter = 'All' | 'Active' | 'Legend' | 'Premier League';

interface PotCard {
  player: Player;
  pickedByIndex: number | null;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function DraftBuilderView({ eloMap, onDraftCompleted }: DraftBuilderViewProps) {
  const [stage, setStage] = useState<Stage>('setup');
  const [memberCount, setMemberCount] = useState(4);
  const [memberNames, setMemberNames] = useState<string[]>(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6']);
  const [formationId, setFormationId] = useState('4-3-3');
  const [poolFilter, setPoolFilter] = useState<PoolFilter>('All');

  const [potMap, setPotMap] = useState<Record<Position, Player[]>>({
    GK: [],
    CB: [],
    LB: [],
    RB: [],
    MF: [],
    FWD: [],
  });
  const [stepIdx, setStepIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const [drawRoundIdx, setDrawRoundIdx] = useState(0);
  const [drawDecks, setDrawDecks] = useState<Record<Position, PotCard[]>>({
    GK: [],
    CB: [],
    LB: [],
    RB: [],
    MF: [],
    FWD: [],
  });
  const [turnIndex, setTurnIndex] = useState(0);
  const [picksInRound, setPicksInRound] = useState(0);
  const [squadDrawerOpen, setSquadDrawerOpen] = useState(false);

  const [revealResult, setRevealResult] = useState<{
    standings: DraftSquadResult[];
    matches: SimMatchResult[];
    paperWinnerIndex: number;
    simWinnerIndex: number;
  } | null>(null);
  const [selectedRevealIdx, setSelectedRevealIdx] = useState(0);

  const squadDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = squadDialogRef.current;
    if (!dialog) return;
    if (squadDrawerOpen && !dialog.open) dialog.showModal();
    else if (!squadDrawerOpen && dialog.open) dialog.close();
  }, [squadDrawerOpen]);

  const formation = useMemo(
    () => FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0],
    [formationId]
  );

  const activePositions = useMemo(
    () => POSITION_ORDER.filter((pos) => formation.counts[pos] > 0),
    [formation]
  );

  const requiredCounts = useMemo(() => {
    const req = {} as Record<Position, number>;
    for (const pos of POSITION_ORDER) {
      req[pos] = formation.counts[pos] * memberCount;
    }
    return req;
  }, [formation, memberCount]);

  const currentPos: Position = activePositions[stepIdx] ?? activePositions[0];
  const activeMembers = memberNames.slice(0, memberCount).map((n, i) => n.trim() || `Player ${i + 1}`);

  const searchResults = useMemo(() => {
    const q = normalizeText(searchQuery);
    const chosenIds = new Set(potMap[currentPos].map((p) => p.id));
    return PLAYERS.filter((p) => {
      if (p.position !== currentPos) return false;
      if (chosenIds.has(p.id)) return false;
      if (!q) return true;
      return (
        normalizeText(p.name).includes(q) ||
        p.aliases.some((a) => normalizeText(a).includes(q))
      );
    }).slice(0, 8);
  }, [searchQuery, currentPos, potMap]);

  const getFilteredPoolForPosition = (pos: Position, excludeIds: Set<string>): Player[] => {
    const primary = PLAYERS.filter((p) => {
      if (p.position !== pos || excludeIds.has(p.id)) return false;
      if (poolFilter === 'Active') return p.era === 'Active';
      if (poolFilter === 'Legend') return p.era === 'Legend';
      if (poolFilter === 'Premier League') return p.league === 'Premier League';
      return true;
    });
    const fallback = PLAYERS.filter((p) => p.position === pos && !excludeIds.has(p.id));
    return [...shuffleArray(primary), ...shuffleArray(fallback.filter((f) => !primary.includes(f)))];
  };

  const handleAddPlayer = (player: Player) => {
    if (potMap[currentPos].length >= requiredCounts[currentPos]) return;
    setPotMap((prev) => ({
      ...prev,
      [currentPos]: [...prev[currentPos], player],
    }));
    setSearchQuery('');
  };

  const handleRemovePlayer = (pos: Position, playerId: string) => {
    setPotMap((prev) => ({
      ...prev,
      [pos]: prev[pos].filter((p) => p.id !== playerId),
    }));
  };

  const handleQuickFillPosition = (pos: Position) => {
    const needed = requiredCounts[pos] - potMap[pos].length;
    if (needed <= 0) return;
    const exclude = new Set(potMap[pos].map((p) => p.id));
    const candidates = getFilteredPoolForPosition(pos, exclude).slice(0, needed);
    setPotMap((prev) => ({
      ...prev,
      [pos]: [...prev[pos], ...candidates],
    }));
  };

  const handleQuickFillAll = () => {
    const next = { ...potMap };
    for (const pos of activePositions) {
      const needed = requiredCounts[pos] - next[pos].length;
      if (needed > 0) {
        const exclude = new Set(next[pos].map((p) => p.id));
        const candidates = getFilteredPoolForPosition(pos, exclude).slice(0, needed);
        next[pos] = [...next[pos], ...candidates];
      }
    }
    setPotMap(next);
  };

  const allPotsFull = activePositions.every(
    (pos) => potMap[pos].length === requiredCounts[pos]
  );

  const startDraw = () => {
    const decks = {} as Record<Position, PotCard[]>;
    for (const pos of POSITION_ORDER) {
      decks[pos] = shuffleArray(potMap[pos]).map((player) => ({
        player,
        pickedByIndex: null,
      }));
    }
    setDrawDecks(decks);
    setDrawRoundIdx(0);
    setTurnIndex(0);
    setPicksInRound(0);
    setStage('draw');
  };

  const drawPos: Position = activePositions[drawRoundIdx] ?? activePositions[0];
  const currentDeck = drawDecks[drawPos] ?? [];
  const totalInCurrentRound = currentDeck.length;
  const roundFinished = picksInRound >= totalInCurrentRound;
  const isFinalRound = drawRoundIdx >= activePositions.length - 1;

  const handleFlipCard = (cardIdx: number) => {
    if (roundFinished) return;
    const card = currentDeck[cardIdx];
    if (!card || card.pickedByIndex !== null) return;

    const updatedDeck = currentDeck.map((c, idx) =>
      idx === cardIdx ? { ...c, pickedByIndex: turnIndex } : c
    );
    setDrawDecks((prev) => ({ ...prev, [drawPos]: updatedDeck }));

    const nextPicks = picksInRound + 1;
    setPicksInRound(nextPicks);
    setTurnIndex((prev) => (prev + 1) % memberCount);
  };

  const advanceDrawRound = () => {
    if (!isFinalRound) {
      const nextRound = drawRoundIdx + 1;
      setDrawRoundIdx(nextRound);
      setPicksInRound(0);
      setTurnIndex(nextRound % memberCount);
    } else {
      finalizeDraft();
    }
  };

  const buildMemberSlots = (memberIdx: number): LineupSlotValue[] => {
    const pickedByPos: Record<Position, Player[]> = {
      GK: [],
      CB: [],
      LB: [],
      RB: [],
      MF: [],
      FWD: [],
    };
    for (const pos of activePositions) {
      pickedByPos[pos] = drawDecks[pos]
        .filter((c) => c.pickedByIndex === memberIdx)
        .map((c) => c.player);
    }

    const posCounters: Record<Position, number> = { GK: 0, CB: 0, LB: 0, RB: 0, MF: 0, FWD: 0 };
    return formation.slots.map((slot) => {
      const idx = posCounters[slot.position]++;
      const player = pickedByPos[slot.position][idx];
      return {
        slotId: slot.id,
        position: slot.position,
        label: slot.label,
        x: slot.x,
        y: slot.y,
        name: player ? player.shortName : '—',
        playerId: player?.id,
        elo: player ? eloMap[player.id] ?? player.baseElo : 1500,
      };
    });
  };

  const finalizeDraft = () => {
    const membersPayload = activeMembers.map((name, idx) => ({
      name,
      slots: buildMemberSlots(idx),
    }));
    const tournament = runDraftTournament(membersPayload, eloMap);
    setRevealResult(tournament);
    setSelectedRevealIdx(tournament.simWinnerIndex);
    setStage('reveal');
    onDraftCompleted();
  };

  const resetDraft = () => {
    setPotMap({ GK: [], CB: [], LB: [], RB: [], MF: [], FWD: [] });
    setStepIdx(0);
    setSearchQuery('');
    setRevealResult(null);
    setStage('setup');
  };

  return (
    <div style={{ display: 'grid', gap: '1.15rem' }}>
      {/* Stage 1: Setup */}
      {stage === 'setup' && (
        <section className="mh-card" aria-labelledby="draft-setup-title" style={{ display: 'grid', gap: '1.15rem' }}>
          <div>
            <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>[PASS &amp; PLAY · ONE DEVICE]</span>
            <h1 id="draft-setup-title" className="serif-font" style={{ margin: '0.3rem 0 0', fontSize: 'clamp(1.85rem, 3.5vw, 2.35rem)' }}>
              Create a Blind <span className="serif-italic">Draft</span>
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Choose members and one shared formation. Exact position counts are calculated automatically.
            </p>
          </div>

          <div className="grid-2">
            <div>
              <label htmlFor="draft-members" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                Friends ({memberCount})
              </label>
              <div id="draft-members" className="segmented-control" style={{ width: '100%' }}>
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`segment-btn ${memberCount === n ? 'active' : ''}`}
                    onClick={() => setMemberCount(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="draft-formation" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                Shared Formation
              </label>
              <select
                id="draft-formation"
                className="mh-input"
                value={formationId}
                onChange={(e) => setFormationId(e.target.value)}
              >
                {FORMATIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.size}-a-side)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Member Names */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
              <Users size={14} aria-hidden="true" />
              <span>Friend names</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
              {Array.from({ length: memberCount }).map((_, idx) => (
                <input
                  key={idx}
                  type="text"
                  className="mh-input"
                  aria-label={`Friend ${idx + 1} name`}
                  value={memberNames[idx]}
                  onChange={(e) => {
                    const copy = [...memberNames];
                    copy[idx] = e.target.value;
                    setMemberNames(copy);
                  }}
                  placeholder={`Player ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Quick-Fill Filter & Exact Pot Preview */}
          <div
            style={{
              padding: '0.95rem',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-hairline)',
              display: 'grid',
              gap: '0.7rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                Required pot ({formation.size * memberCount} players)
              </span>
              <div className="segmented-control">
                {(['All', 'Active', 'Legend', 'Premier League'] as PoolFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`segment-btn ${poolFilter === f ? 'active' : ''}`}
                    style={{ minBlockSize: '30px', padding: '0.2rem 0.6rem', fontSize: '0.75rem' }}
                    onClick={() => setPoolFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {activePositions.map((pos) => (
                <span key={pos} className="broadcast-pill mono-font">
                  {requiredCounts[pos]} {pos}
                </span>
              ))}
            </div>
          </div>

          <div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setPotMap({ GK: [], CB: [], LB: [], RB: [], MF: [], FWD: [] });
                setStepIdx(0);
                setStage('pot');
              }}
            >
              Build the Pot <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Stage 2: Position-by-Position Stepper */}
      {stage === 'pot' && (
        <section className="mh-card" aria-labelledby="pot-step-title" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <div>
              <span className="broadcast-pill">
                Step {stepIdx + 1} of {activePositions.length} · Strict DB
              </span>
              <h1 id="pot-step-title" className="serif-font" style={{ margin: '0.3rem 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.1rem)' }}>
                {POSITION_LABELS[currentPos]} <span className="mono-font" style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>({potMap[currentPos].length}/{requiredCounts[currentPos]})</span>
              </h1>
            </div>
            <button type="button" className="btn-secondary" onClick={() => setStage('setup')}>
              ← Setup
            </button>
          </div>

          {/* Stepper Tabs */}
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {activePositions.map((pos, idx) => {
              const done = potMap[pos].length === requiredCounts[pos];
              const active = idx === stepIdx;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    setSearchQuery('');
                  }}
                  className={active ? 'btn-primary' : 'btn-secondary'}
                  style={{
                    minBlockSize: '36px',
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.8rem',
                    borderColor: !active && done ? 'rgba(48, 209, 88, 0.45)' : undefined,
                  }}
                >
                  {pos} {potMap[pos].length}/{requiredCounts[pos]} {done ? '✓' : ''}
                </button>
              );
            })}
          </div>

          {/* Added Player Chips */}
          {potMap[currentPos].length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {potMap[currentPos].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleRemovePlayer(currentPos, p.id)}
                  className="broadcast-pill win"
                  style={{ fontSize: '0.78rem' }}
                  title="Tap to remove"
                >
                  {p.shortName} ({eloMap[p.id] ?? p.baseElo}) <X size={12} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {/* DB Search + Quick-Fill */}
          {potMap[currentPos].length < requiredCounts[currentPos] && (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="search"
                  className="mh-input"
                  style={{ flex: '1 1 200px', minInlineSize: 0 }}
                  aria-label={`Search ${POSITION_LABELS[currentPos]} in database`}
                  placeholder={`Search ${currentPos} in database...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleQuickFillPosition(currentPos)}
                >
                  <Sparkles size={15} color="#0A84FF" aria-hidden="true" /> Quick-Fill {currentPos}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.45rem' }}>
                {searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="btn-secondary"
                    style={{
                      justifyContent: 'space-between',
                      borderRadius: '12px',
                      minBlockSize: '42px',
                      padding: '0.4rem 0.75rem',
                      fontSize: '0.84rem',
                    }}
                    onClick={() => handleAddPlayer(p)}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                    <span className="mono-font" style={{ color: '#FFD60A', fontSize: '0.76rem' }}>
                      {eloMap[p.id] ?? p.baseElo}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stepper Footer Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.25rem' }}>
            <button type="button" className="btn-secondary" onClick={handleQuickFillAll}>
              <Sparkles size={15} color="#FFD60A" aria-hidden="true" /> Quick-Fill All Remaining
            </button>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {stepIdx < activePositions.length - 1 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setStepIdx((prev) => prev + 1);
                    setSearchQuery('');
                  }}
                >
                  Next Position →
                </button>
              )}
              <button
                type="button"
                className="btn-primary btn-blue"
                disabled={!allPotsFull}
                onClick={startDraw}
              >
                <Shuffle size={15} aria-hidden="true" /> Shuffle &amp; Start Draw
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Stage 3: Face-Down Draw */}
      {stage === 'draw' && (
        <section className="mh-card" aria-labelledby="draw-banner" style={{ display: 'grid', gap: '1rem' }}>
          <div
            style={{
              padding: '0.9rem 1.05rem',
              borderRadius: '14px',
              background: roundFinished ? 'rgba(48, 209, 88, 0.12)' : 'rgba(10, 132, 255, 0.12)',
              border: `1px solid ${roundFinished ? 'rgba(48, 209, 88, 0.35)' : 'rgba(10, 132, 255, 0.35)'}`,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
            }}
          >
            <div>
              <div className="mono-font" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {drawPos} Round · {picksInRound}/{totalInCurrentRound} flipped
              </div>
              <h1 id="draw-banner" className="serif-font" style={{ margin: '0.15rem 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.1rem)' }}>
                {roundFinished
                  ? `${POSITION_LABELS[drawPos]} Complete`
                  : <>On the clock: <span className="serif-italic">{activeMembers[turnIndex]}</span></>}
              </h1>
            </div>

            {roundFinished && (
              <button type="button" className="btn-primary" onClick={advanceDrawRound}>
                {isFinalRound ? 'Full-Time Reveal & Sim →' : `Next: ${activePositions[drawRoundIdx + 1]} Round →`}
              </button>
            )}
          </div>

          {/* Face-Down Card Grid Owns the Screen */}
          <div className="draft-card-grid">
            {currentDeck.map((card, idx) => {
              const flipped = card.pickedByIndex !== null;
              return (
                <button
                  key={card.player.id}
                  type="button"
                  className={`mystery-card ${flipped ? 'flipped' : ''}`}
                  disabled={flipped || roundFinished}
                  onClick={() => handleFlipCard(idx)}
                >
                  {flipped ? (
                    <>
                      <span className="broadcast-pill win" style={{ fontSize: '0.68rem' }}>
                        {activeMembers[card.pickedByIndex!]}
                      </span>
                      <span style={{ fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.15 }}>
                        {card.player.name}
                      </span>
                      <span className="mono-font" style={{ fontSize: '0.76rem', color: '#FFD60A' }}>
                        Elo {eloMap[card.player.id] ?? card.player.baseElo}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="mono-font" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {drawPos} #{idx + 1}
                      </span>
                      <span style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                        Tap to flip
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <button type="button" className="btn-secondary" onClick={() => setSquadDrawerOpen(true)}>
              <Eye size={15} aria-hidden="true" /> View Squads
            </button>
            <button type="button" className="btn-secondary" onClick={resetDraft}>
              <RotateCcw size={15} aria-hidden="true" /> Restart
            </button>
          </div>

          {/* Native <dialog> Drawer for View Squads */}
          <dialog
            ref={squadDialogRef}
            className="mh-dialog mh-drawer"
            aria-labelledby="view-squads-title"
            onCancel={(e) => {
              e.preventDefault();
              setSquadDrawerOpen(false);
            }}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              pressedOutsideRef.current = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            }}
            onPointerUp={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
              if (pressedOutsideRef.current && out) setSquadDrawerOpen(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.05rem 1.2rem', borderBottom: '1px solid var(--border-hairline)' }}>
              <h2 id="view-squads-title" className="display-font" style={{ margin: 0, fontSize: '1.15rem' }}>
                Squads So Far
              </h2>
              <button
                type="button"
                className="btn-secondary"
                style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem' }}
                onClick={() => setSquadDrawerOpen(false)}
                autoFocus
                aria-label="Close View Squads"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div style={{ overflowY: 'auto', padding: '1.1rem', display: 'grid', gap: '0.75rem' }}>
              {activeMembers.map((name, idx) => {
                const slots = buildMemberSlots(idx).filter((s) => s.name !== '—');
                return (
                  <div key={name} className="mh-card" style={{ padding: '0.9rem' }}>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                      {name} ({slots.length}/{formation.size})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {slots.length === 0 ? (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No picks yet</span>
                      ) : (
                        slots.map((s) => (
                          <span key={s.slotId} className="broadcast-pill" style={{ fontSize: '0.72rem' }}>
                            {s.label}: {s.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </dialog>
        </section>
      )}

      {/* Stage 4: Full-Time Reveal & Dual Winners */}
      {stage === 'reveal' && revealResult && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="grid-2">
            <div className="mh-card" style={{ borderColor: 'rgba(255, 214, 10, 0.35)' }}>
              <span className="broadcast-pill gold" style={{ marginBottom: '0.45rem' }}>
                <Trophy size={12} aria-hidden="true" /> Match Sim Winner (Elo + luck)
              </span>
              <div className="serif-font" style={{ fontSize: '2rem', color: '#FFD60A' }}>
                {activeMembers[revealResult.simWinnerIndex]}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Won the mini-league simulation across all {activeMembers.length} squads.
              </div>
            </div>

            <div className="mh-card" style={{ borderColor: 'rgba(10, 132, 255, 0.35)' }}>
              <span className="broadcast-pill accent" style={{ marginBottom: '0.45rem' }}>
                Best Team on Paper (Pure Elo)
              </span>
              <div className="serif-font" style={{ fontSize: '2rem', color: '#60A5FA' }}>
                {activeMembers[revealResult.paperWinnerIndex]}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Highest average Elo:{' '}
                {revealResult.standings.find((s) => s.memberIndex === revealResult.paperWinnerIndex)?.avgElo}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="mh-card" style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="display-font" style={{ margin: 0, fontSize: '1.15rem' }}>
                  Tournament Table
                </h2>
                <button type="button" className="btn-secondary" style={{ minBlockSize: '36px', padding: '0.25rem 0.75rem' }} onClick={resetDraft}>
                  <RotateCcw size={14} aria-hidden="true" /> New Draft
                </button>
              </div>
              {revealResult.standings.map((row, idx) => (
                <button
                  key={row.memberIndex}
                  type="button"
                  onClick={() => setSelectedRevealIdx(row.memberIndex)}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.4rem',
                    padding: '0.65rem 0.8rem',
                    borderRadius: '12px',
                    border: `1px solid ${selectedRevealIdx === row.memberIndex ? 'rgba(255, 255, 255, 0.35)' : 'var(--border-hairline)'}`,
                    background: selectedRevealIdx === row.memberIndex ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                    textAlign: 'left',
                  }}
                >
                  <div>
                    <span className="mono-font" style={{ color: 'var(--text-muted)', marginInlineEnd: '0.5rem' }}>
                      {idx + 1}
                    </span>
                    <strong style={{ marginInlineEnd: '0.45rem' }}>{row.memberName}</strong>
                    {row.memberIndex === revealResult.simWinnerIndex && (
                      <span className="broadcast-pill gold" style={{ fontSize: '0.66rem' }}>Sim</span>
                    )}
                    {row.memberIndex === revealResult.paperWinnerIndex && (
                      <span className="broadcast-pill accent" style={{ fontSize: '0.66rem', marginInlineStart: '0.25rem' }}>Paper</span>
                    )}
                  </div>
                  <div className="mono-font" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{row.points} pts</strong> · {row.avgElo}
                  </div>
                </button>
              ))}

              <div style={{ marginTop: '0.35rem', display: 'grid', gap: '0.35rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Match Results
                </div>
                {revealResult.matches.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '0.5rem 0.7rem',
                      borderRadius: '10px',
                      background: 'rgba(255, 255, 255, 0.03)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div className="mono-font" style={{ fontWeight: 600 }}>
                      {activeMembers[m.teamAIndex]} {m.scoreA} – {m.scoreB} {activeMembers[m.teamBIndex]}
                    </div>
                    {m.events.length > 0 && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {m.events.map((ev) => `${ev.minute}' ${ev.scorer}`).join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mh-card" style={{ display: 'grid', gap: '0.65rem', justifyItems: 'center' }}>
              <div className="display-font" style={{ fontSize: '1.15rem' }}>
                {activeMembers[selectedRevealIdx]}&apos;s {formation.name}
              </div>
              <VerticalPitch
                slots={
                  revealResult.standings.find((s) => s.memberIndex === selectedRevealIdx)?.slots ?? []
                }
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
