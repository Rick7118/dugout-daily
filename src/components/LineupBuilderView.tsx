import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Link2, Swords, Check, X } from 'lucide-react';
import { FORMATIONS } from '../data/formations';
import { PLAYERS } from '../data/players';
import type { Formation, LineupSlotValue, SimMatchResult } from '../types';
import { normalizeText } from '../utils/fuzzy';
import { downloadPitchCardPng } from '../utils/exportPng';
import { simulateMatch } from '../utils/sim';
import { VerticalPitch } from './VerticalPitch';

interface LineupBuilderViewProps {
  eloMap: Record<string, number>;
  initialSharedXi?: string | null;
  onExported: () => void;
}

function buildEmptySlots(formation: Formation): LineupSlotValue[] {
  return formation.slots.map((s) => ({
    slotId: s.id,
    position: s.position,
    label: s.label,
    x: s.x,
    y: s.y,
    name: '',
  }));
}

export function LineupBuilderView({
  eloMap,
  initialSharedXi,
  onExported,
}: LineupBuilderViewProps) {
  const [title, setTitle] = useState('My Matchday XI');
  const [formationId, setFormationId] = useState('4-3-3');
  const [slots, setSlots] = useState<LineupSlotValue[]>(() => buildEmptySlots(FORMATIONS[0]));

  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotInput, setSlotInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [simResult, setSimResult] = useState<{
    opponentName: string;
    opponentElo: number;
    match: SimMatchResult;
  } | null>(null);

  const editDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    if (!initialSharedXi) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(atob(initialSharedXi))) as {
        t?: string;
        f?: string;
        s?: Record<string, { n: string; id?: string }>;
      };
      const foundFormation = FORMATIONS.find((f) => f.id === parsed.f) ?? FORMATIONS[0];
      setFormationId(foundFormation.id);
      if (parsed.t) setTitle(parsed.t);
      setSlots(
        foundFormation.slots.map((fs) => {
          const entry = parsed.s?.[fs.id];
          const dbPlayer = entry?.id ? PLAYERS.find((p) => p.id === entry.id) : undefined;
          return {
            slotId: fs.id,
            position: fs.position,
            label: fs.label,
            x: fs.x,
            y: fs.y,
            name: entry?.n ?? '',
            playerId: dbPlayer?.id,
            elo: dbPlayer ? eloMap[dbPlayer.id] ?? dbPlayer.baseElo : undefined,
          };
        })
      );
    } catch {
      // Ignore invalid shared payload
    }
  }, [initialSharedXi, eloMap]);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingSlotId && !dialog.open) dialog.showModal();
    else if (!editingSlotId && dialog.open) dialog.close();
  }, [editingSlotId]);

  const formation = useMemo(
    () => FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0],
    [formationId]
  );

  const editingSlot = slots.find((s) => s.slotId === editingSlotId) ?? null;

  const dbSuggestions = useMemo(() => {
    const q = normalizeText(slotInput);
    const pos = editingSlot?.position;
    return PLAYERS.filter((p) => {
      const matchQuery =
        !q ||
        normalizeText(p.name).includes(q) ||
        p.aliases.some((a) => normalizeText(a).includes(q));
      if (!matchQuery) return false;
      if (!q && pos) return p.position === pos;
      return true;
    }).slice(0, 8);
  }, [slotInput, editingSlot]);

  const ratedSlots = slots.filter((s) => s.elo);
  const avgElo =
    ratedSlots.length > 0
      ? Math.round(ratedSlots.reduce((acc, s) => acc + (s.elo ?? 1650), 0) / ratedSlots.length)
      : undefined;

  const handleFormationChange = (nextId: string) => {
    const nextFormation = FORMATIONS.find((f) => f.id === nextId) ?? FORMATIONS[0];
    setFormationId(nextId);
    setSlots(
      nextFormation.slots.map((fs, idx) => {
        const carry = slots[idx];
        return {
          slotId: fs.id,
          position: fs.position,
          label: fs.label,
          x: fs.x,
          y: fs.y,
          name: carry?.name ?? '',
          playerId: carry?.playerId,
          elo: carry?.elo,
        };
      })
    );
    setSimResult(null);
  };

  const assignSlot = (name: string, playerId?: string, elo?: number) => {
    if (!editingSlotId) return;
    setSlots((prev) =>
      prev.map((s) =>
        s.slotId === editingSlotId ? { ...s, name: name.trim(), playerId, elo } : s
      )
    );
    setEditingSlotId(null);
    setSlotInput('');
    setSimResult(null);
  };

  const handleCopyShareLink = async () => {
    const compactSlots: Record<string, { n: string; id?: string }> = {};
    for (const s of slots) {
      if (s.name) compactSlots[s.slotId] = s.playerId ? { n: s.name, id: s.playerId } : { n: s.name };
    }
    const payload = btoa(
      encodeURIComponent(JSON.stringify({ t: title, f: formation.id, s: compactSlots }))
    );
    const shareUrl = `${window.location.origin}${window.location.pathname}?xi=${payload}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      window.history.replaceState(null, '', `?xi=${payload}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const handleQuickSim = () => {
    const filled = slots.map((s) => ({
      ...s,
      name: s.name || s.label,
      elo: s.elo ?? 1680,
    }));
    const myElo = Math.round(filled.reduce((acc, s) => acc + (s.elo ?? 1680), 0) / filled.length);

    const oppSlots = formation.slots.map((fs) => {
      const pool = PLAYERS.filter((p) => p.position === fs.position);
      const picked = pool[Math.floor(Math.random() * pool.length)];
      return {
        slotId: fs.id,
        position: fs.position,
        label: fs.label,
        x: fs.x,
        y: fs.y,
        name: picked?.shortName ?? fs.label,
        playerId: picked?.id,
        elo: picked ? eloMap[picked.id] ?? picked.baseElo : 1750,
      };
    });
    const oppElo = Math.round(oppSlots.reduce((acc, s) => acc + (s.elo ?? 1750), 0) / oppSlots.length);

    const match = simulateMatch(0, filled, myElo, 1, oppSlots, oppElo);
    setSimResult({
      opponentName: 'Matchday All-Stars XI',
      opponentElo: oppElo,
      match,
    });
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left Controls */}
        <section className="mh-card" aria-labelledby="lineup-title" style={{ display: 'grid', gap: '0.95rem' }}>
          <div>
            <span className="mono-label" style={{ color: 'var(--accent-sky)' }}>[PRE-MATCH &amp; DEBATES]</span>
            <h1 id="lineup-title" className="serif-font" style={{ margin: '0.3rem 0 0', fontSize: 'clamp(1.85rem, 3.5vw, 2.35rem)' }}>
              Lineup <span className="serif-italic">Builder</span>
            </h1>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Tap any jersey on the pitch to pick from the database or enter any custom name.
            </p>
          </div>

          <div>
            <label htmlFor="xi-title" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
              Lineup Headline
            </label>
            <input
              id="xi-title"
              type="text"
              className="mh-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My Starting XI"
            />
          </div>

          <div>
            <label htmlFor="xi-formation" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
              Formation
            </label>
            <select
              id="xi-formation"
              className="mh-input"
              value={formationId}
              onChange={(e) => handleFormationChange(e.target.value)}
            >
              {FORMATIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.size}-a-side)
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: '1 1 180px' }}
              onClick={() => {
                downloadPitchCardPng({
                  title,
                  formationName: formation.name,
                  slots,
                  avgElo,
                });
                onExported();
              }}
            >
              <Download size={15} aria-hidden="true" /> Download Pitch Card
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{ flex: '1 1 160px' }}
              onClick={handleCopyShareLink}
            >
              {copiedLink ? (
                <><Check size={15} color="#30D158" aria-hidden="true" /> Link Copied</>
              ) : (
                <><Link2 size={15} aria-hidden="true" /> Copy Share Link</>
              )}
            </button>
          </div>

          <button type="button" className="btn-secondary" onClick={handleQuickSim}>
            <Swords size={15} color="#FFD60A" aria-hidden="true" /> Sim vs Matchday All-Stars XI
          </button>

          {simResult && (
            <div
              style={{
                padding: '0.9rem',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="mono-font" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Full-time simulation · Opp Elo {simResult.opponentElo}
              </div>
              <div className="display-font" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>
                {title || 'Your XI'} {simResult.match.scoreA} – {simResult.match.scoreB} {simResult.opponentName}
              </div>
              {simResult.match.events.length > 0 && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {simResult.match.events
                    .map((ev) => `${ev.minute}' ${ev.scorer} (${ev.teamIndex === 0 ? 'You' : 'All-Stars'})`)
                    .join(' · ')}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Interactive Pitch */}
        <div className="mh-card" style={{ display: 'grid', gap: '0.75rem', justifyItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.45rem' }}>
            <span className="display-font" style={{ fontSize: '1.08rem' }}>
              {title || 'My Starting XI'} ({formation.name})
            </span>
            {avgElo && (
              <span className="broadcast-pill gold mono-font">Avg {avgElo}</span>
            )}
          </div>
          <VerticalPitch
            slots={slots}
            onSlotClick={(slot) => {
              setEditingSlotId(slot.slotId);
              setSlotInput(slot.name);
            }}
          />
        </div>
      </div>

      {/* Native <dialog> Modal for Assigning a Pitch Slot */}
      <dialog
        ref={editDialogRef}
        className="mh-dialog mh-modal"
        aria-labelledby="edit-slot-title"
        onCancel={(e) => {
          e.preventDefault();
          setEditingSlotId(null);
        }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          pressedOutsideRef.current = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        }}
        onPointerUp={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (pressedOutsideRef.current && out) setEditingSlotId(null);
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.15rem', borderBottom: '1px solid var(--border-hairline)' }}>
          <h2 id="edit-slot-title" className="display-font" style={{ margin: 0, fontSize: '1.15rem' }}>
            Assign {editingSlot?.label ?? 'Slot'}
          </h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem' }}
            onClick={() => setEditingSlotId(null)}
            aria-label="Close slot editor"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div style={{ padding: '1rem 1.15rem', overflowY: 'auto', display: 'grid', gap: '0.75rem' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (slotInput.trim()) assignSlot(slotInput.trim().toUpperCase());
            }}
            style={{ display: 'flex', gap: '0.5rem' }}
          >
            <input
              type="text"
              className="mh-input"
              style={{ flex: '1 1 0', minInlineSize: 0 }}
              autoFocus
              value={slotInput}
              onChange={(e) => setSlotInput(e.target.value)}
              placeholder="Search DB or type any custom name..."
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button type="submit" className="btn-primary btn-blue" style={{ flexShrink: 0 }}>
              Set
            </button>
          </form>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Database suggestions (includes global Elo)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '0.45rem' }}>
            {dbSuggestions.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn-secondary"
                style={{ justifyContent: 'space-between', borderRadius: '12px', minBlockSize: '42px', padding: '0.4rem 0.75rem', fontSize: '0.84rem' }}
                onClick={() => assignSlot(p.shortName, p.id, eloMap[p.id] ?? p.baseElo)}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                <span className="mono-font" style={{ color: '#FFD60A', fontSize: '0.75rem' }}>
                  {eloMap[p.id] ?? p.baseElo}
                </span>
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
