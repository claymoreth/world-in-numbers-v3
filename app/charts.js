// charts.js — hand-built SVG charts. No libraries, no network.
// All values come from data.js; nothing is drawn from invented numbers.
// v3 changes: the population pyramid now uses fixed-width value-label
// columns OUTSIDE the bars, so no label can ever overlap another label or
// a bar — the top bands keep their numbers in their own columns.

import { YEARS, COUNTRIES, layerValue, LAYERS } from './data.js';

const TEAL = '#0f3d3e';
const AMBER = '#e8a317';
const GRID = '#d8e2df';
const MUTED = '#5c6f72';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// --- Line chart: years on x, values on y, with honest point annotations. ---
export function lineChart({ values, color = TEAL, label, annotations = [], height = 168 }) {
  const W = 720, H = height, PL = 56, PR = 18, PT = 16, PB = 30;
  const min = Math.min(...values) * 0.92;
  const max = Math.max(...values) * 1.04;
  const x = (i) => PL + (i * (W - PL - PR)) / (values.length - 1);
  const y = (v) => PT + ((max - v) / (max - min)) * (H - PT - PB);
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const v = min + ((max - min) * g) / 4;
    const gy = y(v);
    grid += `<line x1="${PL}" y1="${gy}" x2="${W - PR}" y2="${gy}" stroke="${GRID}" stroke-width="1"/>` +
      `<text x="${PL - 8}" y="${gy + 4}" text-anchor="end" font-size="11" fill="${MUTED}">$${v.toFixed(0)}tn</text>`;
  }
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${PL},${H - PB} ${pts} ${x(values.length - 1).toFixed(1)},${H - PB}`;
  let dots = '';
  values.forEach((v, i) => {
    dots += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${color}" stroke="#fff" stroke-width="1.5"/>` +
      `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="11.5" fill="${MUTED}">${YEARS[i]}</text>`;
  });
  let notes = '';
  for (const a of annotations) {
    const ax = x(a.yearIndex), ay = y(values[a.yearIndex]);
    const tx = Math.min(Math.max(ax - 70, PL), W - PR - 170);
    notes += `<g><line x1="${ax}" y1="${ay - 7}" x2="${ax}" y2="${ay - 22}" stroke="${AMBER}" stroke-width="1.5"/>` +
      `<text x="${tx}" y="${ay - 27}" font-size="12" font-weight="700" fill="${TEAL}">${esc(a.text)}</text></g>`;
  }
  const last = values[values.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(label)} line chart, 2020 to 2025, last value $${last.toFixed(2)} trillion">
    ${grid}
    <polygon points="${area}" fill="${color}" opacity="0.08"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}${notes}
    <text x="${x(values.length - 1)}" y="${y(last) - 13}" text-anchor="end" font-size="13" font-weight="800" fill="${TEAL}">2025: $${last.toFixed(2)}tn</text>
  </svg>`;
}

// --- Sparkline: tiny area chart for KPI cards with a verified series. ---
export function sparkline(values, color = TEAL) {
  const W = 150, H = 18;
  const min = Math.min(...values), max = Math.max(...values);
  const x = (i) => (i * W) / (values.length - 1);
  const y = (v) => 3 + ((max - v) / (max - min || 1)) * (H - 6);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="150" height="${H}" aria-hidden="true">
    <polygon points="0,${H} ${pts} ${W},${H}" fill="${color}" opacity="0.12"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>
  </svg>`;
}

