// Emberfall Angler — all drawing. A painted lake at every hour: dawn mist, noon sparkle,
// golden dusk and lantern night, with the dock, the angler, fish under the surface, and
// the panels (shop, journal, catch card, day summary) the economy lives in.

import { ANGLER, BAITS, DAY_END, DAY_START, DEPTHS, DOCK, HELP_LINES, RARITIES, SPECIES, SURFACE_Y, TACKLE, VIEW } from './data.js';

const W = VIEW.width;
const H = VIEW.height;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixColor(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

// Sky/water palettes keyed by minute of day; interpolated so the light never jumps.
const PALETTES = [
  { at: 360,  skyTop: '#3a4470', skyMid: '#b06a7e', skyBot: '#ffb37a', waterTop: '#7a6a8e', waterBot: '#1d2c4e', sun: '#ffd9a0', hill: '#4a4468', hillFar: '#6a5a7e' },
  { at: 510,  skyTop: '#5ea8d8', skyMid: '#a8d4ec', skyBot: '#ffe3ae', waterTop: '#4f9db8', waterBot: '#17456b', sun: '#fff0c0', hill: '#3e6b52', hillFar: '#6d9a80' },
  { at: 780,  skyTop: '#3d8fd1', skyMid: '#8fd0f0', skyBot: '#dff4fb', waterTop: '#35a3c4', waterBot: '#0f4066', sun: '#fff7d6', hill: '#35704c', hillFar: '#5f9a72' },
  { at: 1020, skyTop: '#4a86c4', skyMid: '#9fc8e8', skyBot: '#ffe0ae', waterTop: '#3d92b4', waterBot: '#143e63', sun: '#ffe9b0', hill: '#3a6b4c', hillFar: '#64916e' },
  { at: 1140, skyTop: '#4a4a86', skyMid: '#c46a6e', skyBot: '#ffb35c', waterTop: '#8e5a72', waterBot: '#1a2a52', sun: '#ffc46b', hill: '#403c5e', hillFar: '#5e5074' },
  { at: 1190, skyTop: '#232448', skyMid: '#5e4470', skyBot: '#e07b5a', waterTop: '#4a4470', waterBot: '#101c3e', sun: '#ff9a5c', hill: '#2c2a48', hillFar: '#403a5e' },
  { at: 1230, skyTop: '#10142e', skyMid: '#232448', skyBot: '#3a3a63', waterTop: '#232c52', waterBot: '#0a1229', sun: '#e8ecff', hill: '#1a1c36', hillFar: '#262848' },
];

function paletteAt(clock) {
  let a = PALETTES[0]; let b = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++) {
    if (clock >= PALETTES[i].at && clock <= PALETTES[i + 1].at) { a = PALETTES[i]; b = PALETTES[i + 1]; break; }
  }
  const t = clamp((clock - a.at) / Math.max(1, b.at - a.at), 0, 1);
  const out = {};
  for (const key of Object.keys(a)) if (key !== 'at') out[key] = mixColor(a[key], b[key], t);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(16,26,40,${alpha})`;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, { size = 16, color = '#f2ead8', weight = 600, align = 'left', font = 'system-ui, sans-serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function button(ctx, rect, label, { fill = '#e8873c', color = '#fff7ea', size = 16, disabled = false } = {}) {
  ctx.save();
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = disabled ? 'rgba(120,130,140,0.45)' : fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, { size, color: disabled ? '#c8ccd2' : color, align: 'center', weight: 700 });
  ctx.restore();
}

// ---------- layout shared by drawing and click regions ----------
const L = {
  shopBtn: { x: W - 252, y: 16, w: 112, h: 40 },
  journalBtn: { x: W - 128, y: 16, w: 112, h: 40 },
  startBtn: { x: W / 2 - 150, y: 548, w: 300, h: 58 },
  caughtBtn: { x: W / 2 - 140, y: 552, w: 280, h: 50 },
  closeBtn: { x: W - 190, y: 84, w: 110, h: 40 },
  sellBtn: { x: 792, y: 150, w: 330, h: 52 },
  nextDayBtn: { x: W / 2 + 24, y: 556, w: 250, h: 54 },
  summarySellBtn: { x: W / 2 - 274, y: 556, w: 250, h: 54 },
};
function tackleRow(i) { return { x: 128, y: 196 + i * 78, w: 600, h: 68 }; }
function baitRow(i) { return { x: 792, y: 246 + i * 66, w: 330, h: 56 }; }
function baitChip(i) { return { x: 18 + i * 118, y: H - 58, w: 108, h: 42 }; }

export function uiRegions(game) {
  const regions = [];
  if (game.screen === 'title') { regions.push({ id: 'start', ...L.startBtn }); return regions; }
  if (game.overlay === 'shop') {
    regions.push({ id: 'close-overlay', ...L.closeBtn });
    regions.push({ id: 'sell', ...L.sellBtn });
    TACKLE.forEach((track, i) => {
      const row = tackleRow(i);
      regions.push({ id: `tackle:${track.id}`, x: row.x + row.w - 150, y: row.y + 14, w: 134, h: 40 });
    });
    BAITS.forEach((bait, i) => {
      if (bait.price === 0) return;
      const row = baitRow(i);
      regions.push({ id: `baitbuy:${bait.id}`, x: row.x + row.w - 128, y: row.y + 9, w: 114, h: 38 });
    });
    return regions;
  }
  if (game.overlay === 'journal') { regions.push({ id: 'close-overlay', ...L.closeBtn }); return regions; }
  if (game.phase === 'caught') { regions.push({ id: 'caught-continue', ...L.caughtBtn }); return regions; }
  if (game.phase === 'summary') {
    regions.push({ id: 'summary-sell', ...L.summarySellBtn });
    regions.push({ id: 'next-day', ...L.nextDayBtn });
    return regions;
  }
  regions.push({ id: 'shop-open', ...L.shopBtn });
  regions.push({ id: 'journal-open', ...L.journalBtn });
  BAITS.forEach((bait, i) => regions.push({ id: `baitselect:${i}`, ...baitChip(i) }));
  return regions;
}

// ---------- the fish painter ----------
export function drawFish(ctx, x, y, size, dir, species, t, { alpha = 1, silhouette = false } = {}) {
  const len = 64 * size;
  const hgt = len * 0.42;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (species.pattern === 'glow' && !silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.95);
    glow.addColorStop(0, RARITIES[species.rarity].glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.95, 0, Math.PI * 2); ctx.fill();
  }
  const body = silhouette ? 'rgba(10,24,40,0.55)' : species.body;
  const belly = silhouette ? 'rgba(10,24,40,0.55)' : species.belly;
  const fin = silhouette ? 'rgba(10,24,40,0.5)' : species.fin;
  // Tail, wagging.
  ctx.save();
  ctx.translate(-len * 0.42, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.34, -hgt * 0.62, -len * 0.4, -hgt * 0.7);
  ctx.quadraticCurveTo(-len * 0.26, 0, -len * 0.4, hgt * 0.7);
  ctx.quadraticCurveTo(-len * 0.34, hgt * 0.62, 0, 0);
  ctx.fill();
  ctx.restore();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.22, -hgt * 0.58, -len * 0.2, -hgt * 0.42);
  ctx.quadraticCurveTo(-len * 0.48, -hgt * 0.18, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.48, hgt * 0.18, -len * 0.2, hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.22, hgt * 0.58, len * 0.5, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.save();
    ctx.clip();
    if (species.pattern === 'stripes' || species.pattern === 'bands') {
      ctx.fillStyle = 'rgba(30,30,40,0.28)';
      const n = species.pattern === 'stripes' ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const bx = len * (0.28 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(bx, 0, len * 0.045, hgt * 0.55, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'spots' || species.pattern === 'speckles') {
      ctx.fillStyle = species.pattern === 'spots' ? 'rgba(226,84,62,0.75)' : 'rgba(40,40,50,0.4)';
      const n = species.pattern === 'spots' ? 7 : 26;
      for (let i = 0; i < n; i++) {
        const px = len * (0.36 - ((i * 37) % 80) / 100);
        const py = hgt * ((((i * 53) % 70) / 100) - 0.35);
        ctx.beginPath();
        ctx.arc(px, py, (species.pattern === 'spots' ? 0.075 : 0.028) * len, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Gill curve and lateral shine.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = Math.max(1, size * 1.6);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, -hgt * 0.05);
    ctx.quadraticCurveTo(0, -hgt * 0.16, len * 0.44, -hgt * 0.02);
    ctx.stroke();
    ctx.restore();
  }
  // Dorsal + pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.78, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.32, -len * 0.05, -hgt * 0.42);
  ctx.fill();
  ctx.save();
  ctx.translate(len * 0.14, hgt * 0.22);
  ctx.rotate(0.7 + wag * 0.8);
  ctx.beginPath();
  ctx.ellipse(0, hgt * 0.16, len * 0.07, hgt * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!silhouette) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2, len * 0.055), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.12, Math.max(1.2, len * 0.03), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,32,46,0.55)';
    ctx.lineWidth = Math.max(1, size * 1.4);
    ctx.beginPath();
    ctx.arc(len * 0.46, hgt * 0.06, len * 0.07, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- scene ----------
function drawSky(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);
  // Stars fade in as the day dies.
  const nightness = clamp((game.clock - 1140) / 90, 0, 1) + clamp((450 - game.clock) / 90, 0, 0.7);
  if (nightness > 0.03) {
    for (let i = 0; i < 110; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 300;
      const tw = 0.5 + 0.5 * Math.sin(game.time * 2 + i * 1.7);
      ctx.fillStyle = `rgba(255,250,230,${(nightness * tw * 0.85).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, i % 7 === 0 ? 1.8 : 1.1, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sun (or moon) rides an arc across the sky.
  const dayT = clamp((game.clock - DAY_START) / (DAY_END - DAY_START), 0, 1);
  const sunX = lerp(150, W - 170, dayT);
  const sunY = SURFACE_Y - 46 - Math.sin(dayT * Math.PI) * 300;
  const isNight = game.clock > 1195;
  const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 190);
  glow.addColorStop(0, isNight ? 'rgba(220,228,255,0.5)' : 'rgba(255,214,140,0.65)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, isNight ? 24 : 34, 0, Math.PI * 2); ctx.fill();
  if (isNight) {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 20, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds drift; breeze and rain hurry them along.
  const cloudSpeed = game.weather.id === 'breeze' ? 22 : game.weather.id === 'rain' ? 16 : 8;
  const cloudAlpha = game.weather.id === 'sunny' ? 0.75 : 0.92;
  const cloudTint = game.weather.id === 'rain' || game.weather.id === 'overcast' ? 'rgba(90,100,120,' : 'rgba(255,250,244,';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + game.time * cloudSpeed * (0.6 + (i % 3) * 0.3)) % (W + 360)) - 180;
    const cy = 52 + (i * 47) % 170;
    const s = 0.7 + (i % 4) * 0.28;
    ctx.fillStyle = `${cloudTint}${cloudAlpha})`;
    for (const [ox, oy, r] of [[0, 0, 44], [42, 6, 34], [-44, 8, 32], [16, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds by day, gone by lantern light.
  if (game.clock < 1140 && game.weather.id !== 'rain') {
    ctx.strokeStyle = 'rgba(30,40,60,0.75)';
    ctx.lineWidth = 2;
    for (const b of game.birds) {
      const flap = Math.sin(b.phase) * 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 9, b.y + flap);
      ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 9, b.y + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, game, pal) {
  const ridge = (baseY, amp, seed, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, SURFACE_Y + 2);
    for (let x = 0; x <= W; x += 32) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.32;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, SURFACE_Y + 2);
    ctx.closePath();
    ctx.fill();
  };
  ridge(SURFACE_Y - 66, 150, 1.3, pal.hillFar);
  ridge(SURFACE_Y - 18, 92, 4.1, pal.hill);
  // Pine silhouettes along the far shore.
  ctx.fillStyle = pal.hill;
  for (let i = 0; i < 46; i++) {
    const x = 330 + i * 21 + ((i * 37) % 13);
    const hgt = 34 + ((i * 53) % 40);
    const base = SURFACE_Y + 2;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - hgt * 0.3, base);
    ctx.lineTo(x + hgt * 0.3, base);
    ctx.closePath();
    ctx.fill();
  }
  // A tiny far-shore cabin with a lit window at dusk.
  const cx = 1052; const cy = SURFACE_Y - 34;
  ctx.fillStyle = '#6b4a30';
  ctx.fillRect(cx, cy, 64, 34);
  ctx.fillStyle = '#46301e';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 32, cy - 26); ctx.lineTo(cx + 72, cy);
  ctx.closePath(); ctx.fill();
  const lit = game.clock > 1080 || game.clock < 480;
  ctx.fillStyle = lit ? '#ffd94d' : 'rgba(20,30,50,0.7)';
  ctx.fillRect(cx + 12, cy + 12, 13, 13);
  ctx.fillRect(cx + 40, cy + 12, 13, 13);
  if (lit) {
    const g = ctx.createRadialGradient(cx + 32, cy + 18, 2, cx + 32, cy + 18, 60);
    g.addColorStop(0, 'rgba(255,205,90,0.4)'); g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 30, cy - 44, 124, 110);
  }
}

