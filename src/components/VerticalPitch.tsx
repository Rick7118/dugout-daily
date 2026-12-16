import type { LineupSlotValue } from '../types';

interface VerticalPitchProps {
  slots: LineupSlotValue[];
  onSlotClick?: (slot: LineupSlotValue) => void;
  compact?: boolean;
}

export function VerticalPitch({ slots, onSlotClick, compact = false }: VerticalPitchProps) {
  return (
    <div className="pitch-box" style={compact ? { maxInlineSize: '330px' } : undefined}>
      {/* Minimalist Hairline Pitch Markings */}
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      >
        <rect width="300" height="400" fill="#10251F" />
        <g fill="#153129" opacity="0.55">
          <rect x="0" y="0" width="300" height="40" />
          <rect x="0" y="80" width="300" height="40" />
          <rect x="0" y="160" width="300" height="40" />
          <rect x="0" y="240" width="300" height="40" />
          <rect x="0" y="320" width="300" height="40" />
        </g>

        <g stroke="rgba(245, 245, 247, 0.24)" strokeWidth="1.2" fill="none">
          <rect x="10" y="10" width="280" height="380" rx="4" />
          <line x1="10" y1="200" x2="290" y2="200" />
          <circle cx="150" cy="200" r="36" />
          <circle cx="150" cy="200" r="2.2" fill="rgba(245, 245, 247, 0.5)" stroke="none" />
          <rect x="72" y="10" width="156" height="54" />
          <rect x="112" y="10" width="76" height="20" />
          <rect x="72" y="336" width="156" height="54" />
          <rect x="112" y="370" width="76" height="20" />
        </g>
      </svg>

      {slots.map((slot) => {
        const isGk = slot.position === 'GK';
        const fill = !slot.name
          ? 'rgba(24, 24, 29, 0.86)'
          : isGk
          ? '#D97706'
          : '#0A84FF';
        const stroke = !slot.name ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.85)';

        return (
          <button
            key={slot.slotId}
            type="button"
            className="pitch-node"
            style={{
              left: `${slot.x}%`,
              top: `${slot.y}%`,
              cursor: onSlotClick ? 'pointer' : 'default',
            }}
            onClick={onSlotClick ? () => onSlotClick(slot) : undefined}
            aria-label={`${slot.label}: ${slot.name || 'Empty slot'}`}
          >
            <svg
              className="jersey-svg"
              style={compact ? { width: 'clamp(22px, 6.8vw, 32px)' } : undefined}
              viewBox="0 0 44 40"
              aria-hidden="true"
            >
              <path
                d="M14 4 L4 12 L9 20 L13 16 L13 36 L31 36 L31 16 L35 20 L40 12 L30 4 C27 8 17 8 14 4 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <text
                x="22"
                y="26"
                textAnchor="middle"
                fill="#F5F5F7"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {slot.label}
              </text>
            </svg>
            <span className={`pitch-nameplate ${slot.name ? '' : 'empty'}`}>
              {slot.name || `+ ${slot.label}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
