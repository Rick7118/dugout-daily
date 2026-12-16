import { useEffect, useState } from 'react';
import type { NavTab } from '../types';

/** Leave blank until an active partner is booked (no empty "Ad Here" placeholders). */
const ACTIVE_SPONSOR_NAME = '';

interface MegaFooterProps {
  onNavigate: (tab: NavTab, sub?: 'top10' | 'qotd') => void;
  onOpenLeaderboard: () => void;
  onOpenFeedback: () => void;
}

function getCountdownToMidnight(): string {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const diff = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export function MegaFooter({ onNavigate, onOpenLeaderboard, onOpenFeedback }: MegaFooterProps) {
  const [countdown, setCountdown] = useState(getCountdownToMidnight);

  useEffect(() => {
    const t = setInterval(() => setCountdown(getCountdownToMidnight()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <footer className="mega-footer-art" aria-label="Matchday Hub footer">
      {/* Full-Bleed Calm Twilight Stadium & Pitch Panorama */}
      <svg
        className="mega-footer-scene"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mh-sky-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#09090B" />
            <stop offset="42%" stopColor="#142347" />
            <stop offset="76%" stopColor="#264785" />
            <stop offset="100%" stopColor="#355FA8" />
          </linearGradient>

          <linearGradient id="mh-turf-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1A4D3E" />
            <stop offset="65%" stopColor="#12382D" />
            <stop offset="100%" stopColor="#0C241D" />
          </linearGradient>

          <linearGradient id="mh-bottom-scrim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#09090B" stopOpacity="0" />
            <stop offset="100%" stopColor="#09090B" stopOpacity="0.65" />
          </linearGradient>

          <filter id="mh-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="table" tableValues="0 0.055" />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* Twilight Sky */}
        <rect width="1440" height="560" fill="url(#mh-sky-grad)" />

        {/* Soft Editorial Night Clouds (Nexiron-inspired flow) */}
        <path
          d="M-20 345 C65 292, 185 286, 275 318 C345 268, 465 264, 540 314 C625 292, 710 308, 765 340 C840 286, 970 284, 1045 328 C1115 290, 1215 288, 1295 322 C1365 284, 1420 290, 1465 320 L1465 430 L-20 430 Z"
          fill="#203D78"
          opacity="0.65"
        />
        <path
          d="M-20 378 C80 326, 200 325, 295 356 C365 316, 475 318, 550 358 C635 342, 715 355, 780 375 C860 322, 980 322, 1060 360 C1135 335, 1235 338, 1305 364 C1370 338, 1425 344, 1465 366 L1465 445 L-20 445 Z"
          fill="#F5F5F7"
          opacity="0.14"
        />

        {/* Subtle Distant Stadium Canopy & Pylons */}
        <g opacity="0.88">
          <rect x="236" y="346" width="6" height="62" fill="#0B1328" />
          <rect x="225" y="338" width="28" height="10" rx="2" fill="#1E293B" />
          <rect x="1200" y="346" width="6" height="62" fill="#0B1328" />
          <rect x="1189" y="338" width="28" height="10" rx="2" fill="#1E293B" />
          <path
            d="M150 434 C315 384, 525 372, 720 372 C915 372, 1125 384, 1290 434 L1290 462 L150 462 Z"
            fill="#0C1427"
          />
          <path
            d="M170 432 C325 388, 530 377, 720 377 C910 377, 1115 388, 1270 432"
            fill="none"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="1.5"
          />
        </g>

        {/* Foreground Sweeping Perspective Turf */}
        <path
          d="M-20 445 Q360 418 720 428 T1460 440 L1460 560 L-20 560 Z"
          fill="url(#mh-turf-grad)"
        />
        <g fill="#236450" opacity="0.28">
          <polygon points="-20,560 185,438 295,435 140,560" />
          <polygon points="315,560 450,432 560,430 475,560" />
          <polygon points="655,560 690,428 775,428 805,560" />
          <polygon points="975,560 895,430 995,432 1135,560" />
          <polygon points="1295,560 1125,435 1235,440 1445,560" />
        </g>

        {/* Minimal Chalk Pitch Markings */}
        <g stroke="#F5F5F7" strokeOpacity="0.45" fill="none">
          <path d="M-20 449 Q720 425 1460 445" strokeWidth="1.8" />
          <line x1="720" y1="432" x2="720" y2="560" strokeWidth="1.6" />
          <ellipse cx="720" cy="498" rx="135" ry="28" strokeWidth="1.6" />
          <polygon points="90,532 230,446 385,443 300,545" strokeWidth="1.4" opacity="0.65" />
          <polygon points="1350,532 1210,446 1055,443 1140,545" strokeWidth="1.4" opacity="0.65" />
        </g>

        <rect x="0" y="485" width="1440" height="75" fill="url(#mh-bottom-scrim)" />
        <rect width="1440" height="560" filter="url(#mh-grain)" opacity="0.8" />
      </svg>

      {/* Spacious Apple-Minimal Foreground Content */}
      <div className="mega-footer-inner">
        <div className="mega-footer-top">
          {/* Left: Brand & Quiet Kickoff Timer */}
          <div style={{ maxInlineSize: '320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.6rem' }}>
              <span className="brand-crest" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="#F5F5F7" strokeWidth="1.8" />
                  <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" stroke="#F5F5F7" strokeWidth="1.5" fill="rgba(255,255,255,0.16)" />
                </svg>
              </span>
              <span style={{ fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                Matchday Hub
              </span>
            </div>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: '#D4D4D8', lineHeight: 1.55 }}>
              Daily football puzzles, live global Elo duels, and one-device pass-and-play drafts.
            </p>
            <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>
              Next daily reset in{' '}
              <span className="mono-font" style={{ color: '#F5F5F7', fontWeight: 600 }}>
                {countdown}
              </span>
            </div>
          </div>

          {/* Right: 3 Airy Link Columns */}
          <div className="mega-footer-cols">
            <div>
              <div className="mega-footer-col-title">Games</div>
              <button type="button" className="footer-link-btn" onClick={() => onNavigate('daily', 'top10')}>
                Daily Top-10
              </button>
              <button type="button" className="footer-link-btn" onClick={() => onNavigate('daily', 'qotd')}>
                Question of the Day
              </button>
              <button type="button" className="footer-link-btn" onClick={() => onNavigate('duels')}>
                This-or-That Duels
              </button>
              <button type="button" className="footer-link-btn" onClick={() => onNavigate('draft')}>
                Draft Builder
              </button>
            </div>

            <div>
              <div className="mega-footer-col-title">Tools</div>
              <button type="button" className="footer-link-btn" onClick={() => onNavigate('lineup')}>
                Lineup Builder
              </button>
              <button type="button" className="footer-link-btn" onClick={onOpenLeaderboard}>
                Personal Leaderboard
              </button>
            </div>

            <div>
              <div className="mega-footer-col-title">Clubhouse</div>
              <button type="button" className="footer-link-btn" onClick={onOpenFeedback}>
                Suggest a Puzzle
              </button>
              <button type="button" className="footer-link-btn" onClick={onOpenFeedback}>
                Report a Stat Error
              </button>
              <button type="button" className="footer-link-btn" onClick={onOpenFeedback}>
                Support / Partner
              </button>
              <span style={{ display: 'block', paddingTop: '0.25rem', fontSize: '0.76rem', color: '#A1A1AA' }}>
                Data: Wikipedia &amp; Wikidata
              </span>
            </div>
          </div>
        </div>

        {/* Clean Horizon Legal Strip */}
        <div className="mega-footer-bottom">
          <span>
            Text player names only. Not affiliated with any league, club or player.
            {ACTIVE_SPONSOR_NAME ? ` • Supported by ${ACTIVE_SPONSOR_NAME}` : ''}
          </span>
          <div style={{ display: 'flex', gap: '1.15rem', flexWrap: 'wrap' }}>
            <button type="button" className="footer-bottom-link" onClick={onOpenFeedback}>
              Data Corrections
            </button>
            <button type="button" className="footer-bottom-link" onClick={onOpenFeedback}>
              Partner With Us
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
