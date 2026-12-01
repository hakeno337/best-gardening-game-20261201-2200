// Mentari Acres — main.js
// One job: the game itself — state, the frame loop, clicks, the day cycle, the shop,
// selling, and the headless self-test. Rendering lives in render.js, panels in hud.js.

import {
  VIEW_W, VIEW_H, SEASONS, DAYS_PER_SEASON, SEASON_GOALS, SEASON_BONUS,
  START_COINS, START_SEEDS, SHOP, computeLayout,
} from './config.js';
import { CROPS, cropById, seasonBoosts, sellPrice } from './crops.js';
import { newGarden, plantBed, waterBed, harvestBed, advanceDayBed } from './soil.js';
import { newOrderState, applyHarvestToOrders, expireOrders, ordersDoneCount, orderCropName } from './orders.js';
import { Sfx } from './audio.js';
import { bindInput } from './input.js';
import { drawBackground, drawBeds, drawWateringCan, drawParticles, drawPopups } from './render.js';
import {
  drawTopBar, drawCalendar, drawOrderBoard, drawBottomBar,
  drawTitle, drawShop, drawDayReport, drawOrderBoardFull, drawPause, drawGameOver,
} from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- state ----

function freshState() {
  return {
    season: 0, day: 1, absDay: 1,
    coins: START_COINS, score: 0, seasonEarned: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    beds: newGarden(),
    orders: newOrderState(),
    upgrades: { bigCan: false, fertilizer: false, sprinkler: false, cart: false },
    tool: 'plant', selectedSeed: 'lettuce',
    overlay: 'title', report: null,
    seasonJustEnded: false, seasonGoalMet: false,
    won: false, over: false,
    particles: [], popups: [],
    mouse: { x: 640, y: 360, down: false, overBed: -1 },
    time: 0, fps: 0, muted: false, shotMode: false,
    stats: { harvested: 0, lost: 0, sold: 0 },
    todayCompleted: [],
  };
}

const game = freshState();
game.layout = computeLayout();
game.canvas = canvas;

// ---- particles & popups (pooled, no allocation in the hot path beyond small bursts) ----

function burst(x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + game.time;
    game.particles.push({
      x, y, life: 0.7, maxLife: 0.7, size: 2 + (i % 3),
      color, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 30,
    });
  }
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}

function popup(x, y, text) {
  game.popups.push({ x, y, text, life: 1.4, maxLife: 1.4 });
  if (game.popups.length > 8) game.popups.shift();
}

// ---- actions the player (and the self-test) drives ----

game.selectSeed = function (cropId) {
  game.selectedSeed = cropId;
  game.tool = 'plant';
  Sfx.click();
};

game.setTool = function (tool) {
  game.tool = tool;
  Sfx.click();
};

game.useToolOnBed = function (i) {
  const bed = game.beds[i];
  const r = game.layout.beds[i];
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (game.tool === 'plant') {
    const res = plantBed(bed, game.selectedSeed, game.seeds);
    if (res === 'ok') {
      burst(cx, cy, '#7ddc4a', 12);
      popup(cx, cy - 50, 'Planted ' + cropById(game.selectedSeed).name);
      Sfx.plant();
    } else {
      popup(cx, cy - 50, res === 'no-seeds' ? 'No seeds left!' : 'Bed is occupied');
      Sfx.error();
    }
    return res;
  }
  if (game.tool === 'water') {
    const watered = waterBed(bed);
    if (game.upgrades.bigCan) {
      const next = (i % 4) < 3 ? i + 1 : i - 1;
      if (next >= 0 && next < 8) waterBed(game.beds[next]);
    }
    if (watered) {
      burst(cx, cy - 20, '#4db2ff', 14);
      Sfx.water();
    }
    return watered ? 'ok' : 'empty';
  }
  if (game.tool === 'harvest') {
    const id = harvestBed(bed, game.harvest);
    if (id) {
      const crop = cropById(id);
      game.stats.harvested += 1;
      burst(cx, cy - 20, crop.fruit, 14);
      burst(cx, cy - 20, '#ffd23f', 6);
      popup(cx, cy - 50, '+1 ' + crop.name + '!');
      Sfx.harvest();
      const done = applyHarvestToOrders(game.orders, id, game.absDay);
      for (const o of done) {
        game.coins += o.reward;
        game.seasonEarned += o.reward;
        game.score += 50;
        game.todayCompleted.push(o.title);
        popup(cx, cy - 80, 'Order done: ' + o.title + ' +🪙' + o.reward);
        Sfx.orderDone();
      }
      return id;
    }
    popup(cx, cy - 50, 'Nothing ripe here');
    Sfx.error();
    return null;
  }
  return null;
};

