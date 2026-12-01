// Mentari Acres — orders.js
// One job: the season order board — twelve named delivery jobs with deadlines and rewards.
// Orders are the game's quests: each names a crop, an amount, a deadline day and a coin reward.

import { cropById } from './crops.js';
import { DAYS_PER_SEASON } from './config.js';

// deadline: absolute day number (1..28). season = floor((day-1)/7), day-in-season = (day-1)%7+1.
export const ORDER_DEFS = [
  { id: 'salad-rush',   title: 'Salad Rush',      crop: 'lettuce',    amount: 6,  deadline: 4,  reward: 30 },
  { id: 'tomato-rush',  title: 'Tomato Rush',     crop: 'tomato',     amount: 6,  deadline: 5,  reward: 45 },
  { id: 'berry-basket', title: 'Berry Basket',    crop: 'strawberry', amount: 4,  deadline: 7,  reward: 40 },
  { id: 'chili-chal',   title: 'Chili Challenge', crop: 'chili',      amount: 6,  deadline: 10, reward: 50 },
  { id: 'salsa-party',  title: 'Salsa Party',     crop: 'tomato',     amount: 8,  deadline: 12, reward: 60 },
  { id: 'sun-harvest',  title: 'Sun Harvest',     crop: 'lettuce',    amount: 8,  deadline: 14, reward: 35 },
  { id: 'pumpkin-feast', title: 'Pumpkin Feast',  crop: 'pumpkin',    amount: 4,  deadline: 18, reward: 80 },
  { id: 'root-cellar',  title: 'Root Cellar',     crop: 'carrot',     amount: 8,  deadline: 20, reward: 45 },
  { id: 'pie-season',   title: 'Pie Season',      crop: 'pumpkin',    amount: 5,  deadline: 21, reward: 90 },
  { id: 'winter-greens', title: 'Winter Greens',  crop: 'lettuce',    amount: 6,  deadline: 24, reward: 40 },
  { id: 'frost-carrots', title: 'Frost Carrots',  crop: 'carrot',     amount: 10, deadline: 26, reward: 55 },
  { id: 'grand-harvest', title: 'Grand Harvest',  crop: 'strawberry', amount: 6,  deadline: 28, reward: 70 },
];

export function newOrderState() {
  return ORDER_DEFS.map((d) => ({ ...d, progress: 0, done: false, missed: false }));
}

export function deadlineLabel(order) {
  const season = Math.floor((order.deadline - 1) / DAYS_PER_SEASON);
  const day = ((order.deadline - 1) % DAYS_PER_SEASON) + 1;
  return ['Spring', 'Summer', 'Autumn', 'Winter'][season] + ' Day ' + day;
}

// Orders still open on a given absolute day, in deadline order.
export function activeOrders(orders, absDay) {
  return orders.filter((o) => !o.done && !o.missed && o.deadline >= absDay);
}

export function ordersDoneCount(orders) { return orders.filter((o) => o.done).length; }

// Feed one harvested crop into every open order for it. Returns completed orders.
export function applyHarvestToOrders(orders, cropId, absDay) {
  const completed = [];
  for (const o of orders) {
    if (o.done || o.missed || o.crop !== cropId) continue;
    if (o.deadline < absDay) { o.missed = true; continue; }
    o.progress += 1;
    if (o.progress >= o.amount) { o.done = true; completed.push(o); }
  }
  return completed;
}

// At the end of a day, mark orders whose deadline just passed as missed.
export function expireOrders(orders, absDay) {
  const missed = [];
  for (const o of orders) {
    if (!o.done && !o.missed && o.deadline < absDay) { o.missed = true; missed.push(o); }
  }
  return missed;
}

export function orderCropName(order) {
  const c = cropById(order.crop);
  return c ? c.name : order.crop;
}
