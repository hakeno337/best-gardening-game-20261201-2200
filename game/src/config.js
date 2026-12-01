// Mentari Acres — config.js
// One job: every tunable number, the layout grid, and the season palette.
// Nothing here draws or mutates game state; other modules read these constants.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOP_H = 58;      // top bar height
export const BOT_H = 92;      // bottom bar height
export const LEFT_W = 196;    // calendar panel width
export const RIGHT_W = 196;   // order board panel width

export const GARDEN = { x: 204, y: 66, w: 872, h: 554 };
export const BED_COLS = 4;
export const BED_ROWS = 2;
export const BED_W = 204;
export const BED_H = 246;
export const BED_GAP_X = 16;
export const BED_GAP_Y = 20;
export const BED_X0 = 210;
export const BED_Y0 = 74;

export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_GOALS = [120, 200, 300, 400]; // coins to earn per season
export const SEASON_BONUS = 50;                    // bonus coins for hitting the goal

// Palette per season: sky, grass, soil, accents. The garden re-skins every season.
export const SEASON_STYLE = [
  { // Spring — fresh green, pink blossom
    skyTop: '#bfe8ff', skyBot: '#fdf6d8', grass: '#7ec850', grassDark: '#5da53a',
    hill: '#8fd06a', soil: '#6b4a2f', soilWet: '#4a2f1c', soilDry: '#9a7b52',
    plank: '#a4713f', plankDark: '#7d5230', leaf: '#3f9e3f', accent: '#ff8fb3',
    tint: 'rgba(255, 190, 220, 0.05)',
  },
  { // Summer — deep green, hot sun
    skyTop: '#8fd4ff', skyBot: '#fff3b0', grass: '#5cb531', grassDark: '#3f8f24',
    hill: '#6fbf4e', soil: '#6b4a2f', soilWet: '#472c18', soilDry: '#a08055',
    plank: '#a4713f', plankDark: '#7d5230', leaf: '#2f8f2f', accent: '#ffd23f',
    tint: 'rgba(255, 220, 80, 0.06)',
  },
  { // Autumn — amber, falling leaves
    skyTop: '#ffd9a0', skyBot: '#ffeecf', grass: '#c9a13b', grassDark: '#a67c2a',
    hill: '#d8b45a', soil: '#6b4a2f', soilWet: '#472c18', soilDry: '#a08055',
    plank: '#9c6a38', plankDark: '#754e28', leaf: '#d97b2b', accent: '#ff7a3c',
    tint: 'rgba(255, 140, 60, 0.07)',
  },
  { // Winter — pale frost, snow caps
    skyTop: '#cfe4f5', skyBot: '#f4f8fb', grass: '#a9c6a0', grassDark: '#8aa887',
    hill: '#c3d6c0', soil: '#5d4030', soilWet: '#3e2a1e', soilDry: '#8a6f52',
    plank: '#8a6242', plankDark: '#64452e', leaf: '#5d8f6a', accent: '#9fd8ff',
    tint: 'rgba(180, 220, 255, 0.08)',
  },
];

export const START_COINS = 40;
export const START_SEEDS = { lettuce: 4, carrot: 3, tomato: 2, chili: 2, pumpkin: 1, strawberry: 2 };

export const SHOP = [
  { id: 'bigCan',     name: 'Big Watering Can', cost: 80,  desc: 'Waters 2 beds with one click' },
  { id: 'fertilizer', name: 'Rich Fertilizer',  cost: 60,  desc: 'All crops grow 50% faster' },
  { id: 'sprinkler',  name: 'Drip Sprinkler',   cost: 150, desc: 'Auto-waters every bed each morning' },
  { id: 'cart',       name: 'Market Cart',      cost: 100, desc: 'Sell prices +25% at the market' },
];

// Button rectangles, computed from the fixed 1280x720 layout so input.js and hud.js agree.
export function computeLayout() {
  const beds = [];
  for (let r = 0; r < BED_ROWS; r++) {
    for (let c = 0; c < BED_COLS; c++) {
      beds.push({
        x: BED_X0 + c * (BED_W + BED_GAP_X),
        y: BED_Y0 + r * (BED_H + BED_GAP_Y),
        w: BED_W, h: BED_H,
      });
    }
  }
  return {
    beds,
    topBar: { x: 0, y: 0, w: VIEW_W, h: TOP_H },
    leftPanel: { x: 8, y: TOP_H + 8, w: LEFT_W, h: VIEW_H - TOP_H - BOT_H - 16 },
    rightPanel: { x: VIEW_W - RIGHT_W - 8, y: TOP_H + 8, w: RIGHT_W, h: VIEW_H - TOP_H - BOT_H - 16 },
    bottomBar: { x: 0, y: VIEW_H - BOT_H, w: VIEW_W, h: BOT_H },
    endDayBtn: { x: VIEW_W - 250, y: 10, w: 118, h: 38 },
    shopBtn: { x: VIEW_W - 124, y: 10, w: 104, h: 38 },
    sellBtn: { x: VIEW_W - 150, y: VIEW_H - BOT_H + 26, w: 128, h: 40 },
    seedSlots: [0, 1, 2, 3, 4, 5].map((i) => ({
      x: 300 + i * 92, y: VIEW_H - BOT_H + 22, w: 86, h: 58,
    })),
  };
}

// Small deterministic RNG (mulberry32) so staged screenshots are stable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
