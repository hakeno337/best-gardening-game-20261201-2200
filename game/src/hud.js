// Mentari Acres — hud.js
// One job: every interface panel — top bar, season calendar, order board, seed and
// harvest inventory, shop, day report and game-over screens. The garden itself is render.js.

import { VIEW_W, VIEW_H, SEASONS, DAYS_PER_SEASON, SEASON_GOALS, SHOP } from './config.js';
import { CROPS, cropById, seasonBoosts, seasonBlocked, sellPrice } from './crops.js';
import { deadlineLabel, ordersDoneCount, activeOrders, orderCropName } from './orders.js';
import { roundRect } from './render.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
const PANEL = 'rgba(255, 250, 235, 0.96)';
const PANEL_EDGE = '#b98d4f';
const INK = '#3a2a16';
const MUTED = '#7a6a4f';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  if (title) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 20);
  }
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(0,0,0,0.18)') {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(h, w * Math.min(1, Math.max(0, frac))), h, h / 2); ctx.fill();
}

// ---- top bar ----
export function drawTopBar(ctx, game) {
  ctx.fillStyle = 'rgba(58, 42, 22, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('☀ MENTARI ACRES', 14, 36);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '13px ' + FONT;
  ctx.fillText('a sun-drenched hillside garden', 278, 36);

  // Coins and score.
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 19px ' + FONT;
  ctx.fillText('🪙 ' + game.coins, 480, 36);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('★ ' + game.score, 590, 36);

  // Season goal progress.
  const goal = SEASON_GOALS[game.season];
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillText(SEASONS[game.season] + ' goal: ' + game.seasonEarned + ' / ' + goal + ' coins', 700, 24);
  bar(ctx, 700, 30, 190, 10, game.seasonEarned / goal, game.seasonEarned >= goal ? '#7ddc4a' : '#ffb03a');

  // Buttons.
  drawButton(ctx, game.layout.endDayBtn, 'End Day ⏎', '#7ddc4a');
  drawButton(ctx, game.layout.shopBtn, '🛒 Shop', '#ffb03a');
  if (game.muted) {
    ctx.fillStyle = '#fff8e6';
    ctx.font = '12px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('🔇 muted (M)', VIEW_W - 270, 36);
    ctx.textAlign = 'left';
  }
}

export function drawButton(ctx, r, label, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
  ctx.fillStyle = '#2a1c0a';
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 5);
  ctx.textAlign = 'left';
}

// ---- left: season calendar ----
export function drawCalendar(ctx, game) {
  const p = game.layout.leftPanel;
  panel(ctx, p.x, p.y, p.w, p.h, '📅 SEASON CALENDAR');
  let y = p.y + 34;
  SEASONS.forEach((name, s) => {
    const active = s === game.season;
    ctx.fillStyle = active ? '#fff3c4' : 'rgba(0,0,0,0.05)';
    roundRect(ctx, p.x + 8, y, p.w - 16, 52, 7); ctx.fill();
    if (active) { ctx.strokeStyle = '#e8a020'; ctx.lineWidth = 2; roundRect(ctx, p.x + 8, y, p.w - 16, 52, 7); ctx.stroke(); }
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(name + (s === game.season ? '  ← now' : ''), p.x + 14, y + 17);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = p.x + 14 + d * 23;
      const dy = y + 36;
      const isToday = active && d + 1 === game.day;
      const isPast = s < game.season || (active && d + 1 < game.day);
      ctx.fillStyle = isToday ? '#e63b2e' : isPast ? '#b8a888' : '#fff';
      ctx.beginPath(); ctx.arc(dx, dy, isToday ? 9 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6f52'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(dx, dy, isToday ? 9 : 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = isToday ? '#fff' : INK;
      ctx.font = 'bold 9px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(d + 1), dx, dy + 3);
    }
    ctx.textAlign = 'left';
    y += 60;
  });
  // Season bonuses, the choice that matters.
  const boosts = seasonBoosts(game.season).map((id) => cropById(id).name);
  const blocked = cropById(seasonBlocked(game.season)).name;
  const by = y + 8;
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillText('THIS SEASON', p.x + 12, by);
  ctx.font = '12px ' + FONT;
  ctx.fillStyle = '#2f7d2f';
  ctx.fillText('×2 price: ' + boosts.join(' & '), p.x + 12, by + 18);
  ctx.fillStyle = '#b03a2a';
  ctx.fillText('Slow grower: ' + blocked, p.x + 12, by + 36);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 12px ' + FONT;
  ctx.fillText('Day ' + game.day + ' of ' + DAYS_PER_SEASON + ' · ' + SEASONS[game.season], p.x + 12, by + 58);
  ctx.fillText('28 days in all — Winter', p.x + 12, by + 76);
  ctx.fillText('Day 7 ends the year.', p.x + 12, by + 94);
  // Garden tips fill the panel's foot — the rules a new player needs.
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillText('💡 GARDEN TIPS', p.x + 12, by + 126);
  ctx.font = '12px ' + FONT;
  ctx.fillStyle = MUTED;
  ctx.fillText('Water every morning —', p.x + 12, by + 144);
  ctx.fillText('dry soil kills a crop', p.x + 12, by + 162);
  ctx.fillText('in 2 days.', p.x + 12, by + 180);
  ctx.fillText('Ripe crops glow gold —', p.x + 12, by + 202);
  ctx.fillText('click them to harvest.', p.x + 12, by + 220);
  ctx.fillText('Orders pay best —', p.x + 12, by + 242);
  ctx.fillText('check the board daily.', p.x + 12, by + 260);
}