// --- Population pyramid: male bars left, age band centre, female bars right.
// Layout (v3 fix): two FIXED value-label columns sit outside the bars —
// male values right-aligned in [8, 62], female values left-aligned in
// [598, 652]. Bars live in [66, 300] and [360, 594]; the band label sits
// alone in a clear 60px centre column [300, 360], never under a bar.
// Nothing is positioned at a bar end, so a tiny top band (0.1m) can never
// push its label into the band text or a neighbouring row: every band,
// including 100+, always shows its exact value in its own column.
// Row height 19px gives 21 rows of breathing room.
export function pyramid(bands, yearLabel) {
  const W = 660, CX = 330, MAXV = 380, ROW_H = 18, TOP = 24, BAR_H = 14;
  // Clear 60px centre column [CX-30, CX+30] holds the band label alone:
  // male bars live in [66, CX-30], female bars in [CX+30, 594].
  const ML = 66, MR = 594, GAP = 30;
  const scale = (CX - GAP - ML) / MAXV;
  let rows = '';
  const ordered = [...bands].reverse(); // oldest on top
  ordered.forEach((b, i) => {
    const y = TOP + i * ROW_H;
    const mw = Math.max(b.m * scale, b.m > 0 ? 1 : 0);
    const fw = Math.max(b.f * scale, b.f > 0 ? 1 : 0);
    rows += `<rect x="${(CX - GAP - mw).toFixed(1)}" y="${y}" width="${mw.toFixed(1)}" height="${BAR_H}" fill="${TEAL}"/>` +
      `<rect x="${CX + GAP}" y="${y}" width="${fw.toFixed(1)}" height="${BAR_H}" fill="${AMBER}"/>` +
      `<text x="60" y="${y + 11}" text-anchor="end" font-size="11" fill="${TEAL}">${b.m.toFixed(1)}</text>` +
      `<text x="600" y="${y + 11}" font-size="11" fill="#8a6d00">${b.f.toFixed(1)}</text>` +
      `<text x="${CX}" y="${y + 11}" text-anchor="middle" font-size="11" fill="${MUTED}">${esc(b.band)}</text>`;
  });
  const H = TOP + ordered.length * ROW_H + 18;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Age-sex population pyramid, ${yearLabel}, values in millions">
    <text x="34" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">Male (m)</text>
    <text x="${CX}" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">Age</text>
    <text x="626" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">Female (m)</text>
    <line x1="${CX}" y1="22" x2="${CX}" y2="${TOP + ordered.length * ROW_H}" stroke="${GRID}" stroke-width="1"/>
    ${rows}
    <text x="${CX}" y="${H - 6}" text-anchor="middle" font-size="11" fill="${MUTED}">Millions of people per band — ${esc(yearLabel)}</text>
  </svg>`;
}

// --- Tile cartogram colour: pale green -> deep green, highest = darkest. ---
// Single-hue ramp (no amber at the top) so the darkest tile is unambiguous.
export function tileColor(v, min, max) {
  if (v === null || v === undefined || max === min) return '#9db8b4';
  const t = (v - min) / (max - min);
  const stops = [[217, 235, 230], [126, 178, 172], [15, 61, 62]];
  const seg = t < 0.5 ? 0 : 1;
  const f = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
  const a = stops[seg], b = stops[seg + 1];
  const mix = a.map((v0, i) => Math.round(v0 + (b[i] - v0) * f));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

// Dark tiles get white text, light tiles get dark green text.
export function tileTextDark(v, min, max) {
  if (v === null || v === undefined || max === min) return false;
  return (v - min) / (max - min) > 0.55;
}

// Layer range helpers for the cartogram legend.
export function layerMinMax(layerKey) {
  const vals = COUNTRIES.map((c) => layerValue(layerKey, c));
  return [Math.min(...vals), Math.max(...vals)];
}
export function layerRangeText(layerKey) {
  const layer = LAYERS.find((l) => l.key === layerKey);
  const [min, max] = layerMinMax(layerKey);
  const fmt = (c) => layer.fmt(c);
  const lo = COUNTRIES.reduce((a, b) => (layerValue(layerKey, a) <= layerValue(layerKey, b) ? a : b));
  const hi = COUNTRIES.reduce((a, b) => (layerValue(layerKey, a) >= layerValue(layerKey, b) ? a : b));
  return `${fmt(lo)} – ${fmt(hi)}`;
}

// --- Horizontal bar row (regions, rankings). ---
export function barRow(label, valueText, pct, amber = false, sub = '') {
  const w = Math.max(0, Math.min(100, pct));
  return `<div class="bar-row"><span>${esc(label)}</span>
    <span><span class="bar-track" style="display:block"><span class="bar-fill${amber ? ' amber' : ''}" style="display:block;width:${w.toFixed(1)}%"></span></span>
    ${sub ? `<span class="bar-sub">${esc(sub)}</span>` : ''}</span>
    <span class="bar-val">${esc(valueText)}</span></div>`;
}
