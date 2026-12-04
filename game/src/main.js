// Emberlight Cartographer — boot and main loop. Fixed 60 Hz simulation steps, the
// canvas scaled to the window, keyboard + mouse play. In screenshot mode
// (?shot=cover|scan|map|land) the world is staged once by shots.js and a single
// frozen frame is drawn, so the same URL always gives the same picture.

import { createWorld, reset, step, doScan, doDock, buyUpgrade, warpTo, STEP,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_MAP, SCREEN_OVER, EVENT_OVER, system } from './world.js';
import { MAP_POINTS, SYSTEMS } from './data.js';
import { createInput, attachInput, wasPressed, wasClicked } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 20261204;

const world = createWorld(seed);
// The best score survives between visits in this browser (same key pattern as the
// kit starter). A missing or blocked store just means the best resets per visit.
try {
  const saved = window.localStorage.getItem('emberlight.best');
  if (saved !== null && Number.isFinite(Number(saved))) world.best = Number(saved);
} catch (err) {
  // Storage is a nicety, never a requirement.
}
const input = createInput();
attachInput(input, canvas);
const ui = { upgrades: false, help: false, paused: false, mouse: input.mouse };
let t = 0;
let lastStatus = '';

/** Screen (1280x720) point -> world point, using the same camera clamp as the renderer. */
function screenToWorld(mx, my) {
  const camX = Math.max(640, Math.min(2400 - 640, world.camera.x));
  const camY = Math.max(360, Math.min(1600 - 360, world.camera.y));
  return { x: mx - 640 + camX, y: my - 360 + camY };
}

function announce() {
  if (!statusEl) return;
  const text = `Score ${world.score}. Fuel ${Math.round(world.ship.fuel)} percent. ` +
    `Hull ${Math.round(world.ship.hull)}. Relics ${world.relics} of 12. ` +
    `Bodies charted ${world.bodiesCharted} of 18. ${world.message}`;
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function handleActions() {
  // Title screen: Enter or click launches.
  if (world.screen === SCREEN_TITLE) {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Space') || wasClicked(input)) {
      unlockAudio();
      reset(world);
      sfx.warp();
    }
    return;
  }
  // Game over: R flies again.
  if (world.screen === SCREEN_OVER) {
    if (wasPressed(input, 'KeyR') || wasClicked(input)) {
      unlockAudio();
      reset(world);
    }
    return;
  }
  // Help overlay.
  if (wasPressed(input, 'KeyH')) ui.help = !ui.help;
  if (ui.help) {
    if (wasPressed(input, 'Escape')) ui.help = false;
    return;
  }
  // Star map.
  if (wasPressed(input, 'KeyM') || wasPressed(input, 'Escape')) {
    if (world.screen === SCREEN_MAP) {
      world.screen = SCREEN_PLAY;
    } else if (world.screen === SCREEN_PLAY && !ui.upgrades) {
      world.screen = SCREEN_MAP;
    } else if (ui.upgrades) {
      ui.upgrades = false;
    }
  }
  if (world.screen === SCREEN_MAP) {
    if (wasClicked(input)) {
      const m = input.mouse;
      for (let i = 0; i < MAP_POINTS.length; i += 1) {
        if (Math.hypot(m.x - MAP_POINTS[i].x, m.y - MAP_POINTS[i].y) < 36) {
          unlockAudio();
          if (warpTo(world, i)) sfx.warp();
          break;
        }
      }
    }
    return;
  }
  // Pause: P freezes the simulation (the light, the hazards, everything) until P again.
  if (wasPressed(input, 'KeyP')) {
    ui.paused = !ui.paused;
    world.message = ui.paused ? 'Paused — press P to keep flying.' : 'Flying again.';
    world.messageTimer = 2;
  }
  if (ui.paused) return;
  // Upgrade workshop.
  if (wasPressed(input, 'KeyU')) ui.upgrades = !ui.upgrades;
  if (ui.upgrades) {
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) {
      if (wasPressed(input, 'Digit' + key)) {
        const before = world.credits;
        const msg = buyUpgrade(world, key);
        if (msg) {
          if (world.credits < before) sfx.buy();
          else sfx.denied();
        }
      }
    }
    if (wasPressed(input, 'Escape')) ui.upgrades = false;
    return;
  }
  // In-flight actions.
  if (wasPressed(input, 'Space')) {
    unlockAudio();
    const before = world.score;
    const scanned = doScan(world);
    if (scanned) sfx.scan();
    if (world.score > before) sfx.chart();
  }
  if (wasPressed(input, 'KeyE')) {
    unlockAudio();
    const beforeCharted = world.bodiesCharted;
    const beforeRelics = world.relics;
    if (doDock(world)) {
      sfx.dock();
      if (world.relics > beforeRelics) sfx.relic();
      else if (world.bodiesCharted > beforeCharted) sfx.chart();
    } else {
      sfx.denied();
    }
  }
  if (wasPressed(input, 'KeyR')) {
    unlockAudio();
    reset(world);
  }
  if (wasPressed(input, 'KeyX')) {
    const m = toggleMute();
    world.message = m ? 'Sound muted (X to unmute).' : 'Sound on.';
    world.messageTimer = 2;
  }
  // Click in space sets a nav course; the ship steers there itself.
  if (wasClicked(input)) {
    unlockAudio();
    const p = screenToWorld(input.mouse.x, input.mouse.y);
    world.navTarget = p;
  }
}

let acc = 0;
let last = 0;
let overSoundPlayed = false;

function frame(now) {
  requestAnimationFrame(frame);
  if (last === 0) last = now;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  t += dt;
  handleActions();
  const hullBefore = world.ship.hull;
  const screenBefore = world.screen;
  if (world.screen === SCREEN_PLAY && !ui.upgrades && !ui.help && !ui.paused) {
    acc += dt;
    while (acc >= STEP) {
      const ev = step(world, input.held, STEP);
      acc -= STEP;
      if (ev === EVENT_OVER) break;
    }
  }
  if (world.ship.hull < hullBefore) sfx.hit();
  if (world.screen === SCREEN_OVER && screenBefore !== SCREEN_OVER && !overSoundPlayed) {
    overSoundPlayed = true;
    sfx.over();
    try {
      window.localStorage.setItem('emberlight.best', String(world.best));
    } catch (err) {
      // Storage is a nicety, never a requirement.
    }
  }
  if (world.screen === SCREEN_PLAY) overSoundPlayed = false;
  draw(ctx, world, ui, t);
  announce();
}

// Screenshot mode: stage the scene once and draw one frozen frame.
if (shotName) {
  stageShot(shotName, world);
  draw(ctx, world, ui, 8.0);
  announce();
  window.__emberlight = { world, ui, shot: shotName };
} else {
  window.__emberlight = { world, ui, shot: null };
  requestAnimationFrame(frame);
}
