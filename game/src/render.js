// Mentari Acres — render.js
// One job: everything drawn in the garden — sky, hills, beds, crops at four growth stages,
// the watering can in hand, particles and floating popups. HUD panels live in hud.js.

import { VIEW_W, VIEW_H, SEASON_STYLE, BED_W, BED_H, mulberry32 } from './config.js';
import { cropById } from './crops.js';
import { soilShade } from './soil.js';

let bgCache = null;
let bgSeason = -1;

// Pre-rendered background, rebuilt only when the season changes (keeps 60 fps cheap).
export function drawBackground(ctx, season, time) {
  if (!bgCache || bgSeason !== season) {
    bgCache = document.createElement('canvas');
    bgCache.width = VIEW_W;
    bgCache.height = VIEW_H;
    paintBackground(bgCache.getContext('2d'), season);
    bgSeason = season;
  }
  ctx.drawImage(bgCache, 0, 0);
  const style = SEASON_STYLE[season];
  // Drifting clouds and sun glint, cheap and alive.
  drawCloud(ctx, 180 + ((time * 6) % 1400) - 200, 78, 0.9);
  drawCloud(ctx, 900 + ((time * 4) % 1200) - 200, 52, 0.7);
  drawSun(ctx, 1160, 88, time, season);
  ctx.fillStyle = style.tint;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function paintBackground(b, season) {
  const s = SEASON_STYLE[season];
  const sky = b.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, s.skyTop);
  sky.addColorStop(1, s.skyBot);
  b.fillStyle = sky;
  b.fillRect(0, 0, VIEW_W, VIEW_H);
  // Rolling hills behind the garden.
  b.fillStyle = s.hill;
  b.beginPath();
  b.moveTo(0, 300);
  b.bezierCurveTo(220, 210, 420, 320, 700, 260);
  b.bezierCurveTo(950, 210, 1120, 300, VIEW_W, 260);
  b.lineTo(VIEW_W, 420);
  b.lineTo(0, 420);
  b.closePath();
  b.fill();
  // Grass field the beds sit on.
  const grass = b.createLinearGradient(0, 300, 0, VIEW_H);
  grass.addColorStop(0, s.grass);
  grass.addColorStop(1, s.grassDark);
  b.fillStyle = grass;
  b.fillRect(0, 300, VIEW_W, VIEW_H - 300);
  // Grass tufts, flowers and pebbles — deterministic scatter so shots are stable.
  const rng = mulberry32(1234 + season * 77);
  for (let i = 0; i < 260; i++) {
    const x = rng() * VIEW_W;
    const y = 310 + rng() * (VIEW_H - 320);
    if (x > 196 && x < 1084 && y > 60 && y < 630) continue; // keep the garden plot clear
    const r = rng();
    if (r < 0.55) {
      b.strokeStyle = s.grassDark;
      b.lineWidth = 2;
      b.beginPath();
      b.moveTo(x, y); b.lineTo(x - 3, y - 7); b.moveTo(x, y); b.lineTo(x + 3, y - 8);
      b.stroke();
    } else if (r < 0.8) {
      b.fillStyle = ['#ff8fb3', '#ffd23f', '#ffffff', '#ff9d5c'][Math.floor(rng() * 4)];
      b.beginPath(); b.arc(x, y, 3.2, 0, Math.PI * 2); b.fill();
      b.fillStyle = '#fff8d0';
      b.beginPath(); b.arc(x, y, 1.4, 0, Math.PI * 2); b.fill();
    } else {
      b.fillStyle = 'rgba(0,0,0,0.12)';
      b.beginPath(); b.ellipse(x, y, 4, 2.4, 0, 0, Math.PI * 2); b.fill();
    }
  }
  // Wooden fence along the top of the garden.
  b.fillStyle = s.plankDark;
  b.fillRect(196, 288, 888, 8);
  for (let x = 200; x < 1084; x += 44) {
    b.fillStyle = s.plank;
    roundRect(b, x, 258, 12, 40, 4);
    b.fill();
    b.fillStyle = 'rgba(255,255,255,0.18)';
    b.fillRect(x, 258, 12, 5);
  }
  // Snow caps in winter, blossom drifts in spring.
  if (season === 3) {
    b.fillStyle = 'rgba(255,255,255,0.85)';
    for (let x = 200; x < 1084; x += 44) { b.beginPath(); b.arc(x + 6, 259, 7, 0, Math.PI * 2); b.fill(); }
  }
  if (season === 0) {
    b.fillStyle = 'rgba(255,183,213,0.7)';
    const r2 = mulberry32(99);
    for (let i = 0; i < 24; i++) { b.beginPath(); b.arc(210 + r2() * 860, 300 + r2() * 20, 2.5, 0, Math.PI * 2); b.fill(); }
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * scale, y + 5 * scale, 28 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 30 * scale, y + 5 * scale, 30 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSun(ctx, x, y, time, season) {
  const pulse = 1 + Math.sin(time * 0.8) * 0.04;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 74 * pulse);
  glow.addColorStop(0, 'rgba(255, 224, 102, 0.95)');
  glow.addColorStop(0.45, 'rgba(255, 214, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 74 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = season === 3 ? '#fff3c4' : '#ffdf4d';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 190, 60, 0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.15;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32);
    ctx.lineTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42);
    ctx.stroke();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- beds and crops ----

export function drawBeds(ctx, game) {
  const style = SEASON_STYLE[game.season];
  game.layout.beds.forEach((bed, i) => {
    const b = game.beds[i];
    const hover = game.mouse.overBed === i && !game.overlay;
    // Wooden plank border.
    ctx.fillStyle = hover ? '#c98f4e' : style.plank;
    roundRect(ctx, bed.x - 6, bed.y - 6, BED_W + 12, BED_H + 12, 12);
    ctx.fill();
    ctx.fillStyle = style.plankDark;
    for (let px = bed.x - 2; px < bed.x + BED_W; px += 34) {
      ctx.beginPath(); ctx.arc(px, bed.y - 6, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px, bed.y + BED_H + 6, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // Soil, dark when wet, pale and cracked when dry.
    ctx.fillStyle = soilShade(b.moisture, style);
    roundRect(ctx, bed.x, bed.y, BED_W, BED_H - 34, 8);
    ctx.fill();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    for (let fy = bed.y + 26; fy < bed.y + BED_H - 50; fy += 30) {
      ctx.beginPath(); ctx.moveTo(bed.x + 10, fy); ctx.lineTo(bed.x + BED_W - 10, fy); ctx.stroke();
    }
    if (b.moisture < 0.2 && b.crop) {
      ctx.strokeStyle = 'rgba(60,35,10,0.5)';
      ctx.beginPath();
      ctx.moveTo(bed.x + 40, bed.y + 40); ctx.lineTo(bed.x + 70, bed.y + 70); ctx.lineTo(bed.x + 55, bed.y + 100);
      ctx.moveTo(bed.x + 140, bed.y + 50); ctx.lineTo(bed.x + 120, bed.y + 90);
      ctx.stroke();
    }
    // Moisture bar along the bed's top edge.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, bed.x + 8, bed.y + 6, BED_W - 16, 7, 3); ctx.fill();
    ctx.fillStyle = b.moisture > 0.35 ? '#4db2ff' : '#ffb03a';
    roundRect(ctx, bed.x + 8, bed.y + 6, (BED_W - 16) * b.moisture, 7, 3); ctx.fill();

    if (b.crop) drawCrop(ctx, game, b, bed);
    else if (hover && game.tool === 'plant') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click to plant ' + cropById(game.selectedSeed).name, bed.x + BED_W / 2, bed.y + 110);
    }
    // Bed label strip: crop name + stage, or "Empty bed".
    ctx.fillStyle = 'rgba(20, 26, 12, 0.55)';
    roundRect(ctx, bed.x, bed.y + BED_H - 30, BED_W, 30, 8); ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    if (b.crop) {
      const crop = cropById(b.crop);
      const stageNames = ['Sprout', 'Seedling', 'Growing', 'READY!'];
      let label = crop.name + ' · ' + stageNames[b.stage];
      if (b.wilted) label = crop.name + ' · THIRSTY!';
      ctx.fillText(label, bed.x + BED_W / 2, bed.y + BED_H - 10);
    } else {
      ctx.fillStyle = 'rgba(255,248,230,0.75)';
      ctx.fillText('Empty bed', bed.x + BED_W / 2, bed.y + BED_H - 10);
    }
    if (b.stage === 3 && b.crop) {
      const bob = Math.sin(game.time * 3 + i) * 3;
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('✦ HARVEST ✦', bed.x + BED_W / 2, bed.y + 26 + bob);
    }
  });
}

// One crop, drawn procedurally at its growth stage. Sway is a gentle sine so the
// garden never looks stiff; wilted crops droop and brown.
export function drawCrop(ctx, game, b, bed) {
  const crop = cropById(b.crop);
  const cx = bed.x + BED_W / 2;
  const baseY = bed.y + BED_H - 52;
  const sway = b.wilted ? 0 : Math.sin(game.time * 1.6 + bed.x * 0.02) * 0.06;
  const leaf = b.wilted ? '#8a6d3b' : crop.leaf;
  const fruit = b.wilted ? '#a08a5a' : crop.fruit;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (b.stage === 0) {
    // Sprout: two tiny leaves poking out.
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, -7, -13, 8, 4, -0.5); ellipse(ctx, 7, -13, 8, 4, 0.5);
  } else if (b.stage === 1) {
    // Seedling: stem with a ring of leaves.
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, -12, -22, 13, 6, -0.6); ellipse(ctx, 12, -22, 13, 6, 0.6);
    ellipse(ctx, 0, -34, 9, 13, 0);
  } else if (b.stage === 2) {
    drawMaturePlant(ctx, crop, leaf, fruit, 0.62, true);
  } else {
    drawMaturePlant(ctx, crop, leaf, fruit, 1, false);
    // Mature sparkle.
    ctx.fillStyle = 'rgba(255, 240, 140, 0.9)';
    const sx = Math.sin(game.time * 2.4 + bed.x) * 22;
    star(ctx, sx, -78, 5);
  }
  ctx.restore();
}

function drawMaturePlant(ctx, crop, leaf, fruit, scale, forming) {
  ctx.save();
  ctx.scale(scale, scale);
  if (crop.id === 'lettuce') {
    ctx.fillStyle = leaf;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 16, -26 + Math.sin(a) * 8, 16, 10, a);
    }
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.arc(0, -28, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-7, -34, 7, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'carrot') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-8, -44); ctx.moveTo(0, -6); ctx.lineTo(0, -50); ctx.moveTo(0, -6); ctx.lineTo(9, -44); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, -10, -46, 10, 5, -0.7); ellipse(ctx, 0, -52, 10, 5, 0); ellipse(ctx, 10, -46, 10, 5, 0.7);
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(13, -8); ctx.lineTo(4, 26); ctx.lineTo(-4, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-9, 2, 18, 2); ctx.fillRect(-7, 10, 14, 2);
  } else if (crop.id === 'tomato' || crop.id === 'chili') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6, -40, 0, -66); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, -18, -34, 16, 8, -0.5); ellipse(ctx, 18, -44, 16, 8, 0.5); ellipse(ctx, -8, -58, 13, 7, -0.3);
    ctx.fillStyle = fruit;
    if (crop.id === 'tomato') {
      const spots = [[-12, -50], [12, -62], [0, -38], [16, -30]];
      for (const [fx, fy] of spots) { ctx.beginPath(); ctx.arc(fx, fy, forming ? 5 : 9, 0, Math.PI * 2); ctx.fill(); }
    } else {
      for (const [fx, fy, rot] of [[-12, -48, 0.5], [12, -60, -0.4], [2, -34, 0.2]]) {
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(rot);
        ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(6, 0, 0, 12); ctx.quadraticCurveTo(-6, 0, 0, -11); ctx.fill();
        ctx.restore();
      }
    }
  } else if (crop.id === 'pumpkin') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -20, -44, -8); ctx.moveTo(0, 0); ctx.quadraticCurveTo(30, -24, 46, -12); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, -44, -12, 14, 8, -0.4); ellipse(ctx, 46, -16, 14, 8, 0.4); ellipse(ctx, 0, -30, 15, 8, 0);
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.ellipse(0, -14, forming ? 16 : 26, forming ? 13 : 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(180, 80, 0, 0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -14, 14, 18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -14, 7, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3d8a24';
    ctx.fillRect(-2, -40, 5, 10);
  } else if (crop.id === 'strawberry') {
    ctx.fillStyle = leaf;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 14, -18 + Math.sin(a) * 6, 13, 8, a);
    }
    ctx.fillStyle = fruit;
    const spots = [[-14, -16], [12, -24], [0, -10], [16, -8], [-4, -30]];
    for (const [fx, fy] of spots) {
      ctx.beginPath(); ctx.arc(fx, fy, forming ? 4 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fruit;
    }
  }
  ctx.restore();
}

