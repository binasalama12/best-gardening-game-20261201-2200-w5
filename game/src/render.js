// Fern Hollow — all drawing. One canvas, 1280x720, everything painted
// with 2D primitives (no images, no external assets). The layout
// constants live here and are exported so main.js can hit-test clicks
// against exactly the rectangles that were drawn.
//
// Vertical budget (720 px total): header 0..64, beds 148..418, the
// gardener's path 430..640, message bar 648..712. The right-hand HUD
// column (calendar, tools, both inventories, End Day) stacks inside
// the same 720 px, so nothing is ever cut off in a screenshot.

import { PALETTE, CROPS, VIEW_W, VIEW_H } from './config.js';
import { stageOf, isRipe } from './garden.js';
import { seasonName, dayInSeason, yearOf } from './calendar.js';
import { makeRng } from './random.js';
import { TOOLS } from './tools.js';

// ---- geometry shared with the input handler ----
export const LAYOUT = {
  bedX: 24,
  bedY: [148, 300],
  bedW: 160,
  bedH: 118,
  bedGap: 12,
  panelX: 896,
  panelW: 368,
  calendar: { x: 896, y: 12, w: 368, h: 138 },
  tools: { x: 896, y: 158, w: 368, h: 58 },
  seeds: { x: 896, y: 224, w: 368, h: 182 },
  harvest: { x: 896, y: 414, w: 368, h: 148 },
  endDay: { x: 896, y: 570, w: 368, h: 62 },
  message: { x: 16, y: 648, w: 1248, h: 64 },
};

export function bedRect(index) {
  const col = index % 5;
  const row = Math.floor(index / 5);
  return {
    x: LAYOUT.bedX + col * (LAYOUT.bedW + LAYOUT.bedGap),
    y: LAYOUT.bedY[row],
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}

export function toolRect(i) {
  const t = LAYOUT.tools;
  const w = (t.w - 24) / 4;
  return { x: t.x + 8 + i * (w + 5), y: t.y + 24, w: w - 4, h: 28 };
}

export function seedRowRect(i) {
  const s = LAYOUT.seeds;
  return { x: s.x + 8, y: s.y + 28 + i * 34, w: s.w - 16, h: 30 };
}

export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 62, y: r.y + 3, w: 56, h: 24 };
}

export function sellRect() {
  const h = LAYOUT.harvest;
  return { x: h.x + 8, y: h.y + h.h - 36, w: h.w - 16, h: 28 };
}

export function endDayRect() {
  return { ...LAYOUT.endDay };
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitTest(state, x, y) {
  if (inRect(x, y, endDayRect())) return { kind: 'endDay' };
  if (inRect(x, y, sellRect())) return { kind: 'sell' };
  for (let i = 0; i < TOOLS.length; i++) if (inRect(x, y, toolRect(i))) return { kind: 'tool', tool: TOOLS[i].id };
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(x, y, seedBuyRect(i))) return { kind: 'buy', cropId: CROPS[i].id };
    if (inRect(x, y, seedRowRect(i))) return { kind: 'selectCrop', index: i };
  }
  for (let i = 0; i < state.garden.beds.length; i++) {
    if (inRect(x, y, bedRect(i))) return { kind: 'bed', index: i };
  }
  return { kind: 'none' };
}

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function seasonSky(season) {
  if (season === 'Spring') return PALETTE.skySpring;
  if (season === 'Summer') return PALETTE.skySummer;
  if (season === 'Autumn') return PALETTE.skyAutumn;
  return PALETTE.skyWinter;
}

