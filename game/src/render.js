// Every pixel Sunpetal Garden draws: the beds, the plants at each stage of
// growth, the seed and harvest inventories, the season calendar, and the
// watering can that follows the pointer. Layout lives in config.js; this file
// only paints state.
import {
  CROPS, FIELD, GARDEN, MOISTURE_MAX, PALETTE, PANELS, SEASON_DAYS, SEASON_NAME, WEATHER,
} from './config.js';
import { cropById, isRipe, scoreOf, seasonSummary, stageOf } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Plot rectangle, in logical pixels, for bed b (0..3) and plot p (0..5). */
export function plotRect(bed, plot) {
  const bedY = GARDEN.y + bed * (GARDEN.plotH + GARDEN.bedGap);
  return {
    x: GARDEN.x + plot * (GARDEN.plotW + GARDEN.gapX),
    y: bedY,
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAt(x, y) {
  for (let b = 0; b < GARDEN.beds; b += 1) {
    for (let p = 0; p < GARDEN.plotsPerBed; p += 1) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return b * GARDEN.plotsPerBed + p;
      }
    }
  }
  return -1;
}

/** Seed-row rectangle for crop i in the seed panel. */
function seedRowRect(i) {
  return { x: PANELS.seeds.x + 8, y: PANELS.seeds.y + 34 + i * 44, w: PANELS.seeds.w - 16, h: 40 };
}

function buyButtonRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 34, y: r.y + 6, w: 28, h: 28 };
}

function endDayRect() {
  return { x: PANELS.actions.x + 10, y: PANELS.actions.y + 34, w: PANELS.actions.w - 20, h: 40 };
}

function refillRect() {
  return { x: PANELS.can.x + 10, y: PANELS.can.y + 82, w: PANELS.can.w - 20, h: 28 };
}

function toolButtonRect(kind) {
  const order = ['seed', 'water', 'harvest'];
  const i = order.indexOf(kind);
  return { x: PANELS.actions.x + 10 + i * 64, y: PANELS.actions.y + 82, w: 58, h: 28 };
}

/**
 * What a click at (x, y) means: a plot index, a seed row, the buy button,
 * the refill button, the End Day button, or a tool button — or nothing.
 */
export function pick(x, y, state) {
  const plot = plotAt(x, y);
  if (plot >= 0) return { kind: 'plot', index: plot };
  for (let i = 0; i < CROPS.length; i += 1) {
    const buy = buyButtonRect(i);
    if (x >= buy.x && x <= buy.x + buy.w && y >= buy.y && y <= buy.y + buy.h) {
      return { kind: 'buy', index: i };
    }
    const row = seedRowRect(i);
    if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
      return { kind: 'seed', index: i };
    }
  }
  const refill = refillRect();
  if (x >= refill.x && x <= refill.x + refill.w && y >= refill.y && y <= refill.y + refill.h) {
    return { kind: 'refill' };
  }
  const end = endDayRect();
  if (x >= end.x && x <= end.x + end.w && y >= end.y && y <= end.y + end.h) {
    return { kind: 'endday' };
  }
  for (const kind of ['seed', 'water', 'harvest']) {
    const t = toolButtonRect(kind);
    if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
      return { kind: 'tool', tool: kind };
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, p, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, p.x + 10, p.y + 14);
}

