// Mentari Acres — shots.js
// One job: deterministic staged scenes for the four screenshots (?shot=cover|harvest|
// orders|autumn). Each sets an exact game state — beds at chosen stages, coins, orders,
// tool in hand — so the screenshots are real renders of the real game, reproducible.

import { cropById } from './crops.js';

function setBed(game, i, cropId, stage, growth, moisture) {
  const b = game.beds[i];
  b.crop = cropId;
  b.stage = stage;
  b.growth = growth;
  b.moisture = moisture;
  b.dryDays = 0;
  b.wilted = false;
  b.failed = false;
}

function bedCenter(game, i) {
  const r = game.layout.beds[i];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// The cover: a mid-play Spring day with beds at all four stages, the can in hand over a
// bed, seed + harvest inventory stocked, and the calendar showing Spring.
export function shotCover(game) {
  game.season = 0; game.day = 3; game.absDay = 3;
  game.coins = 128; game.score = 340; game.seasonEarned = 86;
  game.seeds = { lettuce: 6, carrot: 4, tomato: 3, chili: 2, pumpkin: 2, strawberry: 3 };
  game.harvest = { lettuce: 2, tomato: 1, strawberry: 1 };
  setBed(game, 0, 'lettuce', 3, 1, 0.8);
  setBed(game, 1, 'carrot', 2, 0.6, 0.9);
  setBed(game, 2, 'tomato', 1, 0.3, 0.5);
  setBed(game, 3, 'chili', 0, 0.08, 0.7);
  setBed(game, 4, 'pumpkin', 2, 0.55, 0.4);
  setBed(game, 5, 'strawberry', 3, 1, 0.85);
  setBed(game, 6, 'lettuce', 1, 0.35, 0.6);
  setBed(game, 7, 'tomato', 3, 1, 0.75);
  game.orders[0].progress = 4; // Salad Rush
  game.orders[1].progress = 3; // Tomato Rush
  game.orders[2].progress = 2; // Berry Basket
  game.tool = 'water';
  game.selectedSeed = 'tomato';
  const c = bedCenter(game, 1);
  game.mouse = { x: c.x, y: c.y - 10, down: true, overBed: 1 };
}

// The harvest: a Summer day with baskets full, ripe crops glowing and popups mid-flight.
export function shotHarvest(game) {
  game.season = 1; game.day = 5; game.absDay = 12;
  game.coins = 245; game.score = 620; game.seasonEarned = 150;
  game.seeds = { lettuce: 3, carrot: 2, tomato: 2, chili: 3, pumpkin: 1, strawberry: 2 };
  game.harvest = { lettuce: 5, carrot: 3, tomato: 6, chili: 4, strawberry: 2 };
  setBed(game, 0, 'tomato', 3, 1, 0.8);
  setBed(game, 1, 'chili', 3, 1, 0.85);
  setBed(game, 2, 'lettuce', 3, 1, 0.7);
  setBed(game, 3, 'strawberry', 2, 0.6, 0.6);
  setBed(game, 4, 'pumpkin', 2, 0.5, 0.5);
  setBed(game, 5, 'carrot', 3, 1, 0.75);
  setBed(game, 6, 'tomato', 2, 0.55, 0.65);
  setBed(game, 7, 'chili', 1, 0.3, 0.6);
  game.orders[0].done = true; game.orders[0].progress = 6;
  game.orders[1].done = true; game.orders[1].progress = 6;
  game.orders[3].progress = 4; // Chili Challenge
  game.orders[4].progress = 5; // Salsa Party
  game.tool = 'harvest';
  game.selectedSeed = 'tomato';
  const c0 = bedCenter(game, 0);
  const c1 = bedCenter(game, 1);
  game.mouse = { x: c0.x, y: c0.y - 10, down: false, overBed: 0 };
  game.popups = [
    { text: '+1 🍅 Tomato!', x: c0.x, y: c0.y - 60, life: 0.7, maxLife: 1 },
    { text: '+1 🌶 Chili!', x: c1.x, y: c1.y - 60, life: 0.55, maxLife: 1 },
  ];
  game.particles = [
    { x: c0.x - 20, y: c0.y - 40, life: 0.6, maxLife: 1, size: 4, color: '#e63b2e' },
    { x: c0.x + 24, y: c0.y - 52, life: 0.5, maxLife: 1, size: 3, color: '#ffd23f' },
    { x: c1.x + 10, y: c1.y - 44, life: 0.65, maxLife: 1, size: 4, color: '#d21f1f' },
    { x: c1.x - 26, y: c1.y - 30, life: 0.4, maxLife: 1, size: 3, color: '#7ddc4a' },
  ];
}

// The orders board: Autumn, the full 12-job board open with a Day Report that names
// exactly why two crops failed and what to plant next.
export function shotOrders(game) {
  game.season = 2; game.day = 6; game.absDay = 20;
  game.coins = 310; game.score = 880; game.seasonEarned = 210;
  game.seeds = { lettuce: 2, carrot: 5, tomato: 1, chili: 2, pumpkin: 3, strawberry: 1 };
  game.harvest = { pumpkin: 2, carrot: 4 };
  setBed(game, 0, 'pumpkin', 3, 1, 0.8);
  setBed(game, 1, 'carrot', 2, 0.6, 0.6);
  setBed(game, 2, 'tomato', 1, 0.25, 0.3);
  setBed(game, 3, 'chili', 0, 0.1, 0.5);
  setBed(game, 4, 'pumpkin', 3, 1, 0.85);
  setBed(game, 5, 'carrot', 3, 1, 0.7);
  setBed(game, 6, 'strawberry', 1, 0.3, 0.4);
  setBed(game, 7, 'pumpkin', 2, 0.5, 0.6);
  game.orders[0].done = true; game.orders[0].progress = 6;
  game.orders[1].done = true; game.orders[1].progress = 6;
  game.orders[2].done = true; game.orders[2].progress = 4;
  game.orders[3].done = true; game.orders[3].progress = 6;
  game.orders[4].progress = 5;
  game.orders[5].missed = true;
  game.orders[6].progress = 3;
  game.orders[7].progress = 5;
  game.report = {
    lines: [
      '✗ 2 tomatoes wilted — no water on Day 4, then dry again on Day 5.',
      '✗ 1 strawberry failed — planted out of season (Autumn stunts berries).',
      '✓ 3 pumpkins matured — Autumn soil suits them.',
      '✓ Order "Chili Challenge" delivered: +🪙50.',
    ],
    tip: 'Pumpkin pays 2× in Autumn — plant pumpkins now, skip strawberries.',
  };
  game.overlay = 'orders';
  game.tool = 'water';
  game.mouse = { x: 640, y: 360, down: false, overBed: -1 };
}

// Autumn: the amber palette, mature pumpkins, falling leaves, a rich harvest.
export function shotAutumn(game) {
  game.season = 2; game.day = 6; game.absDay = 20;
  game.coins = 402; game.score = 1050; game.seasonEarned = 260;
  game.seeds = { lettuce: 1, carrot: 4, tomato: 1, chili: 2, pumpkin: 4, strawberry: 0 };
  game.harvest = { pumpkin: 3, carrot: 5, lettuce: 2 };
  setBed(game, 0, 'pumpkin', 3, 1, 0.8);
  setBed(game, 1, 'carrot', 3, 1, 0.75);
  setBed(game, 2, 'tomato', 2, 0.5, 0.4);
  setBed(game, 3, 'chili', 1, 0.3, 0.6);
  setBed(game, 4, 'pumpkin', 3, 1, 0.85);
  setBed(game, 5, 'lettuce', 3, 1, 0.7);
  setBed(game, 6, 'strawberry', 2, 0.55, 0.5);
  setBed(game, 7, 'pumpkin', 1, 0.35, 0.65);
  game.orders[6].progress = 3; // Pumpkin Feast
  game.orders[7].progress = 6; // Root Cellar
  game.orders[8].progress = 2; // Pie Season
  game.tool = 'water';
  game.selectedSeed = 'pumpkin';
  const c = bedCenter(game, 4);
  game.mouse = { x: c.x, y: c.y - 10, down: true, overBed: 4 };
  // Drifting autumn leaves, frozen mid-fall.
  game.particles = [
    { x: 300, y: 150, life: 0.8, maxLife: 1, size: 5, color: '#ff7a3c' },
    { x: 700, y: 220, life: 0.6, maxLife: 1, size: 4, color: '#ffd23f' },
    { x: 950, y: 130, life: 0.7, maxLife: 1, size: 5, color: '#d97b2b' },
    { x: 480, y: 320, life: 0.5, maxLife: 1, size: 4, color: '#ff9d5c' },
  ];
}

export function applyShot(game, name) {
  game.shotMode = true;
  game.overlay = null;
  game.report = null;
  if (name === 'cover') shotCover(game);
  else if (name === 'harvest') shotHarvest(game);
  else if (name === 'orders') shotOrders(game);
  else if (name === 'autumn') shotAutumn(game);
  else return false;
  return true;
}