game.sellHarvest = function () {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = game.harvest[crop.id] || 0;
    if (n <= 0) continue;
    total += n * sellPrice(crop, game.season, game.upgrades.cart);
    count += n;
  }
  if (count === 0) { Sfx.error(); return 0; }
  game.coins += total;
  game.seasonEarned += total;
  game.score += total;
  game.stats.sold += count;
  game.harvest = {};
  popup(640, 660, 'Sold ' + count + ' crops for 🪙' + total);
  Sfx.coin();
  return total;
};

game.buyUpgrade = function (id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item || game.upgrades[id]) return false;
  if (game.coins < item.cost) { Sfx.error(); return false; }
  game.coins -= item.cost;
  game.upgrades[id] = true;
  Sfx.coin();
  return true;
};

game.buySeeds = function (cropId) {
  const crop = cropById(cropId);
  const cost = crop.seedCost * 8;
  if (game.coins < cost) { Sfx.error(); return false; }
  game.coins -= cost;
  game.seeds[cropId] = (game.seeds[cropId] || 0) + 10;
  Sfx.coin();
  return true;
};

// ---- the day cycle ----

// One morning passes. Pure logic; endDay() wraps it with sound + the report overlay.
game.applyDayEnd = function () {
  const lines = [];
  game.todayCompleted = [];
  game.seasonJustEnded = false;
  game.seasonGoalMet = false;

  if (game.upgrades.sprinkler) {
    for (const b of game.beds) if (b.crop) b.moisture = 1;
    lines.push('💧 Sprinkler watered every bed overnight.');
  }
  for (const bed of game.beds) {
    const ev = advanceDayBed(bed, game.season, game.upgrades.fertilizer);
    if (!ev) continue;
    if (ev.kind === 'failed') {
      game.stats.lost += 1;
      lines.push('✗ ' + cropName(ev.crop) + ' died — no water for 2 mornings.');
    } else if (ev.kind === 'wilted') {
      lines.push('⚠ ' + cropName(ev.crop) + ' wilted — soil dried out. Water it tomorrow!');
    } else if (ev.kind === 'matured') {
      lines.push('✓ ' + cropName(ev.crop) + ' is ready to pick' + (ev.reason.includes('slowly') ? ' (grew slowly — out of season)' : '') + '.');
    }
  }
  for (const title of game.todayCompleted) lines.push('✓ Order "' + title + '" delivered.');
  const missed = expireOrders(game.orders, game.absDay + 1);
  for (const o of missed) lines.push('✗ Order "' + o.title + '" missed its deadline.');

  // Advance the calendar.
  game.absDay += 1;
  if (game.day >= DAYS_PER_SEASON) {
    game.seasonJustEnded = true;
    const goal = SEASON_GOALS[game.season];
    if (game.seasonEarned >= goal) {
      game.seasonGoalMet = true;
      game.coins += SEASON_BONUS;
      game.score += 200;
      lines.push('🎉 ' + SEASONS[game.season] + ' goal met (' + goal + ' coins)! Bonus +🪙' + SEASON_BONUS + '.');
    } else {
      lines.push(SEASONS[game.season] + ' goal missed (' + game.seasonEarned + '/' + goal + ' coins).');
    }
    game.seasonEarned = 0;
    game.day = 1;
    game.season += 1;
  } else {
    game.day += 1;
  }

  // Tip: what to plant next, from the coming season's prices.
  const nextSeason = Math.min(game.season, 3);
  const boosts = seasonBoosts(nextSeason).map((id) => cropById(id).name);
  game.report = {
    lines,
    tip: game.season > 3
      ? 'The year is done — sell everything you have left!'
      : boosts.join(' & ') + ' pay 2× in ' + SEASONS[nextSeason] + ' — plant them now.',
  };

  if (game.season > 3) {
    game.over = true;
    game.won = ordersDoneCount(game.orders) >= 6;
    Sfx.win();
  }
  return game.report;
};

function cropName(id) {
  const c = cropById(id);
  return c ? c.name : id;
}

game.endDay = function () {
  if (game.overlay || game.over) return;
  game.applyDayEnd();
  Sfx.dayEnd();
  game.overlay = game.over ? 'over' : 'report';
};

game.dismissOverlay = function () {
  if (game.overlay === 'report' || game.overlay === 'title' || game.overlay === 'pause' || game.overlay === 'orders') {
    game.overlay = null;
    Sfx.click();
  }
};

game.togglePause = function () {
  if (game.overlay === 'pause') game.overlay = null;
  else if (game.overlay === 'shop' || game.overlay === 'orders' || game.overlay === 'report') game.overlay = null;
  else if (!game.overlay && !game.over) game.overlay = 'pause';
  Sfx.click();
};

game.toggleOrders = function () {
  if (game.overlay === 'orders') game.overlay = null;
  else if (!game.overlay) game.overlay = 'orders';
  Sfx.click();
};