/** A tiny plant sprout / flower, drawn at (cx, baseY) with scale s. */
function drawPlant(ctx, crop, stage, golden, wilted, cx, baseY, s, time) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  if (wilted) ctx.globalAlpha = 0.75;
  const stem = crop.stem;
  const leaf = wilted ? '#8a7a4a' : crop.leaf;
  if (stage === 0) {
    // Two fresh leaves breaking the soil.
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -8, 0, -12);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-5, -8, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(5, -8, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3, -14, 0, -24);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-8, -12, -0.7], [8, -14, 0.7], [-6, -20, -0.4], [6, -20, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 7, 3.5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    ctx.strokeStyle = stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -20, 0, -36);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-10, -16, -0.7], [10, -18, 0.7], [-8, -28, -0.5], [8, -28, 0.5]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8, 4, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    // A bud, closed but coloured.
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.arc(0, -40, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: the crop's own fruit or flower.
    ctx.strokeStyle = stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -22, 0, -40);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-11, -18, -0.7], [11, -20, 0.7], [-9, -32, -0.5], [9, -32, 0.5]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 9, 4.5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'sunpetal') {
      const sway = Math.sin(time * 2 + cx) * 1.5;
      ctx.fillStyle = crop.petal;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(sway + Math.cos(a) * 9, -46 + Math.sin(a) * 9, 6, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a00';
      ctx.beginPath();
      ctx.arc(sway, -46, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'dewturnip') {
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.arc(0, -8, 11, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3, -10, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'embercarrot') {
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.moveTo(-8, -44);
      ctx.lineTo(8, -44);
      ctx.lineTo(0, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b34a1d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, -36);
      ctx.lineTo(5, -36);
      ctx.moveTo(-3, -30);
      ctx.lineTo(3, -30);
      ctx.stroke();
    } else if (crop.id === 'moonberry') {
      ctx.fillStyle = crop.petal;
      for (const [dx, dy] of [[-7, -44], [7, -44], [0, -52], [-4, -36], [5, -36]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-8, -46, 1.5, 0, Math.PI * 2);
      ctx.arc(-1, -54, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cloud Melon: one big pale fruit resting on the leaves.
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.arc(0, -16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7fb069';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -16, 13, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  if (golden) {
    ctx.fillStyle = '#ffd94d';
    const tw = 0.6 + 0.4 * Math.sin(time * 5);
    ctx.globalAlpha = tw;
    for (const [dx, dy] of [[-16, -46], [16, -40], [0, -58]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The watering can, drawn at (x, y) with the water level shown. */
function drawCan(ctx, x, y, s, water, capacity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -16, -10, 34, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#7d241a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -4);
  ctx.quadraticCurveTo(30, -8, 30, 2);
  ctx.lineTo(26, 4);
  ctx.quadraticCurveTo(24, -2, 18, 2);
  ctx.closePath();
  ctx.fillStyle = '#c0392b';
  ctx.fill();
  ctx.strokeStyle = '#7d241a';
  ctx.beginPath();
  ctx.arc(-18, 2, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = PALETTE.water;
  const level = water / capacity;
  ctx.fillRect(-12, 8 - level * 14, 26, level * 14);
  ctx.restore();
}

function drawTopBar(ctx, state, best) {
  const p = PANELS.top;
  ctx.fillStyle = '#3d6b2f';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpetal Garden', 16, 32);
  ctx.font = `600 16px ${FONT}`;
  const dayText = state.over ? 'Season complete!' : `Day ${state.day} of ${SEASON_DAYS} · ${SEASON_NAME}`;
  ctx.fillText(dayText, 300, 33);
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins} coins`, 880, 33);
  ctx.fillText(`Score ${scoreOf(state)}`, 1060, 33);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText(`Best ${best}`, 1240, 33);
}

function drawSeedPanel(ctx, state) {
  const p = PANELS.seeds;
  panel(ctx, p, '🌱 Seed Inventory');
  ctx.font = `600 13px ${FONT}`;
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedRowRect(i);
    const selected = state.selectedCrop === i;
    ctx.fillStyle = selected ? '#dcecc8' : PALETTE.panelSoft;
    ctx.strokeStyle = selected ? PALETTE.button : '#c9b98f';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    drawPlant(ctx, crop, 3, false, false, r.x + 22, r.y + 34, 0.55, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 42, r.y + 13);
    ctx.font = `400 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${crop.growDays}d · ${crop.yieldCoins}c${crop.affinity === SEASON_NAME ? ' · ★ season' : ''}`, r.x + 42, r.y + 29);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seedsOwned[i]}`, r.x + r.w - 42, r.y + 20);
    const buy = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? PALETTE.button : '#9aa08f';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`+${crop.seedCost}`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1);
  }
}

function drawCanPanel(ctx, state) {
  const p = PANELS.can;
  panel(ctx, p, '🚰 Watering Can');
  drawCan(ctx, p.x + 40, p.y + 52, 1.1, state.water, 12);
  ctx.fillStyle = '#dfe9d2';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x + 78, p.y + 42, p.w - 92, 16, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.water;
  const w = (p.w - 92) * (state.water / 12);
  if (w > 2) {
    roundRect(ctx, p.x + 78, p.y + 42, w, 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${state.water} / 12 water`, p.x + 78, p.y + 72);
  const refill = refillRect();
  ctx.fillStyle = state.water < 12 ? PALETTE.waterDeep : '#9aa08f';
  roundRect(ctx, refill.x, refill.y, refill.w, refill.h, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Refill at the well  (R)', refill.x + refill.w / 2, refill.y + refill.h / 2 + 1);
}

function drawHarvestPanel(ctx, state) {
  const p = PANELS.harvest;
  panel(ctx, p, '🧺 Harvest Inventory');
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'left';
  let y = p.y + 38;
  let any = false;
  for (let i = 0; i < CROPS.length; i += 1) {
    if (state.harvested[i] === 0) continue;
    any = true;
    ctx.fillStyle = CROPS[i].petal;
    ctx.beginPath();
    ctx.arc(p.x + 18, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${CROPS[i].name} × ${state.harvested[i]}`, p.x + 30, y);
    y += 20;
  }
  if (!any) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Nothing harvested yet —', p.x + 12, y);
    ctx.fillText('ripe crops glow gold.', p.x + 12, y + 20);
    y += 40;
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`Coins earned: ${state.coinsEarned}`, p.x + 12, p.y + p.h - 14);
}

function drawCalendarPanel(ctx, state) {
  const p = PANELS.calendar;
  panel(ctx, p, `📅 ${SEASON_NAME} — 28 days`);
  const cell = 26;
  const startX = p.x + 10;
  const startY = p.y + 34;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const x = startX + col * cell;
    const y = startY + row * cell;
    const isToday = d === state.day && !state.over;
    const isPast = d < state.day;
    ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#dcecc8' : '#ffffff';
    ctx.strokeStyle = isToday ? '#8a6d00' : '#c9b98f';
    ctx.lineWidth = isToday ? 2 : 1;
    roundRect(ctx, x, y, cell - 3, cell - 3, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(String(d), x + (cell - 3) / 2, y + 8);
    ctx.font = `400 10px ${FONT}`;
    ctx.fillText(WEATHER[d - 1] === 'rain' ? '🌧' : '☀', x + (cell - 3) / 2, y + 17);
    ctx.font = `700 11px ${FONT}`;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('☀ dry day · 🌧 rain waters all beds', p.x + 10, p.y + 150);
  ctx.fillText('★ Sunpetal pays +50% this season', p.x + 10, p.y + 168);
  ctx.fillText('Cloud Melon is out of season here', p.x + 10, p.y + 186);
  ctx.fillText('— plant it late, or not at all.', p.x + 10, p.y + 204);
  ctx.fillText('Golden crops pay triple. Pests', p.x + 10, p.y + 222);
  ctx.fillText('nibble dry, young plants.', p.x + 10, p.y + 240);
}

function drawEventsPanel(ctx, state) {
  const p = PANELS.events;
  panel(ctx, p, '📣 Garden News');
  ctx.font = `400 12px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  let y = p.y + 38;
  for (const line of state.log.slice(0, 5)) {
    ctx.fillText(line.length > 30 ? `${line.slice(0, 29)}…` : line, p.x + 10, y);
    y += 20;
  }
}

function drawActionsPanel(ctx, state) {
  const p = PANELS.actions;
  panel(ctx, p, 'Actions');
  const end = endDayRect();
  ctx.fillStyle = state.over ? '#9aa08f' : PALETTE.button;
  ctx.strokeStyle = PALETTE.buttonEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, end.x, end.y, end.w, end.h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.over ? 'Season over' : '🌙 End Day  (E)', end.x + end.w / 2, end.y + end.h / 2 + 1);
  const tools = [
    { kind: 'seed', label: '🌱 Seed' },
    { kind: 'water', label: '🚰 Water' },
    { kind: 'harvest', label: '🧺 Pick' },
  ];
  for (const t of tools) {
    const r = toolButtonRect(t.kind);
    const active = state.tool === t.kind;
    ctx.fillStyle = active ? '#3d6b2f' : PALETTE.panelSoft;
    ctx.strokeStyle = active ? '#2f6b2a' : '#c9b98f';
    ctx.lineWidth = active ? 2 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : PALETTE.ink;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(t.label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
}

function drawGarden(ctx, state, time) {
  // Lawn behind the beds.
  ctx.fillStyle = PALETTE.lawn;
  roundRect(ctx, GARDEN.x - 14, GARDEN.y - 14, 6 * (GARDEN.plotW + GARDEN.gapX) + 4, 4 * (GARDEN.plotH + GARDEN.bedGap) + 10, 14);
  ctx.fill();
  // A stone well in the gap beside the beds, where the can refills.
  const wellX = 958;
  const wellY = 300;
  ctx.fillStyle = '#9aa08f';
  ctx.beginPath();
  ctx.arc(wellX, wellY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d7a5e';
  ctx.beginPath();
  ctx.arc(wellX, wellY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.arc(wellX, wellY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('the well', wellX, wellY + 42);
  ctx.font = `400 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('refill here (R)', wellX, wellY + 58);
  for (let b = 0; b < GARDEN.beds; b += 1) {
    for (let p = 0; p < GARDEN.plotsPerBed; p += 1) {
      const index = b * GARDEN.plotsPerBed + p;
      const plot = state.plots[index];
      const r = plotRect(b, p);
      // Soil: wet soil is darker.
      ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilWet : PALETTE.soilDry;
      ctx.strokeStyle = PALETTE.soilEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.stroke();
      // Moisture dots.
      for (let m = 0; m < MOISTURE_MAX; m += 1) {
        ctx.fillStyle = m < plot.moisture ? PALETTE.water : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(r.x + 12 + m * 12, r.y + r.h - 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.crop !== null) {
        const crop = cropById(plot.crop);
        const stage = stageOf(plot);
        if (isRipe(plot)) {
          ctx.save();
          ctx.strokeStyle = PALETTE.ripeGlow;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 4);
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
          ctx.stroke();
          ctx.restore();
        }
        drawPlant(ctx, crop, stage, plot.golden, plot.wilted, r.x + r.w / 2, r.y + r.h - 16, 1, time);
        if (plot.wilted) {
          ctx.fillStyle = '#fff3c4';
          ctx.font = `700 11px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('thirsty!', r.x + r.w / 2, r.y + 16);
        }
      }
    }
  }
}

function drawFloaters(ctx, state) {
  ctx.font = `800 16px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = '#8a6d00';
    ctx.fillText(f.text, f.x, f.y - (1 - f.life) * 30);
  }
  ctx.globalAlpha = 1;
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.kind === 'water' ? PALETTE.water : '#ffd94d';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.kind === 'water' ? 3 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCanInHand(ctx, state, pointer) {
  if (state.tool !== 'water' || !pointer.inside) return;
  drawCan(ctx, pointer.x, pointer.y - 6, 0.9, state.water, 12);
}

function drawHelpLine(ctx) {
  const p = PANELS.help;
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Click a plot to plant · water · or harvest  —  1–5 pick a seed · W water can · R refill · E end day · M sound · H help', p.x + p.w / 2, p.y + p.h / 2);
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(46,61,35,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 130, 700, 400, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Sunpetal Garden', 640, 210);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#3d6b2f';
  ctx.fillText('Grow a garden worth a bounty.', 640, 258);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Plant seeds, keep the soil wet, and harvest before the season ends.', 640, 296);
  ctx.fillText('Sunpetal pays half again in Springbloom. Golden crops pay triple.', 640, 322);
  ctx.fillStyle = '#8a6d00';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('Every harvest you gather is a bounty earned —', 640, 372);
  ctx.fillText('the best gardeners get paid on make.fun.', 640, 396);
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, 490, 424, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('▶  Start Gardening', 640, 451);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 14px ${FONT}`;
  ctx.fillText(`Best score ${best} · 28 days · Space or click to start`, 640, 500);
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(46,61,35,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const summary = seasonSummary(state);
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 110, 600, 470, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Season Complete!', 640, 168);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillText(`${SEASON_NAME} is over. Here is what your garden earned:`, 640, 204);
  let y = 250;
  ctx.textAlign = 'left';
  ctx.font = `600 17px ${FONT}`;
  for (const line of summary.lines) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(line.label, 400, y);
    ctx.textAlign = 'right';
    ctx.fillText(line.value > 0 ? `+${line.value}` : '—', 880, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  ctx.strokeStyle = '#c9b98f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(400, y + 4);
  ctx.lineTo(880, y + 4);
  ctx.stroke();
  y += 34;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('Harvest total', 400, y);
  ctx.textAlign = 'right';
  ctx.fillText(`${summary.total} coins`, 880, y);
  ctx.textAlign = 'left';
  y += 32;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(`Coins left in pocket: ${summary.coinsLeft}`, 400, y);
  y += 32;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = '#3d6b2f';
  ctx.fillText(`Final score: ${scoreOf(state)}`, 400, y);
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, 490, 500, 300, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('↻  Play Again  (Space)', 640, 525);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(46,61,35,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 440, 300, 400, 120, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 345);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillText('Press P or Esc to keep gardening.', 640, 380);
}

function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(46,61,35,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('How to garden', 640, 200);
  ctx.textAlign = 'left';
  ctx.font = `400 16px ${FONT}`;
  const lines = [
    '1. Pick a seed on the left (keys 1–5), click a plot to plant it.',
    '2. Water it: choose the can (W), click a plot. Dry plants wilt.',
    '3. Ripe crops glow gold — click them (or the Pick tool) to harvest.',
    '4. Buy more seeds with the + button. Refill the can at the well (R).',
    '5. End the day (E) to grow everything watered. Rain waters all beds.',
    '6. Sunpetal pays +50% in Springbloom. Golden crops pay triple.',
    '7. Pests nibble dry young plants — keep them wet.',
    '8. The season lasts 28 days. Best score wins the bounty.',
  ];
  let y = 240;
  for (const line of lines) {
    ctx.fillText(line, 380, y);
    y += 30;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText('Press H to close this help.', 640, 500);
}

/** Paint one frame. `screen` is one of the SCREEN_* constants. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function draw(state, screen, best, pointer, time) {
    // Sky and lawn.
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.lawn;
    ctx.fillRect(0, PANELS.top.h, FIELD.width, FIELD.height - PANELS.top.h);
    drawTopBar(ctx, state, best);
    drawSeedPanel(ctx, state);
    drawCanPanel(ctx, state);
    drawHarvestPanel(ctx, state);
    drawCalendarPanel(ctx, state);
    drawEventsPanel(ctx, state);
    drawActionsPanel(ctx, state);
    drawGarden(ctx, state, time);
    drawFloaters(ctx, state);
    drawCanInHand(ctx, state, pointer);
    drawHelpLine(ctx);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
    else if (screen === SCREEN_OVER) drawSummary(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    if (state.helpOpen && screen === SCREEN_PLAY) drawHelpOverlay(ctx);
  }

  return { draw };
}