// ---- background: canopy, trunks, hollow floor ----
function drawBackground(ctx, state) {
  const season = seasonName(state.calendar);
  ctx.fillStyle = seasonSky(season);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant tree line: seeded so it never changes between frames.
  const rng = makeRng(77);
  ctx.fillStyle = PALETTE.fernDark;
  for (let i = 0; i < 14; i++) {
    const tx = rng() * VIEW_W;
    const th = 60 + rng() * 60;
    ctx.fillRect(tx, 128 - th, 10, th);
    ctx.beginPath();
    ctx.arc(tx + 5, 122 - th, 26 + rng() * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (season === 'Winter') {
    // Bare winter canopy: thin branches instead of leaf blobs.
    ctx.strokeStyle = PALETTE.barkDark;
    ctx.lineWidth = 3;
    const brng = makeRng(31);
    for (let i = 0; i < 10; i++) {
      const bx = 40 + brng() * 820;
      ctx.beginPath();
      ctx.moveTo(bx, 70);
      ctx.lineTo(bx - 18, 34);
      ctx.moveTo(bx, 62);
      ctx.lineTo(bx + 20, 30);
      ctx.stroke();
    }
  }
  // The hollow floor.
  ctx.fillStyle = season === 'Winter' ? '#8fa5a8' : PALETTE.fern;
  ctx.fillRect(0, 128, VIEW_W, VIEW_H - 128);
  ctx.fillStyle = season === 'Winter' ? '#7d9497' : PALETTE.fernDark;
  ctx.beginPath();
  ctx.ellipse(448, 420, 470, 300, 0, 0, Math.PI * 2);
  ctx.fill();
  // A winding dirt path the gardener walks on.
  ctx.strokeStyle = PALETTE.barkLight;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(30, 560);
  ctx.bezierCurveTo(280, 520, 560, 610, 870, 556);
  ctx.stroke();
  // Shafts of gold light through the canopy (not in deep Winter).
  if (season !== 'Winter') {
    ctx.fillStyle = 'rgba(232,182,76,0.13)';
    for (const [lx, lw] of [[180, 60], [470, 84], [720, 52]]) {
      ctx.beginPath();
      ctx.moveTo(lx, 66);
      ctx.lineTo(lx + lw, 66);
      ctx.lineTo(lx + lw + 60, 430);
      ctx.lineTo(lx + 30, 430);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Season weather dressing, all seeded.
  const wrng = makeRng(900 + state.calendar.day);
  if (season === 'Spring' || state.shot === 1) {
    ctx.fillStyle = 'rgba(239,227,200,0.16)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(80 + wrng() * 780, 180 + wrng() * 380, 90 + wrng() * 120, 16 + wrng() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (season === 'Autumn') {
    ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.ellipse(wrng() * 880, 90 + wrng() * 500, 5, 3, wrng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      ctx.arc(wrng() * VIEW_W, wrng() * 620, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- the old stump between the bed rows ----
function drawStump(ctx) {
  const cx = 448;
  const cy = 291;
  ctx.fillStyle = PALETTE.barkDark;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 74, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bark;
  rr(ctx, cx - 52, cy - 26, 104, 44, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.creamDim;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 26, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.barkLight;
  ctx.lineWidth = 2;
  for (const r of [34, 22, 11]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy - 26, r, r * 0.23, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Mushroom cluster sheltering at the stump's foot.
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.arc(cx - 66, cy + 12, 9, Math.PI, 0);
  ctx.arc(cx - 50, cy + 14, 6, Math.PI, 0);
  ctx.fill();
  text(ctx, 'old stump', cx, cy + 44, '11px Georgia', PALETTE.creamDim, 'center');
}

// ---- crops: four species, four clearly different growth stages ----
function drawCrop(ctx, bed, cx, cy) {
  const crop = CROPS.find((c) => c.id === bed.cropId);
  const stage = stageOf(bed);
  const rng = makeRng(500 + bed.index * 37);
  if (stage === 0) {
    // Fresh seed: pale dots / spores in a neat row.
    ctx.fillStyle = PALETTE.cream;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 44 + i * 22, cy + 16 + (rng() - 0.5) * 8, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (crop.id === 'fern') {
    const size = [0, 16, 30, 46][stage];
    ctx.strokeStyle = crop.tintDark;
    ctx.lineWidth = stage === 3 ? 4 : 3;
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(cx + f * 12, cy + 26);
      ctx.quadraticCurveTo(cx + f * 22, cy + 26 - size, cx + f * 30, cy + 22 - size * 0.72);
      ctx.stroke();
    }
    ctx.fillStyle = crop.tint;
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.ellipse(cx + f * 26, cy + 18 - size * 0.66, 9, 4.4, f * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 8, Math.PI * 0.6, Math.PI * 2.1);
      ctx.stroke();
    }
  } else if (crop.id === 'chanterelle') {
    const n = [0, 1, 3, 4][stage];
    const base = [0, 9, 15, 22][stage];
    for (let i = 0; i < n; i++) {
      const mx = cx + (i - (n - 1) / 2) * 30;
      const my = cy + 24 - (i % 2) * 5;
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(mx - 3, my - base * 0.5, 6, base * 0.5);
      ctx.fillStyle = crop.tint;
      ctx.beginPath();
      ctx.moveTo(mx - base, my - base * 0.5);
      ctx.quadraticCurveTo(mx, my - base * 1.25, mx + base, my - base * 0.5);
      ctx.quadraticCurveTo(mx, my - base * 0.28, mx - base, my - base * 0.5);
      ctx.fill();
    }
  } else if (crop.id === 'garlic') {
    const h = [0, 18, 34, 48][stage];
    ctx.strokeStyle = crop.tintDark;
    ctx.lineWidth = 3.4;
    for (let b = -3; b <= 3; b++) {
      ctx.beginPath();
      ctx.moveTo(cx + b * 11, cy + 26);
      ctx.quadraticCurveTo(cx + b * 15, cy + 26 - h * 0.7, cx + b * 19, cy + 26 - h);
      ctx.stroke();
    }
    if (stage >= 2) {
      ctx.fillStyle = '#ffffff';
      for (let b = -2; b <= 2; b += 2) {
        ctx.beginPath();
        ctx.arc(cx + b * 17, cy + 22 - h, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'hazelnut') {
    const r = [0, 12, 24, 34][stage];
    ctx.strokeStyle = PALETTE.barkDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 26);
    ctx.lineTo(cx, cy + 26 - r);
    ctx.stroke();
    ctx.fillStyle = crop.tintDark;
    ctx.beginPath();
    ctx.arc(cx, cy + 20 - r, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.tint;
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy + 14 - r, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 3) {
      ctx.fillStyle = PALETTE.goldSoft;
      for (const [nx, ny] of [[-16, 6], [10, -4], [20, 12], [-4, 16]]) {
        ctx.beginPath();
        ctx.arc(cx + nx, cy + ny - r * 0.4, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawBed(ctx, state, bed) {
  const r = bedRect(bed.index);
  // Timber edging, then soil whose colour deepens with moisture.
  ctx.fillStyle = PALETTE.barkDark;
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  const wet = bed.moisture / 100;
  ctx.fillStyle = wet > 0.55 ? PALETTE.soilWet : PALETTE.soil;
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + f * 28);
    ctx.lineTo(r.x + r.w - 10, r.y + f * 28);
    ctx.stroke();
  }
  if (bed.cropId) drawCrop(ctx, bed, r.x + r.w / 2, r.y + r.h / 2 - 6);
  // Shade veil: the closer to the stump, the darker the bed sits.
  ctx.fillStyle = `rgba(10,24,14,${(bed.shade * 0.34).toFixed(2)})`;
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Labels: bed number + shade on top, moisture bar along the bottom.
  text(ctx, `Bed ${bed.index + 1} · shade ${Math.round(bed.shade * 100)}%`, r.x + 8, r.y + 16, '11px Georgia', PALETTE.cream);
  if (bed.cropId) {
    const crop = CROPS.find((c) => c.id === bed.cropId);
    const stageNames = ['seed', 'sprout', 'growing', 'RIPE'];
    text(ctx, `${crop.short} · ${stageNames[stageOf(bed)]}`, r.x + r.w - 8, r.y + 16, 'bold 11px Georgia', isRipe(bed) ? PALETTE.gold : PALETTE.cream, 'right');
  } else {
    text(ctx, 'empty', r.x + r.w - 8, r.y + 16, '11px Georgia', PALETTE.creamDim, 'right');
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(r.x + 8, r.y + r.h - 14, r.w - 16, 6);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(r.x + 8, r.y + r.h - 14, (r.w - 16) * (bed.moisture / 100), 6);
}

// ---- the gardener, with the chosen tool in hand ----
function drawGardener(ctx, state) {
  const p = state.player;
  const x = p.x;
  const y = 606; // feet on the path
  // Shadow, legs, boots.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(x - 15, y - 34, 11, 34);
  ctx.fillRect(x + 5, y - 34, 11, 34);
  ctx.fillStyle = '#191008';
  ctx.fillRect(x - 18, y - 5, 16, 6);
  ctx.fillRect(x + 3, y - 5, 16, 6);
  // Coat and body.
  ctx.fillStyle = PALETTE.fern;
  rr(ctx, x - 21, y - 84, 42, 54, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(x - 3, y - 84, 6, 54);
  // Head and wide hat.
  ctx.fillStyle = '#d9a878';
  ctx.beginPath();
  ctx.arc(x, y - 96, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bark;
  ctx.beginPath();
  ctx.ellipse(x, y - 106, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 11, y - 118, 22, 10);
  // Back arm.
  ctx.strokeStyle = PALETTE.fernDark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 76);
  ctx.lineTo(x - 32, y - 48);
  ctx.stroke();
  // Front arm reaching to the hand at (x+34, y-52).
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 76);
  ctx.lineTo(x + 34, y - 54);
  ctx.stroke();
  ctx.fillStyle = '#d9a878';
  ctx.beginPath();
  ctx.arc(x + 35, y - 52, 5, 0, Math.PI * 2);
  ctx.fill();
  // The tool in hand — the watering can is drawn big and unmistakable.
  if (p.tool === 'can') {
    const cx = x + 52;
    const cy = y - 46;
    ctx.fillStyle = '#7d8a94';
    rr(ctx, cx - 16, cy - 14, 34, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#5f6d76';
    ctx.beginPath(); // spout
    ctx.moveTo(cx + 16, cy - 6);
    ctx.lineTo(cx + 36, cy - 18);
    ctx.lineTo(cx + 38, cy - 11);
    ctx.lineTo(cx + 17, cy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // rose head
    ctx.arc(cx + 38, cy - 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5f6d76'; // handle back to the hand
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 8);
    ctx.quadraticCurveTo(cx - 26, cy - 16, x + 35, y - 52 + 40);
    ctx.stroke();
    ctx.fillStyle = PALETTE.water; // water band on the can
    ctx.fillRect(cx - 16, cy + 4, 34, 5);
    if (state.now - p.lastWaterAt < 900) {
      ctx.fillStyle = PALETTE.water;
      for (let d = 0; d < 5; d++) {
        ctx.beginPath();
        ctx.arc(cx + 40 + d * 4, cy - 6 + d * 7, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (p.tool === 'seed') {
    ctx.fillStyle = PALETTE.barkLight; // seed pouch
    rr(ctx, x + 26, y - 62, 20, 24, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(x + 36, y - 56, 3, 0, Math.PI * 2);
    ctx.arc(x + 31, y - 48, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.tool === 'harvest') {
    ctx.strokeStyle = PALETTE.barkLight; // basket
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 58);
    ctx.lineTo(x + 30, y - 34);
    ctx.lineTo(x + 54, y - 34);
    ctx.lineTo(x + 58, y - 58);
    ctx.stroke();
    ctx.fillStyle = CROPS[state.player.cropIndex].tint;
    ctx.beginPath();
    ctx.arc(x + 41, y - 60, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = PALETTE.gold; // info: a brass hand lens
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(x + 44, y - 60, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 38, y - 53);
    ctx.lineTo(x + 33, y - 44);
    ctx.stroke();
  }
  text(ctx, 'you · tool: ' + TOOLS.find((t) => t.id === p.tool).name, x, y + 24, '12px Georgia', PALETTE.cream, 'center');
}

// ---- HUD panels on the right ----
function panel(ctx, r) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCalendar(ctx, state) {
  const r = LAYOUT.calendar;
  panel(ctx, r);
  // In the Winter shot the calendar gets a gold frame so it stands out.
  if (seasonName(state.calendar) === 'Winter') {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3.4;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.stroke();
  }
  text(ctx, 'SEASON CALENDAR', r.x + 14, r.y + 24, 'bold 13px Georgia', PALETTE.goldSoft);
  text(ctx, `${seasonName(state.calendar)} · Year ${yearOf(state.calendar)}`, r.x + 14, r.y + 58, 'bold 27px Georgia', PALETTE.cream);
  text(ctx, `Day ${dayInSeason(state.calendar)} of 7 in season · Day ${state.calendar.day} overall`, r.x + 14, r.y + 82, '13px Georgia', PALETTE.creamDim);
  // Seven day pips for the current season, current day filled gold.
  for (let d = 0; d < 7; d++) {
    const cx = r.x + 26 + d * 30;
    ctx.beginPath();
    ctx.arc(cx, r.y + 108, 10, 0, Math.PI * 2);
    ctx.fillStyle = d + 1 === dayInSeason(state.calendar) ? PALETTE.gold : d + 1 < dayInSeason(state.calendar) ? PALETTE.moss : 'rgba(239,227,200,0.25)';
    ctx.fill();
    text(ctx, String(d + 1), cx, r.y + 112, 'bold 10px Georgia', d + 1 === dayInSeason(state.calendar) ? '#241a10' : PALETTE.cream, 'center');
  }
  // Season pips on the right of the day row.
  const names = ['Spr', 'Sum', 'Aut', 'Win'];
  names.forEach((n, i) => {
    const cx = r.x + 252 + i * 28;
    ctx.beginPath();
    ctx.arc(cx, r.y + 108, 10, 0, Math.PI * 2);
    ctx.fillStyle = seasonName(state.calendar).startsWith(n) ? PALETTE.gold : 'rgba(239,227,200,0.22)';
    ctx.fill();
    text(ctx, n[0], cx, r.y + 112, 'bold 10px Georgia', PALETTE.cream, 'center');
  });
  text(ctx, `Coins: ${state.player.coins}`, r.x + r.w - 14, r.y + 58, 'bold 20px Georgia', PALETTE.gold, 'right');
}

function drawTools(ctx, state) {
  const r = LAYOUT.tools;
  panel(ctx, r);
  text(ctx, 'TOOLS — keys 1-4', r.x + 14, r.y + 20, 'bold 12px Georgia', PALETTE.goldSoft);
  TOOLS.forEach((tool, i) => {
    const tr = toolRect(i);
    ctx.fillStyle = state.player.tool === tool.id ? PALETTE.gold : 'rgba(239,227,200,0.14)';
    rr(ctx, tr.x, tr.y, tr.w, tr.h, 6);
    ctx.fill();
    text(ctx, `${tool.key} ${tool.id === 'can' ? 'Can' : tool.name}`, tr.x + tr.w / 2, tr.y + 19, 'bold 12px Georgia', state.player.tool === tool.id ? '#241a10' : PALETTE.cream, 'center');
  });
}

function drawSeeds(ctx, state) {
  const r = LAYOUT.seeds;
  panel(ctx, r);
  text(ctx, 'SEED INVENTORY — click a row to hold that seed', r.x + 14, r.y + 20, 'bold 11.5px Georgia', PALETTE.goldSoft);
  CROPS.forEach((crop, i) => {
    const row = seedRowRect(i);
    ctx.fillStyle = state.player.cropIndex === i ? 'rgba(232,182,76,0.28)' : 'rgba(239,227,200,0.08)';
    rr(ctx, row.x, row.y, row.w, row.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.tint;
    ctx.beginPath();
    ctx.arc(row.x + 14, row.y + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name} ×${state.player.seeds[crop.id] || 0}`, row.x + 28, row.y + 20, '13px Georgia', PALETTE.cream);
    text(ctx, `${crop.growDays}d · best ${crop.bestSeason}`, row.x + 168, row.y + 20, '11px Georgia', PALETTE.creamDim);
    const buy = seedBuyRect(i);
    ctx.fillStyle = state.player.coins >= crop.seedCost ? PALETTE.fernLight : 'rgba(239,227,200,0.15)';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 5);
    ctx.fill();
    text(ctx, `Buy ${crop.seedCost}c`, buy.x + buy.w / 2, buy.y + 16, 'bold 11px Georgia', PALETTE.cream, 'center');
  });
}

function drawHarvest(ctx, state) {
  const r = LAYOUT.harvest;
  panel(ctx, r);
  const season = seasonName(state.calendar);
  text(ctx, 'HARVEST INVENTORY', r.x + 14, r.y + 20, 'bold 12px Georgia', PALETTE.goldSoft);
  CROPS.forEach((crop, i) => {
    const y = r.y + 44 + i * 19;
    ctx.fillStyle = crop.tint;
    ctx.beginPath();
    ctx.arc(r.x + 20, y - 4, 5.4, 0, Math.PI * 2);
    ctx.fill();
    const bonus = crop.bestSeason === season;
    text(ctx, `${crop.name} ×${state.player.harvest[crop.id] || 0}`, r.x + 32, y, '12.5px Georgia', PALETTE.cream);
    text(ctx, `sells ${bonus ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice}c${bonus ? ' (season bonus!)' : ''}`, r.x + r.w - 14, y, '11.5px Georgia', bonus ? PALETTE.gold : PALETTE.creamDim, 'right');
  });
  const sell = sellRect();
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 6);
  ctx.fill();
  text(ctx, 'SELL ALL HARVEST', sell.x + sell.w / 2, sell.y + 19, 'bold 13px Georgia', '#241a10', 'center');
}

function drawEndDay(ctx, state) {
  const r = endDayRect();
  ctx.fillStyle = PALETTE.bark;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'END DAY  →', r.x + r.w / 2, r.y + 30, 'bold 20px Georgia', PALETTE.goldSoft, 'center');
  text(ctx, 'crops grow overnight · moisture carries over', r.x + r.w / 2, r.y + 50, '11.5px Georgia', PALETTE.creamDim, 'center');
}

// ---- header and message bar ----
function drawHeader(ctx, state) {
  ctx.fillStyle = 'rgba(15,26,16,0.82)';
  ctx.fillRect(0, 0, 880, 64);
  text(ctx, 'FERN HOLLOW', 24, 40, 'bold 30px Georgia', PALETTE.cream);
  text(ctx, 'a shady garden in a forest hollow · shade keeps beds damp but slows growth', 252, 38, '13.5px Georgia', PALETTE.creamDim);
}

function drawMessage(ctx, state) {
  const r = LAYOUT.message;
  ctx.fillStyle = 'rgba(15,26,16,0.88)';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  text(ctx, state.message, r.x + 16, r.y + 26, '14.5px Georgia', PALETTE.cream);
  text(ctx, 'Click a bed to use the tool · keys 1-4 switch tools · Q cycles the seed in hand · click seed rows / Buy / Sell All / End Day · E ends the day', r.x + 16, r.y + 50, '12px Georgia', PALETTE.creamDim);
}

// ---- the whole frame ----
export function draw(ctx, state) {
  drawBackground(ctx, state);
  drawHeader(ctx, state);
  for (const bed of state.garden.beds) drawBed(ctx, state, bed);
  drawStump(ctx);
  drawGardener(ctx, state);
  drawCalendar(ctx, state);
  drawTools(ctx, state);
  drawSeeds(ctx, state);
  drawHarvest(ctx, state);
  drawEndDay(ctx, state);
  drawMessage(ctx, state);
}