game.restart = function () {
  const keep = game.shotMode;
  Object.assign(game, freshState());
  game.layout = computeLayout();
  game.shotMode = keep;
  game.overlay = 'title';
};

// ---- clicks ----

game.handleClick = function (x, y, layout) {
  const L = layout;
  const inRect = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  if (game.overlay === 'title') { game.dismissOverlay(); return; }
  if (game.overlay === 'report') { game.dismissOverlay(); return; }
  if (game.overlay === 'orders') { game.dismissOverlay(); return; }
  if (game.overlay === 'pause') { game.dismissOverlay(); return; }
  if (game.overlay === 'over') {
    if (inRect({ x: 520, y: 390, w: 240, h: 52 })) game.restart();
    return;
  }
  if (game.overlay === 'shop') {
    // Upgrade buy buttons.
    let y0 = 205;
    for (let i = 0; i < SHOP.length; i++) {
      if (inRect({ x: 800, y: y0 + 10, w: 104, h: 38 })) { game.buyUpgrade(SHOP[i].id); return; }
      y0 += 68;
    }
    // Seed packet buttons.
    const baseY = 205 + SHOP.length * 68 + 30;
    CROPS.forEach((crop, i) => {
      const px = 378 + (i % 3) * 190;
      const py = baseY + Math.floor(i / 3) * 46;
      if (inRect({ x: px + 96, y: py - 2, w: 78, h: 30 })) game.buySeeds(crop.id);
    });
    // Click outside the panel closes the shop.
    if (!inRect({ x: 330, y: 110, w: 620, h: 480 })) game.overlay = null;
    return;
  }

  if (inRect(L.endDayBtn)) { game.endDay(); return; }
  if (inRect(L.shopBtn)) { game.overlay = 'shop'; Sfx.click(); return; }
  if (inRect(L.sellBtn)) { game.sellHarvest(); return; }
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(L.seedSlots[i])) { game.selectSeed(CROPS[i].id); return; }
  }
  for (let i = 0; i < L.beds.length; i++) {
    if (inRect(L.beds[i])) { game.useToolOnBed(i); return; }
  }
};

// ---- frame loop ----

let lastT = 0;
let fpsFrames = 0;
let fpsTime = 0;
let lastWaterAt = 0;

function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0.016);
  lastT = t;
  if (!game.shotMode) {
    game.time += dt;
    // Particles drift and fade; popups float up and out.
    for (const p of game.particles) {
      p.life -= dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      p.vy = (p.vy || 0) + 60 * dt;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const p of game.popups) p.life -= dt;
    game.popups = game.popups.filter((p) => p.life > 0);
    // Hold-to-water: keep the can pouring while the mouse is held on a bed.
    if (game.mouse.down && game.tool === 'water' && !game.overlay && game.mouse.overBed >= 0) {
      if (game.time - lastWaterAt > 0.18) {
        lastWaterAt = game.time;
        game.useToolOnBed(game.mouse.overBed);
      }
    }
    // FPS meter.
    fpsFrames += 1;
    fpsTime += dt;
    if (fpsTime >= 0.5) {
      game.fps = Math.round(fpsFrames / fpsTime);
      fpsFrames = 0;
      fpsTime = 0;
    }
  } else {
    game.time = 1.234; // frozen so staged shots are pixel-stable
  }

  drawBackground(ctx, game.season, game.time);
  drawBeds(ctx, game);
  drawParticles(ctx, game);
  drawPopups(ctx, game);
  drawWateringCan(ctx, game);
  drawCalendar(ctx, game);
  drawOrderBoard(ctx, game);
  drawBottomBar(ctx, game);
  drawTopBar(ctx, game);
  if (game.overlay === 'title') drawTitle(ctx, game);
  else if (game.overlay === 'shop') drawShop(ctx, game);
  else if (game.overlay === 'report') drawDayReport(ctx, game);
  else if (game.overlay === 'orders') drawOrderBoardFull(ctx, game);
  else if (game.overlay === 'pause') drawPause(ctx);
  else if (game.overlay === 'over') drawGameOver(ctx, game);
  if (!game.shotMode && game.fps > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(game.fps + ' fps', VIEW_W - 12, VIEW_H - 100);
    ctx.textAlign = 'left';
  }
}

// ---- self-test: drives the real update loop through the real public actions ----