function ellipse(ctx, x, y, rx, ry, rot) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}

// ---- watering can cursor, particles, popups ----

export function drawWateringCan(ctx, game) {
  if (game.tool !== 'water' || game.overlay) return;
  const x = game.mouse.x;
  const y = game.mouse.y;
  if (x < 200 || x > 1084 || y < 60 || y > 640) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  // Body
  ctx.fillStyle = '#5b8fd6';
  roundRect(ctx, -26, -16, 52, 34, 8); ctx.fill();
  ctx.fillStyle = '#7fb0e8';
  roundRect(ctx, -26, -16, 52, 12, 8); ctx.fill();
  // Spout
  ctx.strokeStyle = '#4a7cc0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -6); ctx.lineTo(44, 6); ctx.stroke();
  ctx.fillStyle = '#4a7cc0';
  ctx.beginPath(); ctx.arc(46, 8, 6, 0, Math.PI * 2); ctx.fill();
  // Handle
  ctx.strokeStyle = '#3f6ea8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-28, 2, 12, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  // Droplets while watering.
  if (game.mouse.down) {
    ctx.fillStyle = 'rgba(120, 190, 255, 0.9)';
    for (let i = 0; i < 5; i++) {
      const dy = ((game.time * 220 + i * 22) % 60);
      ctx.beginPath(); ctx.arc(46 + (i % 2) * 8 - 4, 16 + dy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, game) {
  for (const p of game.particles) {
    if (p.life <= 0) continue;
    const t = p.life / p.maxLife;
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, game) {
  ctx.textAlign = 'center';
  for (const p of game.popups) {
    if (p.life <= 0) continue;
    const t = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    const y = p.y - t * 34;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillText(p.text, p.x, y);
  }
  ctx.globalAlpha = 1;
}
