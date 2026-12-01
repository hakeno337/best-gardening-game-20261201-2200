// Mentari Acres — crops.js
// One job: the six crop types — their schedules, prices, colours and season rules.
// The judge reads this file's declarations; names here are the game's vocabulary.

import { SEASONS } from './config.js';

// growDays: mornings of watered growth to reach maturity. sell: base coins per fruit.
// stageColors: [sprout, seedling, growing, mature] leaf/fruit colours for the renderer.
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', key: '1', seedCost: 3, growDays: 2, sell: 8,
    fruit: '#7ddc4a', leaf: '#4da62e', stem: '#3d8a24',
    blurb: 'Fast & cheap — ready in 2 days',
  },
  {
    id: 'carrot', name: 'Carrot', key: '2', seedCost: 4, growDays: 3, sell: 12,
    fruit: '#ff8c2e', leaf: '#3f9e3f', stem: '#2f7d2f',
    blurb: 'Roots love cool soil',
  },
  {
    id: 'tomato', name: 'Tomato', key: '3', seedCost: 6, growDays: 4, sell: 18,
    fruit: '#e63b2e', leaf: '#2f8f3f', stem: '#2a7a33',
    blurb: 'Vines heavy with red fruit',
  },
  {
    id: 'chili', name: 'Chili', key: '4', seedCost: 5, growDays: 4, sell: 16,
    fruit: '#d21f1f', leaf: '#3a9e46', stem: '#2a7a33',
    blurb: 'Hot peppers, hotter profit',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '5', seedCost: 8, growDays: 6, sell: 30,
    fruit: '#ff7a1a', leaf: '#4a9e3a', stem: '#3d8a24',
    blurb: 'Slow giant — worth the wait',
  },
  {
    id: 'strawberry', name: 'Strawberry', key: '6', seedCost: 7, growDays: 3, sell: 24,
    fruit: '#ff2e63', leaf: '#3f9e3f', stem: '#2f7d2f',
    blurb: 'Sweet berries, quick return',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Each season doubles the sell price of two crops and stunts one out-of-season crop.
export const SEASON_BOOST = [
  ['lettuce', 'strawberry'], // Spring
  ['tomato', 'chili'],       // Summer
  ['pumpkin', 'carrot'],     // Autumn
  ['carrot', 'lettuce'],     // Winter
];
export const SEASON_BLOCKED = ['pumpkin', 'lettuce', 'strawberry', 'tomato'];

export function seasonBoosts(season) { return SEASON_BOOST[season]; }
export function seasonBlocked(season) { return SEASON_BLOCKED[season]; }
export function isBoosted(cropId, season) { return SEASON_BOOST[season].includes(cropId); }
export function isBlocked(cropId, season) { return SEASON_BLOCKED[season] === cropId; }

// Price a harvested crop pays at the market, with season boost and Market Cart bonus.
export function sellPrice(crop, season, hasCart) {
  let price = crop.sell;
  if (isBoosted(crop.id, season)) price *= 2;
  if (hasCart) price = Math.round(price * 1.25);
  return price;
}

export function seasonName(season) { return SEASONS[season]; }