function runSelfTest() {
  const lines = [];
  let passed = 0;
  let failed = 0;
  function check(name, ok, detail) {
    lines.push((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
    if (ok) passed += 1; else failed += 1;
    console.log(lines[lines.length - 1]);
  }

  // 1. Plant a seed in a bed.
  Object.assign(game, freshState()); game.layout = computeLayout();
  game.overlay = null;
  game.selectSeed('lettuce');
  const plantRes = game.useToolOnBed(0);
  check('plant lettuce in bed 0', plantRes === 'ok' && game.beds[0].crop === 'lettuce' && game.seeds.lettuce === 3,
    'crop=' + game.beds[0].crop + ' seeds=' + game.seeds.lettuce);

  // 2. Water darkens the soil and the moisture carries into the next day.
  game.setTool('water');
  game.useToolOnBed(0);
  const m0 = game.beds[0].moisture;
  game.applyDayEnd();
  check('water + moisture carries', m0 === 1 && game.beds[0].moisture > 0.3 && game.beds[0].growth > 0,
    'm0=' + m0 + ' after=' + game.beds[0].moisture.toFixed(2) + ' growth=' + game.beds[0].growth.toFixed(2));

  // 3. Growth across a day boundary reaches maturity (lettuce: 2 watered days).
  game.setTool('water');
  game.useToolOnBed(0);
  game.applyDayEnd();
  check('lettuce matures in 2 days', game.beds[0].stage === 3 && game.beds[0].growth === 1,
    'stage=' + game.beds[0].stage);

  // 4. Harvest adds to the inventory.
  game.setTool('harvest');
  const got = game.useToolOnBed(0);
  check('harvest adds to inventory', got === 'lettuce' && game.harvest.lettuce === 1 && !game.beds[0].crop,
    'got=' + got + ' inv=' + (game.harvest.lettuce || 0));

  // 5. An order completes through the real harvest path and pays.
  Object.assign(game, freshState()); game.layout = computeLayout();
  game.overlay = null;
  game.orders[0].progress = 5; // Salad Rush needs 6 lettuce
  const coinsBefore = game.coins;
  game.selectSeed('lettuce');
  game.useToolOnBed(1);
  game.setTool('water'); game.useToolOnBed(1); game.applyDayEnd();
  game.useToolOnBed(1); game.applyDayEnd();
  game.setTool('harvest');
  game.useToolOnBed(1);
  check('order completes and pays', game.orders[0].done === true && game.coins === coinsBefore + 30,
    'done=' + game.orders[0].done + ' coins=' + game.coins + ' (was ' + coinsBefore + ')');

  // 6. Wilt then failure, with a diagnosis in the Day Report.
  Object.assign(game, freshState()); game.layout = computeLayout();
  game.overlay = null;
  game.selectSeed('carrot');
  game.useToolOnBed(0);
  game.applyDayEnd(); // moisture 0.55 -> 0, still grows
  game.applyDayEnd(); // dry morning 1: wilts
  const wilted = game.beds[0].wilted;
  game.applyDayEnd(); // dry morning 2: dies
  const reportText = (game.report.lines || []).join(' ');
  check('wilt then fail + diagnosis', wilted && !game.beds[0].crop && /died|wilted/i.test(reportText),
    'wilted=' + wilted + ' crop=' + game.beds[0].crop + ' report="' + reportText.slice(0, 80) + '"');

  // 7. Shop upgrade applies and charges.
  Object.assign(game, freshState()); game.layout = computeLayout();
  game.overlay = null;
  game.coins = 200;
  const bought = game.buyUpgrade('bigCan');
  check('shop upgrade applies', bought && game.upgrades.bigCan && game.coins === 120,
    'coins=' + game.coins);
  check('shop refuses a repeat buy', game.buyUpgrade('bigCan') === false, '');

  // 8. Selling pays the season price.
  game.harvest = { tomato: 2 };
  const sold = game.sellHarvest();
  check('sell pays market price', sold === 36 && game.coins === 156,
    'sold=' + sold + ' coins=' + game.coins);

  // 9. Game over at the end of Winter, then restart works.
  Object.assign(game, freshState()); game.layout = computeLayout();
  game.overlay = null;
  game.season = 3; game.day = 7; game.absDay = 28;
  game.applyDayEnd();
  check('year ends after Winter Day 7', game.over === true && game.season === 4,
    'over=' + game.over + ' season=' + game.season);
  game.restart();
  check('restart resets the year', game.season === 0 && game.day === 1 && game.absDay === 1 && !game.over,
    'season=' + game.season + ' day=' + game.day);

  // 10. Season boost doubles the price.
  const tomato = cropById('tomato');
  check('summer doubles tomato price', sellPrice(tomato, 1, false) === 36 && sellPrice(tomato, 0, false) === 18,
    'summer=' + sellPrice(tomato, 1, false) + ' spring=' + sellPrice(tomato, 0, false));

  window.__selftest = { passed, failed, lines, done: true };
  console.log('SELFTEST ' + passed + ' passed, ' + failed + ' failed');
}

// ---- boot ----

bindInput(canvas, game);
window.__game = game;
window.__fps = () => game.fps;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  game.overlay = null;
  applyShot(game, shotName);
}
if (params.get('selftest') === '1') {
  game.overlay = null;
  setTimeout(runSelfTest, 400);
}
requestAnimationFrame(frame);
