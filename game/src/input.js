// Mentari Acres — input.js
// One job: keyboard + mouse. Hit-tests beds, seed slots and buttons against the shared
// layout, and hands the game plain intents (plant / water / harvest / buy / sell / end day).

import { computeLayout, VIEW_W, VIEW_H } from './config.js';
import { CROPS } from './crops.js';
import { Sfx } from './audio.js';

function inside(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

// The game object must expose: state, selectSeed(id), useToolOnBed(i), buyUpgrade(id),
// sellHarvest(), endDay(), dismissOverlay(), togglePause(), restart(), setTool(t).
export function bindInput(canvas, game) {
  const layout = computeLayout();

  function onMove(e) {
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    game.mouse.overBed = -1;
    layout.beds.forEach((b, i) => { if (inside(b, p.x, p.y)) game.mouse.overBed = i; });
  }

  function onDown(e) {
    Sfx.unlock();
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    game.mouse.down = true;
    game.handleClick(p.x, p.y, layout);
  }

  function onUp() { game.mouse.down = false; }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('mouseleave', () => { game.mouse.overBed = -1; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    Sfx.unlock();
    if (game.overlay === 'title') { game.dismissOverlay(); return; }
    if (game.overlay === 'over' && k === 'r') { game.restart(); return; }
    if (game.overlay === 'pause' && k === 'r') { game.restart(); return; }
    if (k === 'escape') { game.togglePause(); return; }
    if (k === 'o') { game.toggleOrders(); return; }
    if (game.overlay) {
      if (k === 'enter' || k === ' ') { game.dismissOverlay(); }
      return;
    }
    if (k >= '1' && k <= '6') {
      game.selectSeed(CROPS[Number(k) - 1].id);
    } else if (k === 'w') {
      game.setTool('water');
    } else if (k === 'h') {
      game.setTool('harvest');
    } else if (k === 'enter' || k === ' ') {
      game.endDay();
    } else if (k === 'm') {
      game.muted = Sfx.toggleMute();
    }
  });

  return layout;
}

export { inside };