// ---- right: order board ----
export function drawOrderBoard(ctx, game) {
  const p = game.layout.rightPanel;
  panel(ctx, p.x, p.y, p.w, p.h, '📋 ORDER BOARD');
  ctx.fillStyle = MUTED;
  ctx.font = '12px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(ordersDoneCount(game.orders) + ' of 12 jobs done', p.x + 12, p.y + 38);
  const open = activeOrders(game.orders, game.absDay).slice(0, 5);
  let y = p.y + 52;
  for (const o of open) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    roundRect(ctx, p.x + 8, y, p.w - 16, 66, 7); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(o.title, p.x + 14, y + 16);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = MUTED;
    ctx.fillText(orderCropName(o) + ' ' + o.progress + '/' + o.amount + ' · 🪙' + o.reward, p.x + 14, y + 34);
    bar(ctx, p.x + 14, y + 42, p.w - 36, 8, o.progress / o.amount, '#7ddc4a');
    ctx.fillStyle = '#b03a2a';
    ctx.font = '11px ' + FONT;
    ctx.fillText('by ' + deadlineLabel(o), p.x + 14, y + 62);
    y += 74;
  }
  if (open.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = '13px ' + FONT;
    ctx.fillText('No open jobs —', p.x + 12, y + 20);
    ctx.fillText('the board is clear!', p.x + 12, y + 40);
  }
  // Upgrades owned — the progression the player has bought so far.
  const ownedNames = SHOP.filter((s) => game.upgrades[s.id]).map((s) => s.name);
  const uy = p.y + p.h - 96;
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillText('⬆ UPGRADES', p.x + 12, uy);
  ctx.font = '12px ' + FONT;
  if (ownedNames.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.fillText('None yet — the Shop', p.x + 12, uy + 18);
    ctx.fillText('has 4 upgrades.', p.x + 12, uy + 36);
  } else {
    ctx.fillStyle = '#2f7d2f';
    ownedNames.slice(0, 3).forEach((n, i) => ctx.fillText('✓ ' + n, p.x + 12, uy + 18 + i * 18));
  }
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 12px ' + FONT;
  ctx.fillText('Click a job in the full', p.x + 12, p.y + p.h - 34);
  ctx.fillText('board: press O to open it.', p.x + 12, p.y + p.h - 18);
}

