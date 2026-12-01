# Mentari Acres — Best Gardening Game

[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/hakeno337/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/hakeno337/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete, original 2D gardening game for the make.fun bounty
[Best Gardening Game](https://make.fun/bounty/best-gardening-game-20261201-2200).
Vanilla JavaScript + canvas, no libraries, fully offline — it opens in desktop Chrome
from its own static files and plays with keyboard and mouse.

## The game

You run **Mentari Acres**, a sun-drenched hillside garden. Plant seeds in 8 beds,
water them through four visible growth stages, harvest into your basket, and sell at
the market — while the seasons turn and the prices with them.

- **6 crops, 6 schedules** — Lettuce (fast, cheap) to Pumpkin (slow, valuable), plus
  Carrot, Tomato, Chili and Strawberry, each with its own seed cost, grow time and price.
- **Water and soil carry between days** — soil moisture visibly darkens when wet;
  a crop left dry wilts, and two dry mornings kill it.
- **4 seasons × 7 days** — the on-screen calendar advances when you end the day.
  Each season doubles the price of two crops and stunts one out-of-season crop.
- **12 named orders** on the order board (Salad Rush, Pumpkin Feast, Frost Carrots…)
  — deliver the crop by the deadline day for coins.
- **Day Report** — after every day, the game names exactly why a crop failed
  ("2 tomatoes wilted — no water on Day 4") and what to plant next.
- **Shop upgrades** — a bigger watering can, fertilizer, a drip sprinkler and a
  market cart, bought with earned coins. Hit the season's coin goal for a bonus.

## Controls

| Input | Action |
| --- | --- |
| Click a bed | Plant / water / harvest, depending on the tool |
| Keys 1–6 | Pick a seed (and the planting tool) |
| W | Watering can · H harvest basket |
| Enter | End the day |
| O | Open the full order board |
| Esc | Pause · R restart on the year-end screen · M mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, 1280×720 canvas |
| `game/src/config.js` | Tunables, layout grid, season palettes |
| `game/src/crops.js` | The six crops, season boosts and prices |
| `game/src/soil.js` | Bed model: plant, water, grow, wilt, harvest |
| `game/src/orders.js` | The 12 named delivery jobs |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/render.js` | Garden, beds, crops, watering can, particles |
| `game/src/hud.js` | Calendar, order board, inventory, shop, reports |
| `game/src/audio.js` | WebAudio synth sound effects (no audio files) |
| `game/src/shots.js` | Deterministic staged scenes for screenshots |
| `game/src/main.js` | State, frame loop, day cycle, self-test |
| `main.ts` | Hand-in program (copies game + screenshots, writes dossier) |
| `serve.ts` | Local static server for play-testing |

License: MIT. All art, names and sounds are original.