function drawWater(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.25, mixColor('#2a6b96', '#101c3e', clamp((game.clock - 1020) / 210, 0, 1)));
  grad.addColorStop(1, pal.waterBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // Depth band tints + labels down the right edge, so hunting a depth reads at a glance.
  for (const band of DEPTHS) {
    ctx.fillStyle = band.tint;
    ctx.fillRect(0, band.top, W, band.bottom - band.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(340, band.bottom); ctx.lineTo(W - 8, band.bottom); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, band.name.toUpperCase(), W - 14, (band.top + band.bottom) / 2, { size: 11, color: 'rgba(230,245,255,0.55)', align: 'right', weight: 700 });
  }
  // Sun glitter path.
  const dayT = clamp((game.clock - DAY_START) / (DAY_END - DAY_START), 0, 1);
  const sunX = lerp(150, W - 170, dayT);
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 6 + i * 5.4;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(game.time * 1.6 + i * 2.3) * spread * 0.7 + ((i * 89) % 60) - 30;
    const wdt = 12 + ((i * 31) % 30);
    ctx.fillStyle = `rgba(255,226,160,${(0.34 - i * 0.006).toFixed(3)})`;
    rr(ctx, x - wdt / 2, y, wdt, 2.6, 1.3);
    ctx.fill();
  }
  // Surface wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 149 + game.time * (14 + (i % 5) * 5)) % (W + 80)) - 40;
    const y = SURFACE_Y + 4 + (i % 4) * 7;
    ctx.beginPath();
    ctx.arc(x, y, 9 + (i % 3) * 4, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  // Light rays slanting into the shallows by day.
  const rayAlpha = clamp(1 - Math.abs(game.clock - 780) / 420, 0, 1) * 0.13;
  if (rayAlpha > 0.01) {
    ctx.fillStyle = `rgba(255,244,200,${rayAlpha.toFixed(3)})`;
    for (let i = 0; i < 6; i++) {
      const x = 430 + i * 150 + Math.sin(game.time * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 44, SURFACE_Y);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Lake bed: rocks, swaying weed, rising bubbles.
  ctx.fillStyle = 'rgba(12,26,44,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 16 - Math.abs(Math.sin(x * 0.01)) * 22);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 22; i++) {
    const x = 356 + i * 42 + ((i * 29) % 17);
    const hgt = 44 + ((i * 61) % 74);
    const sway = Math.sin(game.time * 1.3 + i * 1.9) * 9;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(70,170,120,0.65)' : 'rgba(46,130,96,0.6)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, H - 8);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 9, H - 8);
    ctx.quadraticCurveTo(x + 9 - sway * 0.3, H - hgt * 0.4, x + 9 - sway * 0.7, H - hgt * 0.72);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const bx = 380 + ((i * 211) % 850);
    const by = H - ((game.time * (16 + (i % 5) * 7) + i * 83) % 240);
    ctx.strokeStyle = 'rgba(220,245,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx + Math.sin(game.time * 2 + i) * 3, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, game) {
  const t = game.time;
  // Posts going into the water.
  ctx.fillStyle = '#4a3423';
  for (const px of [36, 150, 262]) ctx.fillRect(px, DOCK.y + 8, 15, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const px of [36, 150, 262]) ctx.fillRect(px, SURFACE_Y + 16, 15, 3);
  // Planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5636' : '#86623e';
    ctx.fillRect(i * 36, DOCK.y, 34, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(i * 36, DOCK.y + 12, 34, 3);
  }
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(0, DOCK.y + 15, DOCK.w, 9);
  // Tackle box, bucket and the creel basket that fills as you catch.
  ctx.fillStyle = '#b8433a';
  rr(ctx, 58, DOCK.y - 26, 52, 26, 5); ctx.fill();
  ctx.fillStyle = '#8e2f28';
  rr(ctx, 58, DOCK.y - 30, 52, 9, 4); ctx.fill();
  ctx.strokeStyle = '#5d201b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(84, DOCK.y - 30, 13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath();
  ctx.moveTo(268, DOCK.y - 34); ctx.lineTo(306, DOCK.y - 34); ctx.lineTo(300, DOCK.y); ctx.lineTo(274, DOCK.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,32,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(270 + i * 2, DOCK.y - 26 + i * 9); ctx.lineTo(304 - i * 2, DOCK.y - 26 + i * 9); ctx.stroke(); }
  if (game.creel.length > 0) {
    const top = game.creel[game.creel.length - 1];
    const sp = SPECIES.find((s) => s.id === top.speciesId);
    if (sp) drawFish(ctx, 287, DOCK.y - 38, 0.52, 1, sp, t);
    text(ctx, `×${game.creel.length}`, 310, DOCK.y - 52, { size: 15, color: '#ffe9b0', weight: 800 });
  }
  // Lantern on a post: owned lanterns glow, brighter as dark falls.
  const hasLantern = game.tackle.lantern > 0;
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(126, DOCK.y - 118, 8, 118);
  ctx.fillRect(126, DOCK.y - 118, 34, 7);
  const dark = clamp((game.clock - 1020) / 180, 0, 1);
  if (hasLantern) {
    const flicker = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
    const g = ctx.createRadialGradient(152, DOCK.y - 92, 4, 152, DOCK.y - 92, 130 + dark * 90);
    g.addColorStop(0, `rgba(255,196,92,${(0.55 * flicker).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g;
    ctx.fillRect(152 - 230, DOCK.y - 92 - 230, 460, 460);
  }
  ctx.fillStyle = hasLantern ? '#ffd94d' : '#8a94a2';
  rr(ctx, 141, DOCK.y - 106, 22, 28, 5); ctx.fill();
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2.4;
  rr(ctx, 141, DOCK.y - 106, 22, 28, 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(152, DOCK.y - 106); ctx.lineTo(152, DOCK.y - 114); ctx.stroke();

  drawAngler(ctx, game);
}

function drawAngler(ctx, game) {
  const t = game.time;
  const x = ANGLER.x;
  const feet = ANGLER.feetY;
  const bob = Math.sin(t * 1.7) * 1.6;
  const hipY = feet - 74 + bob * 0.4;
  const shoulderY = feet - 128 + bob;
  ctx.save();
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3c4a5e'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, feet - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 20, feet - 8); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  rr(ctx, x - 26, feet - 9, 24, 9, 4); ctx.fill();
  rr(ctx, x + 12, feet - 9, 24, 9, 4); ctx.fill();
  // Coat.
  const coat = ctx.createLinearGradient(x, shoulderY, x, hipY + 16);
  coat.addColorStop(0, '#d96f3c');
  coat.addColorStop(1, '#b34f26');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 21, shoulderY + 6);
  ctx.quadraticCurveTo(x, shoulderY - 8, x + 23, shoulderY + 8);
  ctx.quadraticCurveTo(x + 27, hipY + 4, x + 20, hipY + 18);
  ctx.lineTo(x - 18, hipY + 18);
  ctx.quadraticCurveTo(x - 25, hipY, x - 21, shoulderY + 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,230,190,0.85)';
  ctx.fillRect(x - 2, shoulderY + 10, 4, 46);
  // Scarf streaming in the lake breeze.
  const flutter = Math.sin(t * 5.2) * 6;
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 6, shoulderY + 2);
  ctx.quadraticCurveTo(x - 34, shoulderY + 8 + flutter, x - 56, shoulderY + 22 + flutter * 1.6);
  ctx.stroke();
  // Head, hat.
  ctx.fillStyle = '#f0bd8e';
  ctx.beginPath(); ctx.arc(x + 4, shoulderY - 24, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(x + 15, shoulderY - 26, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(122,74,43,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 12, shoulderY - 17, 5, 0.2, 1.7); ctx.stroke();
  ctx.fillStyle = '#4f6b4a';
  ctx.beginPath(); ctx.ellipse(x + 3, shoulderY - 38, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3, shoulderY - 39, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e8873c';
  ctx.fillRect(x - 13, shoulderY - 43, 32, 5);
  // Arms reaching to the rod grip; the rod bends with the fight.
  const tip = game.rodTip();
  const gripX = x + 40; const gripY = shoulderY + 26;
  const hand2X = x + 62; const hand2Y = shoulderY + 16;
  ctx.strokeStyle = '#c45f30'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 14, shoulderY + 12); ctx.quadraticCurveTo(x + 34, shoulderY + 30, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, shoulderY + 8); ctx.quadraticCurveTo(x + 44, shoulderY + 6, hand2X, hand2Y); ctx.stroke();
  ctx.fillStyle = '#f0bd8e';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand2X, hand2Y, 6, 0, Math.PI * 2); ctx.fill();
  // Rod: a tapered curve from grip through a bent middle to the tip.
  const midX = (gripX + tip.x) / 2 + 6;
  const midY = (gripY + tip.y) / 2 - 26 + game.rodBend * 30;
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 26, gripY + 12); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.strokeStyle = game.tackle.rod >= 2 ? '#37424e' : '#8a6238';
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(gripX, gripY - 2); ctx.quadraticCurveTo(midX, midY - 2, tip.x, tip.y - 1); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a5a24'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 13, 9, 0, Math.PI * 2); ctx.stroke();
  const crank = game.phase === 'fight' ? t * 14 : 0.8;
  ctx.beginPath();
  ctx.moveTo(gripX + 4, gripY + 13);
  ctx.lineTo(gripX + 4 + Math.cos(crank) * 13, gripY + 13 + Math.sin(crank) * 13);
  ctx.stroke();
  ctx.restore();
}

function drawLineAndTackle(ctx, game) {
  const tip = game.rodTip();
  const t = game.time;
  ctx.save();
  ctx.strokeStyle = 'rgba(245,250,255,0.85)';
  ctx.lineWidth = 1.6;
  if (game.screen === 'title') {
    // Decorative cast on the title screen: line out, bobber riding, lure below.
    const bx = 856; const by = SURFACE_Y + 2 + Math.sin(t * 1.8) * 2.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 60, bx, by);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245,250,255,0.4)';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(t) * 5, SURFACE_Y + 96); ctx.stroke();
    drawBobber(ctx, bx, by, 0);
    drawLure(ctx, bx + Math.sin(t) * 5, SURFACE_Y + 96, game.bait().color, t);
    ctx.restore();
    return;
  }
  if (game.phase === 'aim' || game.phase === 'charge') {
    // Short dangling line from the tip, lure swinging.
    const swing = Math.sin(t * 2.4) * 7;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8 + swing * 0.4, tip.y + 34, tip.x + 12 + swing, tip.y + 62);
    ctx.stroke();
    drawLure(ctx, tip.x + 12 + swing, tip.y + 66, game.bait().color, t);
    if (game.phase === 'charge' || game.phase === 'aim') drawAimArc(ctx, game, tip);
  } else if (game.phase === 'cast') {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + game.bobber.x) / 2, Math.min(tip.y, game.bobber.y) - 46, game.bobber.x, game.bobber.y);
    ctx.stroke();
    drawBobber(ctx, game.bobber.x, game.bobber.y, 0);
  } else if (game.phase === 'wait' || game.phase === 'bite') {
    const bx = game.bobber.x;
    const by = SURFACE_Y + 2 + Math.sin(t * 2.1) * 2 - game.bobber.dip * 13;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 54, bx, by);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245,250,255,0.45)';
    const sway = Math.sin(t * 1.4) * 6;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + sway, (by + game.lureY) / 2, bx + sway * 0.6, game.lureY);
    ctx.stroke();
    drawBobber(ctx, bx, by, game.bobber.dip);
    drawLure(ctx, bx + sway * 0.6, game.lureY, game.bait().color, t);
    if (game.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 18) * 0.14;
      ctx.save();
      ctx.translate(bx, by - 56);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b8861e'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, '!', 0, 2, { size: 30, color: '#7a4a00', align: 'center', weight: 900 });
      ctx.restore();
      text(ctx, 'HOOK IT!  Click / Space', bx, by - 94, { size: 19, color: '#ffe9b0', align: 'center', weight: 800 });
    }
  } else if (game.phase === 'fight' && game.fight) {
    const f = game.fight;
    const tension = f.tension;
    ctx.strokeStyle = tension > 0.8 ? 'rgba(255,110,90,0.95)' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = 1.6 + tension * 1.2;
    const sag = (1 - clamp(tension, 0, 1)) * 42;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.fishX) / 2, (tip.y + f.fishY) / 2 + sag, f.fishX + 26, f.fishY - 6);
    ctx.stroke();
    const sp = game.hooked.species;
    const size = clamp(0.75 + game.hooked.kg * 0.14, 0.8, 2.1);
    drawFish(ctx, f.fishX, f.fishY, size, -1, sp, t * 1.7);
    if (f.jump > 0.25) {
      ctx.strokeStyle = 'rgba(230,248,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.fishX, SURFACE_Y + 6, 26 + f.jump * 20, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath(); ctx.arc(0, -2.5, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-1.6, -17, 3.2, 11);
  if (dip > 0.3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 5, 16 + dip * 14, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawLure(ctx, x, y, color, t) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
  glow.addColorStop(0, 'rgba(255,240,190,0.55)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.35);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(4, 6, 5, -0.4, Math.PI * 1.25); ctx.stroke();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(4.5, -1, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawAimArc(ctx, game, tip) {
  const power = game.phase === 'charge' ? game.power : 0.45;
  const speed = (430 + power * 620) * game.rodStats().cast;
  let x = tip.x; let y = tip.y;
  let vx = Math.cos(game.aimAngle) * speed;
  let vy = Math.sin(game.aimAngle) * speed;
  const dt = 0.055;
  for (let i = 0; i < 42; i++) {
    vy += 980 * dt; x += vx * dt; y += vy * dt;
    if (y >= SURFACE_Y) break;
    if (i % 2 === 0) {
      ctx.fillStyle = `rgba(255,240,200,${(0.85 - i * 0.016).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,217,77,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(clamp(x, 392, 1216), SURFACE_Y + 5, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  if (game.phase === 'charge') {
    const bx = ANGLER.x - 64; const by = ANGLER.feetY - 236;
    panel(ctx, bx - 12, by - 34, 190, 66, 0.72);
    text(ctx, 'CAST POWER', bx + 83, by - 16, { size: 13, color: '#ffe9b0', align: 'center', weight: 800 });
    rr(ctx, bx, by, 166, 17, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    const grad = ctx.createLinearGradient(bx, 0, bx + 166, 0);
    grad.addColorStop(0, '#7ee2a0'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#ff7a5c');
    rr(ctx, bx, by, 166 * game.power, 17, 8);
    ctx.fillStyle = grad; ctx.fill();
    text(ctx, 'release to throw!', bx + 83, by + 27, { size: 12.5, color: '#d8e6f2', align: 'center' });
  } else {
    text(ctx, 'Hold mouse / Space to charge your cast', 640, SURFACE_Y - 34, { size: 17, color: 'rgba(255,247,230,0.92)', align: 'center', weight: 700 });
  }
}

function drawWeatherFx(ctx, game) {
  const t = game.time;
  if (game.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 97 + t * 190) % (W + 60)) - 30;
      const y = ((i * 61 + t * 560) % (SURFACE_Y + 30));
      ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15);
    }
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const x = (i * 173 + Math.floor(t * 2.2) * 61) % W;
      const r = 4 + ((t * 26 + i * 7) % 15);
      ctx.strokeStyle = 'rgba(220,245,255,0.4)';
      ctx.beginPath(); ctx.ellipse(x, SURFACE_Y + 8 + (i % 5) * 9, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (game.weather.id === 'mist') {
    for (let i = 0; i < 5; i++) {
      const y = SURFACE_Y - 66 + i * 26;
      const x = Math.sin(t * 0.12 + i * 2) * 90;
      const g = ctx.createLinearGradient(0, y - 22, 0, y + 22);
      g.addColorStop(0, 'rgba(240,246,250,0)');
      g.addColorStop(0.5, 'rgba(240,246,250,0.34)');
      g.addColorStop(1, 'rgba(240,246,250,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 120, y - 22, W + 240, 44);
    }
  }
  if (game.weather.id === 'breeze') {
    for (let i = 0; i < 16; i++) {
      const x = ((i * 211 + t * (60 + (i % 4) * 22)) % (W + 80)) - 40;
      const y = 150 + ((i * 67) % 280) + Math.sin(t * 2.4 + i * 2) * 16;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.fillStyle = i % 3 ? 'rgba(140,200,120,0.8)' : 'rgba(240,190,110,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // Fireflies once the light goes.
  const dark = clamp((game.clock - 1090) / 120, 0, 1);
  if (dark > 0.05) {
    for (let i = 0; i < 26; i++) {
      const x = 340 + ((i * 167) % 900) + Math.sin(t * 0.7 + i * 2.4) * 26;
      const y = SURFACE_Y - 24 - ((i * 43) % 120) + Math.cos(t * 0.9 + i) * 12;
      const blink = Math.max(0, Math.sin(t * 2.2 + i * 1.9));
      ctx.fillStyle = `rgba(255,240,150,${(dark * blink * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------- HUD ----------
function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8861e'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'c', x, y + 0.5, { size: r * 1.15, color: '#7a5410', align: 'center', weight: 900 });
}

function drawHud(ctx, game) {
  // Top-left: day, clock with a sun-arc, weather.
  panel(ctx, 16, 16, 322, 64, 0.78);
  text(ctx, `Day ${game.day}`, 34, 38, { size: 21, weight: 800, color: '#ffe9b0' });
  text(ctx, game.clockLabel(), 116, 38, { size: 21, weight: 800 });
  text(ctx, game.weather.name, 196, 38, { size: 15, color: '#bcd8ea' });
  const dayT = clamp((game.clock - DAY_START) / (DAY_END - DAY_START), 0, 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(64, 74, 30, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + dayT * Math.PI;
  ctx.fillStyle = game.clock > 1140 ? '#ffb37a' : '#ffd94d';
  ctx.beginPath(); ctx.arc(64 + Math.cos(ang) * 30, 74 + Math.sin(ang) * 30, 5.5, 0, Math.PI * 2); ctx.fill();
  rr(ctx, 108, 63, 212, 9, 4.5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const grad = ctx.createLinearGradient(108, 0, 320, 0);
  grad.addColorStop(0, '#ffb37a'); grad.addColorStop(0.5, '#7ec8e8'); grad.addColorStop(1, '#8a6ab8');
  rr(ctx, 108, 63, 212 * dayT, 9, 4.5);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, game.timePhase().toUpperCase(), 322, 67, { size: 11, color: '#bcd8ea', align: 'right', weight: 800 });

  // Coins + creel, then shop/journal buttons.
  panel(ctx, W - 560, 16, 292, 64, 0.78);
  coinIcon(ctx, W - 532, 38, 11);
  text(ctx, `${game.coins}`, W - 514, 38, { size: 22, weight: 800, color: '#ffd94d' });
  text(ctx, `Creel ${game.creel.length}/${game.creelCapacity()}`, W - 430, 38, { size: 17, weight: 700 });
  text(ctx, `Day worth ${game.dayWorth()}c · caught ${game.stats.caught}`, W - 532, 64, { size: 13.5, color: '#bcd8ea' });
  button(ctx, L.shopBtn, 'Shop  (B)', { fill: '#2e7d6b' });
  button(ctx, L.journalBtn, 'Journal  (J)', { fill: '#4a5a8e' });

  // Quest tracker, right side.
  if (!game.overlay && game.phase !== 'summary') {
    const qx = W - 300; const qy = 94;
    panel(ctx, qx, qy, 284, 34 + game.quests.length * 40, 0.68);
    text(ctx, 'TODAY’S QUESTS', qx + 16, qy + 19, { size: 12.5, color: '#ffe9b0', weight: 800 });
    game.quests.forEach((q, i) => {
      const y = qy + 48 + i * 40;
      const progress = game.questProgress(q);
      text(ctx, q.done ? '✓' : '•', qx + 16, y, { size: 15, color: q.done ? '#7ee2a0' : '#8fb6cc', weight: 900 });
      text(ctx, q.text, qx + 34, y, { size: 13.5, color: q.done ? '#9ad8ae' : '#eef4fa' });
      text(ctx, `${Math.min(progress, q.target)}/${q.target}  +${q.reward}c`, qx + 268, y, { size: 12.5, color: '#ffd94d', align: 'right', weight: 700 });
      rr(ctx, qx + 34, y + 13, 234, 5, 2.5);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
      rr(ctx, qx + 34, y + 13, 234 * clamp(progress / q.target, 0, 1), 5, 2.5);
      ctx.fillStyle = q.done ? '#7ee2a0' : '#e8a33c'; ctx.fill();
    });
  }

  // Bait chips, bottom-left.
  BAITS.forEach((bait, i) => {
    const chip = baitChip(i);
    const selected = i === game.baitIndex;
    const stock = game.baitStock[bait.id];
    rr(ctx, chip.x, chip.y, chip.w, chip.h, 10);
    ctx.fillStyle = selected ? 'rgba(232,135,60,0.92)' : 'rgba(16,26,40,0.78)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = selected ? 2.2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.arc(chip.x + 16, chip.y + 15, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1} ${['Worm', 'Cricket', 'Shiner', 'Glow Grub', 'Ember Moth'][i]}`, chip.x + 27, chip.y + 15, { size: 12, weight: 700, color: selected ? '#fff7ea' : '#e6eef6' });
    text(ctx, stock === Infinity ? 'endless' : `× ${stock}`, chip.x + 27, chip.y + 32, { size: 11.5, color: selected ? '#ffe9b0' : '#9fc0d4' });
    if (bait.rarityBoost > 0) text(ctx, '★'.repeat(Math.round(bait.rarityBoost)), chip.x + chip.w - 8, chip.y + 32, { size: 10, color: '#ffd94d', align: 'right' });
  });

  // Context hint, bottom-right.
  const hints = {
    aim: 'Mouse aim · hold to charge · B shop · J journal · N end day · M mute',
    charge: 'Release to cast — farther water, rarer fish',
    cast: '…',
    wait: 'W / S move the lure between depth bands · click to reel in',
    bite: 'Click / Space NOW to set the hook!',
    fight: 'HOLD to reel · release when it surges red or the line snaps',
    caught: 'Space to keep fishing',
    summary: 'Sell the creel, then start tomorrow',
  };
  text(ctx, hints[game.phase] ?? '', W - 18, H - 24, { size: 14.5, color: 'rgba(238,246,252,0.9)', align: 'right', weight: 600 });
}

function drawFightUi(ctx, game) {
  const f = game.fight;
  const bx = W / 2 - 270; const by = H - 118;
  panel(ctx, bx - 18, by - 52, 576, 108, 0.82);
  const surging = f.surging > 0;
  const warn = f.surgeWarn > 0 && !surging;
  const label = surging ? 'IT’S SURGING — RELEASE!' : warn ? 'It’s gathering itself…' : 'HOLD to reel it in';
  text(ctx, label, W / 2, by - 30, { size: 20, weight: 900, align: 'center', color: surging ? '#ff8a70' : warn ? '#ffd94d' : '#bfe8c8' });
  // Tension bar with safe / risky / snap zones.
  text(ctx, 'LINE TENSION', bx, by - 2, { size: 11.5, color: '#bcd8ea', weight: 800 });
  const tw = 540;
  const zones = [[0, 0.55, '#3fae6a'], [0.55, 0.8, '#e8c33c'], [0.8, 1, '#e04a3a']];
  for (const [from, to, color] of zones) {
    rr(ctx, bx + tw * from, by + 8, tw * (to - from), 17, 6);
    ctx.fillStyle = color; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  }
  rr(ctx, bx, by + 8, tw * clamp(f.tension, 0, 1), 17, 6);
  ctx.fillStyle = f.tension > 0.8 ? '#ff5a40' : f.tension > 0.55 ? '#ffd94d' : '#7ee2a0';
  ctx.fill();
  const mx = bx + tw * clamp(f.tension, 0, 1);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(mx, by + 4); ctx.lineTo(mx - 6, by - 5); ctx.lineTo(mx + 6, by - 5); ctx.closePath(); ctx.fill();
  // Distance bar: fish icon swimming toward the dock.
  text(ctx, 'DISTANCE TO DOCK', bx, by + 40, { size: 11.5, color: '#bcd8ea', weight: 800 });
  rr(ctx, bx, by + 48, tw, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const frac = clamp(1 - f.dist / f.maxDist, 0, 1);
  rr(ctx, bx, by + 48, tw * frac, 10, 5);
  ctx.fillStyle = '#5ec8ff'; ctx.fill();
  text(ctx, `${f.dist.toFixed(1)} m`, bx + tw, by + 40, { size: 13, color: '#bfe8ff', align: 'right', weight: 800 });
  if (f.stamina <= 0) text(ctx, 'It’s tiring…', bx + tw / 2, by + 40, { size: 13, color: '#9ad8ae', align: 'center', weight: 700 });
}

function drawDepthMeter(ctx, game) {
  if (game.phase !== 'wait' && game.phase !== 'bite') return;
  const x = W - 54;
  panel(ctx, x - 14, SURFACE_Y - 8, 62, H - SURFACE_Y - 66, 0.6);
  for (const band of DEPTHS) {
    text(ctx, band.name.split(' ')[0].slice(0, 4).toUpperCase(), x + 17, (band.top + band.bottom) / 2, { size: 10, color: 'rgba(220,240,255,0.75)', align: 'center', weight: 800 });
  }
  const y = clamp(game.lureY, SURFACE_Y + 14, H - 84);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x - 20, y - 7); ctx.lineTo(x - 20, y + 7); ctx.closePath(); ctx.fill();
  drawLure(ctx, x + 17, y, game.bait().color, game.time);
  const band = DEPTHS[game.depthIndexAt(game.lureY)];
  text(ctx, band.name, game.bobber.x, game.lureY + 34, { size: 14, color: 'rgba(255,233,176,0.95)', align: 'center', weight: 700 });
}

function drawToastAndFloaters(ctx, game) {
  if (game.toast) {
    const alpha = clamp(game.toast.t, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 17px system-ui, sans-serif';
    const wdt = Math.min(W - 120, ctx.measureText(game.toast.text).width + 44);
    panel(ctx, W / 2 - wdt / 2, 92, wdt, 42, 0.85);
    text(ctx, game.toast.text, W / 2, 114, { size: 17, align: 'center', color: '#fff3da' });
    ctx.restore();
  }
  for (const f of game.floaters) {
    const alpha = clamp(1 - f.t / f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, { size: f.size ?? 20, color: f.color, align: 'center', weight: 900, alpha });
  }
}

// ---------- overlays ----------
function stars(ctx, x, y, rarity, size = 20) {
  const r = RARITIES[rarity];
  text(ctx, '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), x, y, { size, color: r.color, align: 'center', weight: 900 });
}

function drawTitle(ctx, game) {
  const t = game.time;
  ctx.fillStyle = 'rgba(10,18,34,0.28)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERFALL ANGLER', W / 2, 128, { size: 74, weight: 900, align: 'center', color: '#fff3da', font: 'Georgia, "Times New Roman", serif' });
  text(ctx, 'A day of fishing on Glassmere Lake — cast far, sink deep, mind the surge.', W / 2, 178, { size: 20, align: 'center', color: '#ffe9b0' });
  panel(ctx, W / 2 - 330, 212, 660, 196, 0.82);
  text(ctx, 'HOW TO FISH', W / 2, 240, { size: 15, align: 'center', color: '#ffd94d', weight: 900 });
  HELP_LINES.forEach(([key, line], i) => {
    const y = 272 + i * 24;
    text(ctx, key, W / 2 - 300, y, { size: 15.5, color: '#ffd94d', weight: 800 });
    text(ctx, line, W / 2 - 196, y, { size: 15.5, color: '#eef4fa' });
  });
  const discovered = Object.keys(game.collection).length;
  text(ctx, `18 species hide in four depth bands · dawn and dusk bite hardest · the abyss keeps a legend`, W / 2, 446, { size: 15.5, align: 'center', color: '#cfe4f2' });
  if (game.bestDayWorth > 0 || discovered > 0) {
    text(ctx, `Best day worth ${game.bestDayWorth} coins · species discovered ${discovered}/18 · Day ${game.day}`, W / 2, 474, { size: 15, align: 'center', color: '#9fc0d4' });
  }
  const pulse = 1 + Math.sin(t * 3.2) * 0.02;
  ctx.save();
  ctx.translate(W / 2, L.startBtn.y + L.startBtn.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-W / 2, -(L.startBtn.y + L.startBtn.h / 2));
  button(ctx, L.startBtn, 'Start fishing  (Enter)', { size: 21 });
  ctx.restore();
  text(ctx, 'Keyboard + mouse · works offline · progress saves on this device', W / 2, 640, { size: 13.5, align: 'center', color: 'rgba(220,238,250,0.8)' });
}

function drawCaught(ctx, game) {
  const c = game.lastCatch;
  if (!c) return;
  const sp = c.species;
  const r = RARITIES[c.rarity];
  ctx.fillStyle = 'rgba(8,14,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 300; const y = 104;
  panel(ctx, x, y, 600, 500, 0.94);
  text(ctx, c.trophy ? 'TROPHY CATCH!' : 'CAUGHT!', W / 2, y + 44, { size: 34, weight: 900, align: 'center', color: '#ffe9b0', font: 'Georgia, serif' });
  // The fish, big and proud, over a ripple.
  ctx.strokeStyle = 'rgba(140,210,240,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(W / 2, y + 226, 190, 20, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(W / 2, y + 226, 130, 13, 0, 0, Math.PI * 2); ctx.stroke();
  const size = clamp(1.7 + c.kg * 0.22, 1.8, 3.4);
  drawFish(ctx, W / 2, y + 168 + Math.sin(game.time * 2.6) * 5, size, 1, sp, game.time * 1.4);
  if (c.isNew) {
    rr(ctx, W / 2 + 128, y + 86, 132, 32, 16);
    ctx.fillStyle = '#2e7d6b'; ctx.fill();
    text(ctx, 'NEW SPECIES!', W / 2 + 194, y + 103, { size: 14, align: 'center', weight: 900, color: '#eafff2' });
  }
  text(ctx, sp.name, W / 2, y + 272, { size: 32, weight: 900, align: 'center', color: r.color, font: 'Georgia, serif' });
  stars(ctx, W / 2, y + 304, c.rarity, 21);
  text(ctx, `${r.name} · ${c.kg.toFixed(2)} kg · from ${DEPTHS[c.depth].name}${c.perfect ? ' · perfect hook +15%' : ''}`, W / 2, y + 334, { size: 16.5, align: 'center', color: '#d8e6f2' });
  text(ctx, `“${sp.blurb}”`, W / 2, y + 364, { size: 15, align: 'center', color: '#9fc0d4', font: 'Georgia, serif' });
  coinIcon(ctx, W / 2 - 86, y + 402, 12);
  text(ctx, `worth ${c.value} coins`, W / 2 - 66, y + 402, { size: 21, weight: 900, color: '#ffd94d' });
  text(ctx, `Creel ${game.creel.length}/${game.creelCapacity()} · catch #${game.stats.caught} today · day worth ${game.dayWorth()} coins`, W / 2, y + 434, { size: 15.5, align: 'center', color: '#bfe8c8', weight: 700 });
  button(ctx, L.caughtBtn, 'Keep fishing  (Space)', { size: 18 });
}

function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 96, 64, 1088, 592, 0.96);
  text(ctx, 'Dockside Shop', 128, 106, { size: 32, weight: 900, color: '#ffe9b0', font: 'Georgia, serif' });
  text(ctx, 'Sell the creel, upgrade the tackle, stock the good bait.', 128, 140, { size: 15.5, color: '#9fc0d4' });
  coinIcon(ctx, 856, 104, 12);
  text(ctx, `${game.coins} coins`, 876, 104, { size: 22, weight: 900, color: '#ffd94d' });
  button(ctx, L.closeBtn, 'Close  (B)', { fill: '#4a5a8e' });
  text(ctx, 'TACKLE', 128, 176, { size: 14, color: '#ffd94d', weight: 900 });
  TACKLE.forEach((track, i) => {
    const row = tackleRow(i);
    const level = game.tackle[track.id];
    const current = track.levels[level];
    const next = track.levels[level + 1];
    rr(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
    text(ctx, track.name, row.x + 18, row.y + 20, { size: 16.5, weight: 900, color: '#ffe9b0' });
    for (let p = 0; p < track.levels.length; p++) {
      ctx.fillStyle = p <= level ? '#e8a33c' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(row.x + 118 + p * 17, row.y + 20, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, current.name, row.x + 18, row.y + 46, { size: 14.5, color: '#eef4fa', weight: 700 });
    text(ctx, next ? `→ ${next.name}` : 'best in the valley', row.x + 238, row.y + 46, { size: 14.5, color: '#9ad8ae' });
    text(ctx, track.blurb, row.x + 176, row.y + 20, { size: 12, color: '#8fb6cc' });
    const btn = { x: row.x + row.w - 150, y: row.y + 14, w: 134, h: 40 };
    if (next) button(ctx, btn, `Buy · ${next.price}c`, { size: 15, disabled: game.coins < next.price, fill: '#2e7d6b' });
    else button(ctx, btn, 'MAX', { size: 15, disabled: true });
  });
  text(ctx, 'MARKET', 792, 176, { size: 14, color: '#ffd94d', weight: 900 });
  const sellValue = game.creelValue();
  button(ctx, L.sellBtn, game.creel.length ? `Sell ${game.creel.length} fish · +${sellValue} coins` : 'Creel is empty', { size: 17, disabled: game.creel.length === 0 });
  text(ctx, `Day worth so far: ${game.dayWorth()} coins (sold ${game.stats.soldCoins}c + creel ${sellValue}c)`, 792, 222, { size: 13.5, color: '#bcd8ea' });
  BAITS.forEach((bait, i) => {
    const row = baitRow(i);
    rr(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.arc(row.x + 24, row.y + 28, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, bait.name, row.x + 46, row.y + 19, { size: 15.5, weight: 800 });
    const stock = game.baitStock[bait.id];
    const detail = bait.price === 0 ? 'endless · humble but honest' : `× ${stock} · ${'★'.repeat(Math.round(bait.rarityBoost))} rare pull`;
    text(ctx, detail, row.x + 46, row.y + 41, { size: 12.5, color: '#9fc0d4' });
    if (bait.price > 0) {
      const btn = { x: row.x + row.w - 128, y: row.y + 9, w: 114, h: 38 };
      button(ctx, btn, `5 for ${bait.price * 5}c`, { size: 14.5, disabled: game.coins < bait.price * 5, fill: '#2e7d6b' });
    }
  });
}

function drawJournal(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 96, 64, 1088, 592, 0.96);
  text(ctx, 'Fishing Journal', 128, 106, { size: 32, weight: 900, color: '#ffe9b0', font: 'Georgia, serif' });
  text(ctx, `Day ${game.day} · ${game.weather.name} · what the day was worth, and everything still hiding`, 128, 140, { size: 15.5, color: '#9fc0d4' });
  button(ctx, L.closeBtn, 'Close  (J)', { fill: '#4a5a8e' });
  // Left: today's catch log.
  text(ctx, 'TODAY’S CATCH LOG', 128, 176, { size: 14, color: '#ffd94d', weight: 900 });
  if (game.log.length === 0) {
    text(ctx, 'Nothing yet. The lake is keeping its secrets — for now.', 128, 214, { size: 15, color: '#9fc0d4' });
  }
  game.log.slice(-11).forEach((entry, i) => {
    const y = 208 + i * 33;
    const sp = SPECIES.find((s) => s.id === entry.speciesId);
    if (sp) drawFish(ctx, 162, y, 0.5, 1, sp, game.time);
    text(ctx, entry.time, 206, y, { size: 13.5, color: '#8fb6cc' });
    text(ctx, entry.name, 262, y, { size: 15, weight: 700, color: RARITIES[entry.rarity].color });
    text(ctx, `${entry.kg.toFixed(2)} kg`, 500, y, { size: 14, color: '#d8e6f2', align: 'right' });
    text(ctx, `${entry.value}c`, 566, y, { size: 14.5, color: '#ffd94d', align: 'right', weight: 800 });
  });
  const ly = 208 + Math.min(11, Math.max(1, game.log.length)) * 33 + 12;
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(128, ly); ctx.lineTo(566, ly); ctx.stroke();
  text(ctx, `Caught ${game.stats.caught} · sold ${game.stats.soldCoins}c · creel worth ${game.creelValue()}c`, 128, ly + 26, { size: 15.5, weight: 700 });
  text(ctx, `DAY WORTH: ${game.dayWorth()} coins`, 128, ly + 56, { size: 20, weight: 900, color: '#ffd94d' });
  // Right: species collection.
  text(ctx, `SPECIES OF GLASSMERE  ${Object.keys(game.collection).length}/18`, 620, 176, { size: 14, color: '#ffd94d', weight: 900 });
  SPECIES.forEach((sp, i) => {
    const col = i % 3; const rowI = Math.floor(i / 3);
    const x = 620 + col * 178; const y = 216 + rowI * 66;
    const seen = game.collection[sp.id];
    rr(ctx, x, y - 27, 166, 56, 10);
    ctx.fillStyle = seen ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = seen ? RARITIES[sp.rarity].color : 'rgba(255,255,255,0.1)';
    ctx.globalAlpha = seen ? 0.75 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawFish(ctx, x + 40, y - 4, 0.62, 1, sp, game.time, { silhouette: !seen });
    text(ctx, seen ? sp.name : '???', x + 80, y - 13, { size: sp.name.length > 15 ? 10.5 : 12.5, weight: 800, color: seen ? RARITIES[sp.rarity].color : '#6d8296' });
    text(ctx, seen ? `×${seen.count} · best ${seen.bestKg.toFixed(1)}kg` : `${DEPTHS[sp.depth].name}`, x + 82, y + 8, { size: 11, color: '#8fb6cc' });
  });
}

function drawSummary(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,28,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360; const y = 78;
  panel(ctx, x, y, 720, 556, 0.96);
  text(ctx, `Day ${game.day} — Lanterns On`, W / 2, y + 48, { size: 34, weight: 900, align: 'center', color: '#ffe9b0', font: 'Georgia, serif' });
  text(ctx, `The lake goes dark and the ${game.weather.name.toLowerCase()} settles. Here is what the day was worth.`, W / 2, y + 84, { size: 15.5, align: 'center', color: '#9fc0d4' });
  const rows = [
    ['Fish landed', `${game.stats.caught}`],
    ['Casts made', `${game.stats.casts}`],
    ['Perfect hooks', `${game.stats.perfectHooks}`],
    ['Heaviest fish', game.stats.heaviestKg ? `${game.stats.heaviestKg.toFixed(2)} kg` : '—'],
    ['Rare or better', `${game.stats.rareCaught}`],
    ['Escaped / snapped', `${game.stats.escaped} / ${game.stats.snapped}`],
    ['Coins from sales', `${game.stats.soldCoins}c`],
    ['Still in the creel', `${game.creel.length} fish · ${game.creelValue()}c`],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 2; const rowI = Math.floor(i / 2);
    const rx = x + 64 + col * 330; const ry = y + 132 + rowI * 46;
    text(ctx, label, rx, ry, { size: 15.5, color: '#bcd8ea' });
    text(ctx, value, rx + 262, ry, { size: 17, weight: 900, align: 'right', color: '#eef4fa' });
  });
  ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 64, y + 326); ctx.lineTo(x + 656, y + 326); ctx.stroke();
  text(ctx, 'DAY WORTH', W / 2, y + 356, { size: 14, align: 'center', color: '#ffd94d', weight: 900 });
  text(ctx, `${game.dayWorth()} coins`, W / 2, y + 392, { size: 40, align: 'center', weight: 900, color: '#ffd94d', font: 'Georgia, serif' });
  text(ctx, `Best day: ${game.bestDayWorth} coins · wallet: ${game.coins} coins · species found: ${Object.keys(game.collection).length}/18`, W / 2, y + 428, { size: 15, align: 'center', color: '#bcd8ea' });
  const questLine = game.quests.map((q) => `${q.done ? '✓' : '·'} ${q.text}`).join('    ');
  text(ctx, questLine, W / 2, y + 456, { size: 13.5, align: 'center', color: '#9ad8ae' });
  button(ctx, L.summarySellBtn, game.creel.length ? `Sell creel · +${game.creelValue()}c` : 'Creel already sold', { size: 16.5, disabled: game.creel.length === 0 });
  button(ctx, L.nextDayBtn, `Start Day ${game.day + 1}  (Enter)`, { size: 16.5 });
}

// ---------- master draw ----------
export function draw(ctx, game) {
  const pal = paletteAt(game.clock);
  ctx.save();
  if (game.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * game.shake * 9, (Math.random() - 0.5) * game.shake * 7);
  }
  drawSky(ctx, game, pal);
  drawHills(ctx, game, pal);
  drawWater(ctx, game, pal);
  // Fish shadows under the surface.
  for (const s of game.shadows) {
    drawFish(ctx, s.x, s.y, s.size, s.dir, s.species, game.time, { silhouette: true, alpha: 0.85 });
  }
  // Ripples.
  for (const r of game.ripples) {
    const alpha = clamp(1 - r.t / r.life, 0, 1) * 0.55;
    ctx.strokeStyle = `rgba(230,248,255,${alpha.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawDockAndAngler(ctx, game);
  drawLineAndTackle(ctx, game);
  // Particles.
  for (const p of game.particles) {
    const alpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawWeatherFx(ctx, game);
  ctx.restore();

  // Vignette to seat the painting.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,10,22,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (game.screen === 'title') { drawTitle(ctx, game); return; }
  drawHud(ctx, game);
  drawDepthMeter(ctx, game);
  if (game.phase === 'fight' && game.fight) drawFightUi(ctx, game);
  if (game.phase === 'caught') drawCaught(ctx, game);
  if (game.phase === 'summary') drawSummary(ctx, game);
  if (game.overlay === 'shop') drawShop(ctx, game);
  if (game.overlay === 'journal') drawJournal(ctx, game);
  drawToastAndFloaters(ctx, game);
}