// ---- bottom bar: seeds, harvest, tools ----
export function drawBottomBar(ctx, game) {
  const b = game.layout.bottomBar;
  ctx.fillStyle = 'rgba(58, 42, 22, 0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS — click a bed to plant (keys 1–6)', 14, b.y + 20);
  ctx.fillText('HARVEST', 14, b.y + 64);

  CROPS.forEach((crop, i) => {
    const s = game.layout.seedSlots[i];
    const selected = game.tool === 'plant' && game.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, s.x, s.y, s.w, s.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; roundRect(ctx, s.x, s.y, s.w, s.h, 8); ctx.stroke(); }
    drawCropIcon(ctx, crop, s.x + 20, s.y + 30, 1);
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(crop.name, s.x + 36, s.y + 22);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('×' + (game.seeds[crop.id] || 0) + '  🪙' + crop.seedCost, s.x + 36, s.y + 38);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('[' + crop.key + ']  ' + crop.growDays + 'd', s.x + 36, s.y + 52);
  });

  // Harvest basket counts.
  let hx = 14;
  CROPS.forEach((crop) => {
    const n = game.harvest[crop.id] || 0;
    if (n <= 0) return;
    drawCropIcon(ctx, crop, hx + 12, b.y + 78, 0.8);
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('×' + n, hx + 26, b.y + 82);
    hx += 62;
  });
  if (hx === 14) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px ' + FONT;
    ctx.fillText('Nothing picked yet — harvest a ripe crop!', 14, b.y + 80);
  }

  // Sell button + tool indicator.
  const total = CROPS.reduce((sum, c) => sum + (game.harvest[c.id] || 0), 0);
  drawButton(ctx, game.layout.sellBtn, total > 0 ? 'Sell all 🪙' : 'Sell (empty)', total > 0 ? '#ffd23f' : '#8a7a5c');
  const toolName = game.tool === 'water' ? '💧 Watering Can [W]' : game.tool === 'harvest' ? '🧺 Harvest [H]' : '🌱 Planting: ' + cropById(game.selectedSeed).name;
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'right';
  ctx.fillText('Tool: ' + toolName, VIEW_W - 170, b.y + 40);
  ctx.font = '12px ' + FONT;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Enter = End Day · Esc = Pause · M = Mute', VIEW_W - 170, b.y + 62);
  ctx.textAlign = 'left';
}

export function drawCropIcon(ctx, crop, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = crop.fruit;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(0, -9, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(-3, -3, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- overlays ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(20, 16, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function overlayPanel(ctx, x, y, w, h, title) {
  dim(ctx);
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(title, x + w / 2, y + 44);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, game) {
  overlayPanel(ctx, 340, 130, 600, 430, '☀ MENTARI ACRES');
  ctx.fillStyle = INK;
  ctx.font = '17px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('A sun-drenched hillside garden. Plant, water,', 640, 200);
  ctx.fillText('harvest — and fill every order before the year ends.', 640, 226);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = MUTED;
  ctx.fillText('Click a bed to plant · Click again with the can to water', 640, 268);
  ctx.fillText('Ripe crops glow — click them to harvest · Sell at the market', 640, 292);
  ctx.fillText('Seasons change prices: plant what the season rewards.', 640, 316);
  ctx.fillText('Keys: 1–6 seeds · W water · H harvest · Enter end day', 640, 340);
  drawButton(ctx, { x: 520, y: 380, w: 240, h: 52 }, '▶ Start Gardening', '#7ddc4a');
  ctx.fillStyle = MUTED;
  ctx.font = '13px ' + FONT;
  ctx.fillText('12 orders · 6 crops · 4 seasons · 28 days', 640, 470);
  ctx.fillText('Press any key or click to begin', 640, 500);
  ctx.textAlign = 'left';
}

export function drawShop(ctx, game) {
  overlayPanel(ctx, 330, 110, 620, 480, '🛒 GARDEN SHOP');
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Coins: 🪙' + game.coins, 640, 178);
  ctx.textAlign = 'left';
  let y = 205;
  for (const item of SHOP) {
    const owned = game.upgrades[item.id];
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    roundRect(ctx, 360, y, 560, 58, 9); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText(item.name, 378, y + 24);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = MUTED;
    ctx.fillText(item.desc, 378, y + 44);
    const btn = { x: 800, y: y + 10, w: 104, h: 38 };
    drawButton(ctx, btn, owned ? '✓ Owned' : 'Buy 🪙' + item.cost, owned ? '#9ec48a' : '#ffd23f');
    y += 68;
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText('Seeds — buy a packet (10 seeds):', 378, y + 8);
  y += 30;
  CROPS.forEach((crop, i) => {
    const x = 378 + (i % 3) * 190;
    const yy = y + Math.floor(i / 3) * 46;
    drawCropIcon(ctx, crop, x + 10, yy + 12, 0.9);
    ctx.fillStyle = INK;
    ctx.font = '13px ' + FONT;
    ctx.fillText(crop.name + ' ×10', x + 24, yy + 16);
    const btn = { x: x + 96, y: yy - 2, w: 78, h: 30 };
    drawButton(ctx, btn, '🪙' + crop.seedCost * 8, '#ffe9a8');
  });
  ctx.fillStyle = MUTED;
  ctx.font = '13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Click a Buy button — or press Esc / Enter to close', 640, 560);
  ctx.textAlign = 'left';
}

export function drawDayReport(ctx, game) {
  const r = game.report;
  overlayPanel(ctx, 330, 120, 620, 470, '🌅 DAY REPORT — ' + SEASONS[game.season] + ' Day ' + game.day);
  let y = 178;
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = INK;
  const lines = r.lines.length ? r.lines : ['A quiet day in the garden. Nothing grew, nothing wilted.'];
  for (const line of lines.slice(0, 9)) {
    ctx.fillText(line, 370, y);
    y += 26;
  }
  y += 8;
  ctx.fillStyle = '#2f7d2f';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText('💡 ' + r.tip, 370, y);
  y += 40;
  ctx.fillStyle = INK;
  ctx.font = '15px ' + FONT;
  ctx.fillText('Coins: 🪙' + game.coins + '   ·   Score: ★' + game.score + '   ·   Orders done: ' + ordersDoneCount(game.orders) + '/12', 370, y);
  y += 34;
  if (game.seasonJustEnded) {
    ctx.fillStyle = game.seasonGoalMet ? '#2f7d2f' : '#b03a2a';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText(game.seasonGoalMet
      ? '🎉 Season goal met! Bonus +🪙' + 50 + ' and +★200'
      : 'Season goal missed — the next season pays better. Plant for it!', 370, y);
    y += 30;
  }
  drawButton(ctx, { x: 520, y: 500, w: 240, h: 52 }, '▶ Start Day ' + (game.day + 1 > DAYS_PER_SEASON ? 1 : game.day + 1), '#7ddc4a');
}

export function drawOrderBoardFull(ctx, game) {
  overlayPanel(ctx, 240, 56, 800, 592, '📋 ORDER BOARD — all 12 jobs');
  let y = 128;
  for (const o of game.orders) {
    const status = o.done ? '✓ DONE' : o.missed ? '✗ MISSED' : 'OPEN';
    const color = o.done ? '#2f7d2f' : o.missed ? '#b03a2a' : INK;
    ctx.fillStyle = o.done ? 'rgba(47,125,47,0.10)' : o.missed ? 'rgba(176,58,42,0.08)' : 'rgba(0,0,0,0.05)';
    roundRect(ctx, 270, y, 740, 29, 7); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText(o.title, 282, y + 19);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = MUTED;
    ctx.fillText(orderCropName(o) + ' ' + o.progress + '/' + o.amount + '  ·  by ' + deadlineLabel(o), 470, y + 19);
    ctx.fillStyle = color;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText(status + '   🪙' + o.reward, 830, y + 19);
    y += 32;
  }
  // The Day Report pinned under the board: why crops failed, and what to plant next.
  if (game.report) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    roundRect(ctx, 270, y + 4, 740, 88, 9); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('🌅 LAST DAY REPORT — why crops failed', 284, y + 24);
    ctx.font = '13px ' + FONT;
    const lines = game.report.lines.slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, 284, y + 45 + i * 19));
    ctx.fillStyle = '#2f7d2f';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('💡 ' + game.report.tip, 284, y + 80);
    y += 92;
  }
  ctx.fillStyle = MUTED;
  ctx.font = '13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Deliver by harvesting the crop — progress counts automatically. Press O or Esc to close.', 640, y + 20);
  ctx.textAlign = 'left';
}

