// Çizgi grafik
import { escapeHtml } from './ortak.js';

// Interactive SVG Line Chart Builder
export function buildLineChartSVG(points, colorVar = 'var(--accent)') {
  if (!points || points.length === 0) return '';
  const W = 320, H = 180, padL = 38, padR = 16, padT = 16, padB = 28; // telefon genişliği
  const vals = points.map(p => p.val);
  let minV = Math.min(...vals);
  let maxV = Math.max(...vals);
  if (minV === maxV) { minV = Math.max(0, minV - 5); maxV = maxV + 5; }
  const range = maxV - minV || 1;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const y = padT + (1 - (p.val - minV) / range) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const gridLines = [0, 0.5, 1].map(ratio => {
    const y = padT + ratio * plotH;
    const val = maxV - ratio * range;
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/>
      <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--text-dim)" font-family="IBM Plex Mono" font-size="11">${(Math.round(val * 10) / 10).toLocaleString('tr-TR')}</text>
    `;
  }).join('');

  const xStep = Math.max(1, Math.ceil(coords.length / 4));
  const xLabels = coords.filter((_, i) => coords.length < 5 || i % xStep === 0).map(c =>
    `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="var(--text-dim)" font-family="IBM Plex Mono" font-size="11">${escapeHtml(c.label)}</text>`
  ).join('');

  const dots = coords.map((c, idx) =>
    `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="var(--surface)" stroke="${colorVar}" stroke-width="2.2" data-idx="${idx}" style="cursor:pointer;"/>`
  ).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block; overflow:visible;">
      <defs>
        <linearGradient id="chartFillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${colorVar}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${colorVar}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${coords.length > 1 ? `<path d="${areaPath}" fill="url(#chartFillGrad)"/>` : ''}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${colorVar}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
      ${dots}
      ${xLabels}
    </svg>
  `;
}
