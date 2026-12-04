# Emberlight Cartographer

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/itzalisha99/best-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/itzalisha99/best-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**The Veyl Nebula is dying. One ship, one light, seven star systems left to chart before the dark takes them.**

Emberlight Cartographer is a complete 2D space-exploration game. You fly the lone cartographer-ship *Emberlight* through a dying nebula, scanning planets, docking to chart them, and hunting the 12 relics the first cartographers left behind — all before the nebula's light goes out. Charting a body kindles the light back, so every route is a decision: push deeper into the dark, or turn back toward a star to recharge your sails.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts, so plan your burns)
- **Click in space** — set a course; the ship steers there itself
- **SPACE** — scan the nearest body and learn what it is
- **E** — dock / land and chart a body (stations refuel you for free)
- **M** — star map; click a system to warp there (10 fuel)
- **U** — ship upgrades; press a number key to buy
- **H** — help · **X** — mute · **R** — restart

**Fuel is light.** Thrust burns fuel. Near a star your solar sails recharge fast; in the dark they only trickle. Run dry far from a star and you drift.

**The light is the clock.** The nebula light drains the whole run. Charting a body feeds it +30 seconds, a relic +20. When it hits zero, the run ends.

## Countable depth

- **7 star systems** on a warp map, each with its own star, blurb and hazards
- **18 chartable bodies** — rocky, gas, ice, lava and ocean worlds, moons, stations and anomalies
- **12 relics** hidden across the bodies, each with its own name and story
- **10 ship upgrades** — engines, scanners, fuel scoop, shields, hull, cargo, ion dampener, relic magnet
- **5 hazard types** — asteroid fields, solar flares, gravity wells, ion storms, drifting mines
- **Score that grows with real play** — scans, charts, relics, fully-charted system bonuses, upgrade bonuses
- **A discovery log** that numbers every find, and a best score that survives between runs

## Play it

Open `game/index.html` in a desktop browser, or serve it locally:

```
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no libraries — plain HTML, CSS and JavaScript, all art drawn in code and all sounds synthesized live. Every run is deterministic: all randomness comes from a fixed seed, so the same inputs always give the same game.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game itself, taken at 1280×720 in headless Chromium from the deterministic `?shot=` scenes in `game/src/shots.js`:

1. `1-cover.jpg` — peak gameplay: the Emberlight mid-burn near the gas giant Tormund, HUD and discovery log live
2. `2-scan.jpg` — scanning the Hollow anomaly in the Veil, scan result on screen
3. `3-map.jpg` — the star map with systems charted
4. `4-land.jpg` — docked at Kestrel Station, log full of finds

## Files

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the page
- `game/src/main.js` — boot and main loop
- `game/src/world.js` — simulation: physics, fuel, scanning, docking, hazards, upgrades, log, score
- `game/src/data.js` — the nebula: 7 systems, 18 bodies, 12 relics, 10 upgrades, 5 hazards
- `game/src/render.js` — all drawing: nebula, planets, ship, HUD, log, star map, panels
- `game/src/prng.js` — seeded randomness (deterministic runs)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/shots.js` — deterministic screenshot scenes
- `vendor/makefun-game.ts` — the make.fun dossier library, copied unchanged from the kit
- `serve.ts` — a tiny static server for local play

## License

MIT — see [LICENSE](LICENSE).