export function drawPause(ctx) {
  overlayPanel(ctx, 440, 240, 400, 200, '⏸ PAUSED');
  ctx.fillStyle = MUTED;
  ctx.font = '15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('The garden waits for you.', 640, 320);
  ctx.fillText('Esc to resume · R to restart', 640, 348);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, game) {
  overlayPanel(ctx, 340, 140, 600, 420, game.won ? '🏆 YEAR COMPLETE!' : '🌻 THE YEAR ENDS');
  ctx.fillStyle = INK;
  ctx.font = '19px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Final coins: 🪙' + game.coins + '     Final score: ★' + game.score, 640, 230);
  ctx.fillText('Orders completed: ' + ordersDoneCount(game.orders) + ' of 12', 640, 264);
  ctx.fillText('Crops harvested: ' + game.stats.harvested + '   ·   Crops lost: ' + game.stats.lost, 640, 298);
  ctx.font = '16px ' + FONT;
  ctx.fillStyle = MUTED;
  ctx.fillText(game.won
    ? 'Mentari Acres feeds the whole valley. The garden thrives!'
    : 'A good year of honest work — the soil remembers. Try again!', 640, 340);
  drawButton(ctx, { x: 520, y: 390, w: 240, h: 52 }, '↻ Play again (R)', '#7ddc4a');
  ctx.textAlign = 'left';
}
