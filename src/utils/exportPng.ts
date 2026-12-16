import type { LineupSlotValue } from '../types';

function triggerDownload(canvas: HTMLCanvasElement, filename: string): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function drawPitchBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const grad = ctx.createRadialGradient(width / 2, 0, 40, width / 2, 120, width * 0.9);
  grad.addColorStop(0, '#102554');
  grad.addColorStop(0.55, '#09122B');
  grad.addColorStop(1, '#060B1A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

/** Generate Matchnight Broadcast Card PNG for Top-10 or QOTD */
export function downloadBroadcastCardPng(options: {
  mode: 'TOP-10' | 'QOTD';
  matchdayId: string;
  headline: string;
  scoreLabel: string;
  subLabel: string;
  cells: ('hit' | 'miss' | 'empty')[];
  streak: number;
  sponsorName?: string;
}): void {
  const width = 900;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawPitchBackdrop(ctx, width, height);

  // Subtle center circle line art
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, 165, 0, Math.PI * 2);
  ctx.stroke();

  // Outer broadcast border
  ctx.strokeStyle = 'rgba(110, 175, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header badge
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText(`MATCHDAY HUB  •  ${options.mode}  •  ${options.matchdayId}`, 56, 76);

  // Headline
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 40px "Barlow Condensed", sans-serif';
  ctx.fillText(options.headline.toUpperCase().slice(0, 48), 56, 134);

  // Score hero box
  ctx.fillStyle = 'rgba(16, 29, 59, 0.9)';
  ctx.fillRect(56, 170, width - 112, 140);
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 170, width - 112, 140);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 68px "Barlow Condensed", sans-serif';
  ctx.fillText(options.scoreLabel, 84, 252);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText(options.subLabel, 84, 290);

  // Streak badge
  ctx.fillStyle = '#22C55E';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`STREAK: ${options.streak}`, width - 84, 250);
  ctx.textAlign = 'left';

  // Status cells (10 slots or 3 hints + solve)
  const cols = options.cells.length;
  const gap = 14;
  const totalW = width - 112;
  const cellW = Math.min(72, (totalW - gap * (cols - 1)) / cols);
  const startX = 56;
  const startY = 344;
  options.cells.forEach((state, idx) => {
    const x = startX + idx * (cellW + gap);
    ctx.fillStyle =
      state === 'hit' ? '#22C55E' : state === 'miss' ? '#EF4444' : 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(x, startY, cellW, 56);
    ctx.fillStyle = '#060B1A';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const symbol = state === 'hit' ? '✓' : state === 'miss' ? '✗' : '•';
    ctx.fillText(symbol, x + cellW / 2, startY + 37);
  });
  ctx.textAlign = 'left';

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px Inter, sans-serif';
  const footerText = options.sponsorName
    ? `matchdayhub.app  •  Supported by ${options.sponsorName}  •  Text names only`
    : 'matchdayhub.app  •  Text names only  •  Not affiliated with any league, club or player';
  ctx.fillText(footerText, 56, height - 56);

  triggerDownload(canvas, `matchday-${options.mode.toLowerCase()}-${options.matchdayId}.png`);
}

/** Generate Vertical Pitch Card PNG for Lineup Builder */
export function downloadPitchCardPng(options: {
  title: string;
  formationName: string;
  slots: LineupSlotValue[];
  avgElo?: number;
  sponsorName?: string;
}): void {
  const width = 800;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawPitchBackdrop(ctx, width, height);

  // Header
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 24px "Barlow Condensed", sans-serif';
  ctx.fillText(`MATCHDAY HUB  •  ${options.formationName}`, 48, 62);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 44px "Barlow Condensed", sans-serif';
  ctx.fillText((options.title || 'STARTING XI').toUpperCase().slice(0, 32), 48, 114);

  if (options.avgElo) {
    ctx.fillStyle = '#F59E0B';
    ctx.textAlign = 'right';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(`AVG ELO ${options.avgElo}`, width - 48, 108);
    ctx.textAlign = 'left';
  }

  // Pitch box
  const px = 48;
  const py = 144;
  const pw = width - 96;
  const ph = 810;

  ctx.fillStyle = '#0A1736';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);

  // Halfway line & center circle
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py + ph / 2);
  ctx.lineTo(px + pw, py + ph / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 78, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes
  ctx.strokeRect(px + pw * 0.24, py, pw * 0.52, 115);
  ctx.strokeRect(px + pw * 0.24, py + ph - 115, pw * 0.52, 115);

  // Draw players
  for (const slot of options.slots) {
    const cx = px + (slot.x / 100) * pw;
    const cy = py + (slot.y / 100) * ph;

    // Minimalist jersey silhouette
    ctx.fillStyle = slot.position === 'GK' ? '#F59E0B' : '#1D4ED8';
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 22);
    ctx.lineTo(cx - 28, cy - 10);
    ctx.lineTo(cx - 20, cy);
    ctx.lineTo(cx - 14, cy - 5);
    ctx.lineTo(cx - 14, cy + 18);
    ctx.lineTo(cx + 14, cy + 18);
    ctx.lineTo(cx + 14, cy - 5);
    ctx.lineTo(cx + 20, cy);
    ctx.lineTo(cx + 28, cy - 10);
    ctx.lineTo(cx + 16, cy - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Position tag inside jersey
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(slot.label, cx, cy + 5);

    // Nameplate
    const displayName = (slot.name || slot.label).toUpperCase().slice(0, 14);
    const pillW = Math.max(84, displayName.length * 10 + 18);
    ctx.fillStyle = 'rgba(6, 11, 26, 0.92)';
    ctx.fillRect(cx - pillW / 2, cy + 24, pillW, 26);
    ctx.strokeStyle = 'rgba(110, 175, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - pillW / 2, cy + 24, pillW, 26);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 16px "Barlow Condensed", sans-serif';
    ctx.fillText(displayName, cx, cy + 43);
  }
  ctx.textAlign = 'left';

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Inter, sans-serif';
  const footerLine = options.sponsorName
    ? `matchdayhub.app  •  Supported by ${options.sponsorName}  •  Text names only`
    : 'matchdayhub.app  •  Text names only  •  Not affiliated with any league, club or player';
  ctx.fillText(footerLine, 48, height - 34);

  triggerDownload(canvas, `matchday-xi-${options.formationName.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`);
}
