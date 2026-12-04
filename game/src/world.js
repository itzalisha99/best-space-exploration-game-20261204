// The simulation: ship physics, fuel-as-light, scanning, docking, hazards, upgrades,
// the discovery log and the score. Pure logic — no drawing here. Every step is fixed
// (dt = 1/60) and every random value comes from the seeded RNG, so replaying the same
// inputs always gives the same game.

import { makeRng, range, int } from './prng.js';
import {
  SEED, WORLD, SYSTEMS, UPGRADES, LIGHT_START, LIGHT_MAX, LIGHT_PER_CHART,
  LIGHT_PER_RELIC, SCORE_SCAN, SCORE_CHART, SCORE_RELIC, SCORE_SYSTEM_BONUS,
  CREDITS_SCAN, CREDITS_CHART, CREDITS_RELIC, WARP_FUEL, KIND_BLURBS,
} from './data.js';

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_MAP = 'map';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;

const SHIP_R = 14;
const THRUST = 340;
const DRAG = 0.55;
const MAX_SPEED = 430;
const FUEL_THRUST_DRAIN = 7; // per second of thrust
const FUEL_TRICKLE = 0.6; // solar sail trickle anywhere
const FUEL_STAR_RATE = 9; // charging near a star
const SCAN_RANGE_BASE = 260;
const DOCK_RANGE = 78;

/** Build a fresh world. `seed` defaults to the game's fixed seed. */
export function createWorld(seed = SEED) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28), bright: range(rng, 0.35, 1),
    });
  }
  const systems = SYSTEMS.map((sys) => ({
    ...sys,
    bodies: sys.bodies.map((b) => ({ ...b, scanned: false, charted: false, relicTaken: false })),
    asteroids: [],
    mines: [],
  }));
  // Asteroid fields: drifting rocks in the systems that have them.
  for (const sys of systems) {
    if (sys.hazards.includes('asteroids')) {
      for (let i = 0; i < 14; i += 1) {
        sys.asteroids.push({
          x: range(rng, 300, WORLD.width - 300), y: range(rng, 250, WORLD.height - 250),
          r: range(rng, 10, 26), vx: range(rng, -14, 14), vy: range(rng, -10, 10),
          rot: range(rng, 0, 6.28), spin: range(rng, -0.4, 0.4),
        });
      }
    }
    if (sys.hazards.includes('mines')) {
      for (let i = 0; i < 7; i += 1) {
        sys.mines.push({
          x: range(rng, 350, WORLD.width - 350), y: range(rng, 300, WORLD.height - 300),
          r: 12, vx: range(rng, -8, 8), vy: range(rng, -8, 8), armed: true, blink: range(rng, 0, 6.28),
        });
      }
    }
  }
  return {
    rng,
    stars,
    systems,
    systemIndex: 0,
    screen: SCREEN_TITLE,
    ship: {
      x: 1200, y: 1150, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: 100, hull: 100, maxHull: 100, thrusting: false, invuln: 0,
    },
    navTarget: null, // {x, y} clicked point the ship steers toward
    camera: { x: 1200, y: 1150 },
    score: 0,
    credits: 0,
    light: LIGHT_START,
    elapsed: 0,
    relics: 0,
    bodiesCharted: 0,
    systemsCharted: 0,
    scanRange: SCAN_RANGE_BASE,
    thrustMul: 1,
    scoopMul: 1,
    shield: false,
    ionDamp: false,
    magnet: false,
    cargoBonus: 0,
    owned: new Set(),
    log: [],
    logCount: 0,
    scanAnim: 0, // seconds left on the scan ring animation
    scanResult: null, // last scan text shown in the panel
    flare: { active: false, warn: false, timer: 9, phase: 0 },
    message: 'Chart the nebula before its light goes out.',
    messageTimer: 6,
    lastHullLog: -99, // hull hits are logged at most once every 5 s, so the log stays readable
    warpAnim: 0,
    shake: 0,
    best: 0,
  };
}

export function system(world) {
  return world.systems[world.systemIndex];
}

export function bodiesChartedIn(world, sys) {
  return sys.bodies.filter((b) => b.charted).length;
}

function log(world, text) {
  world.logCount += 1;
  world.log.unshift({ n: world.logCount, text });
  if (world.log.length > 9) world.log.length = 9;
}

function say(world, text, seconds = 4) {
  world.message = text;
  world.messageTimer = seconds;
}

function addScore(world, n) {
  world.score += n;
  if (world.score > world.best) world.best = world.score;
}

function addCredits(world, n) {
  world.credits += n + world.cargoBonus;
}

/** Distance from the ship to the system's star. */
export function starDist(world) {
  const sys = system(world);
  const dx = world.ship.x - sys.starX;
  const dy = world.ship.y - sys.starY;
  return Math.sqrt(dx * dx + dy * dy);
}

function nearestBody(world) {
  const sys = system(world);
  let bestBody = null;
  let bestD = Infinity;
  for (const b of sys.bodies) {
    const dx = b.x - world.ship.x;
    const dy = b.y - world.ship.y;
    const d = Math.sqrt(dx * dx + dy * dy) - b.r;
    if (d < bestD) { bestD = d; bestBody = b; }
  }
  return { body: bestBody, dist: bestD };
}

function inIonStorm(world) {
  const sys = system(world);
  if (!sys.hazards.includes('ion')) return false;
  // The storm hangs in the system's north-west quadrant.
  const dx = world.ship.x - 800;
  const dy = world.ship.y - 500;
  return dx * dx + dy * dy < 340 * 340;
}

function damage(world, amount, cause) {
  const ship = world.ship;
  if (ship.invuln > 0) return;
  const real = world.shield ? Math.ceil(amount / 2) : amount;
  ship.hull -= real;
  ship.invuln = 1.2;
  world.shake = 0.5;
  if (world.elapsed - world.lastHullLog > 5) {
    world.lastHullLog = world.elapsed;
    log(world, `Hull hit — ${cause} (−${real} hull)`);
  }
  say(world, `HULL HIT: ${cause}!`, 3);
  if (ship.hull <= 0) {
    ship.hull = 0;
    world.screen = SCREEN_OVER;
    log(world, 'The Emberlight went dark.');
  }
}

/** Scan the nearest body inside scanner range. Returns true when a scan happened. */
export function doScan(world) {
  if (world.screen !== SCREEN_PLAY) return false;
  const { body, dist } = nearestBody(world);
  if (!body || dist > world.scanRange) {
    world.scanAnim = 0.6;
    world.scanResult = 'SCAN: nothing in range. Fly closer to a body.';
    say(world, 'Scan found nothing in range.', 2.5);
    return false;
  }
  world.scanAnim = 1.1;
  if (!body.scanned) {
    body.scanned = true;
    addScore(world, SCORE_SCAN);
    addCredits(world, CREDITS_SCAN);
    const relicHint = body.relic && !body.relicTaken
      ? ` A relic sleeps here — dock to take it.`
      : '';
    world.scanResult = `SCAN · ${body.name.toUpperCase()} — ${KIND_BLURBS[body.kind]}${relicHint}`;
    log(world, `Scanned ${body.name} (+${SCORE_SCAN} pts)`);
    if (world.magnet && body.relic && !body.relicTaken) {
      log(world, `Relic Magnet: ${body.relic} is on ${body.name}`);
    }
  } else if (body.charted) {
    world.scanResult = `SCAN · ${body.name.toUpperCase()} — already charted. ${KIND_BLURBS[body.kind]}`;
  } else {
    world.scanResult = `SCAN · ${body.name.toUpperCase()} — scanned. Dock (E) to chart it. ${KIND_BLURBS[body.kind]}`;
  }
  return true;
}

/** Dock / land at the nearest body inside dock range. Returns true when docked. */
export function doDock(world) {
  if (world.screen !== SCREEN_PLAY) return false;
  const { body, dist } = nearestBody(world);
  if (!body || dist > DOCK_RANGE) {
    say(world, 'No body close enough to dock. Fly nearer.', 2.5);
    return false;
  }
  const ship = world.ship;
  ship.vx = 0;
  ship.vy = 0;
  ship.x = body.x + (body.r + 46) * Math.cos(-0.6);
  ship.y = body.y + (body.r + 46) * Math.sin(-0.6);
  if (body.kind === 'station') {
    ship.fuel = 100;
    if (world.owned.has('hull')) ship.hull = Math.min(ship.maxHull, ship.hull + 10);
    log(world, `Docked at ${body.name} — fuel full${world.owned.has('hull') ? ', hull patched' : ''}`);
    say(world, `Docked at ${body.name}. Fuel refilled.`, 3);
  }
  if (!body.charted) {
    body.charted = true;
    body.scanned = true;
    world.bodiesCharted += 1;
    addScore(world, SCORE_CHART);
    addCredits(world, CREDITS_CHART);
    world.light = Math.min(LIGHT_MAX, world.light + LIGHT_PER_CHART);
    log(world, `Charted ${body.name} (+${SCORE_CHART} pts, +${LIGHT_PER_CHART}s light)`);
    say(world, `${body.name} charted! The nebula burns a little brighter.`, 3.5);
    const sys = system(world);
    if (bodiesChartedIn(world, sys) === sys.bodies.length) {
      world.systemsCharted += 1;
      addScore(world, SCORE_SYSTEM_BONUS);
      log(world, `${sys.name} fully charted! (+${SCORE_SYSTEM_BONUS} pts)`);
    }
  }
  if (body.relic && !body.relicTaken) {
    body.relicTaken = true;
    world.relics += 1;
    addScore(world, SCORE_RELIC);
    addCredits(world, CREDITS_RELIC);
    world.light = Math.min(LIGHT_MAX, world.light + LIGHT_PER_RELIC);
    log(world, `RELIC FOUND — ${body.relic} (+${SCORE_RELIC} pts)`);
    say(world, `RELIC: ${body.relic}!`, 4);
  }
  return true;
}

/** Buy an upgrade by its key ('1'..'0'). Returns a message for the player. */
export function buyUpgrade(world, key) {
  const up = UPGRADES.find((u) => u.key === key);
  if (!up) return null;
  if (world.owned.has(up.apply)) return `${up.name} already installed.`;
  if (up.apply === 'engine3' && !world.owned.has('engine2')) return 'Install Engine Mk II first.';
  if (up.apply === 'scan3' && !world.owned.has('scan2')) return 'Install Scanner Mk II first.';
  if (world.credits < up.cost) return `Need ${up.cost} credits for ${up.name} (have ${world.credits}).`;
  world.credits -= up.cost;
  world.owned.add(up.apply);
  if (up.apply === 'engine2') world.thrustMul = 1.35;
  if (up.apply === 'engine3') world.thrustMul = 1.8;
  if (up.apply === 'scan2') world.scanRange = 420;
  if (up.apply === 'scan3') world.scanRange = 620;
  if (up.apply === 'scoop') world.scoopMul = 2;
  if (up.apply === 'shield') world.shield = true;
  if (up.apply === 'hull') { world.ship.maxHull = 140; world.ship.hull = Math.min(140, world.ship.hull + 40); }
  if (up.apply === 'cargo') world.cargoBonus = 25;
  if (up.apply === 'ion') world.ionDamp = true;
  if (up.apply === 'magnet') world.magnet = true;
  addScore(world, 50);
  log(world, `Installed ${up.name} (+50 pts)`);
  say(world, `${up.name} installed.`, 3);
  return `${up.name} installed.`;
}

/** Jump to another system from the star map. */
export function warpTo(world, index) {
  if (index === world.systemIndex || index < 0 || index >= world.systems.length) return false;
  if (world.ship.fuel < WARP_FUEL) {
    say(world, `Warp needs ${WARP_FUEL} fuel. Charge near a star first.`, 3);
    return false;
  }
  world.ship.fuel -= WARP_FUEL;
  world.systemIndex = index;
  const sys = system(world);
  world.ship.x = sys.starX;
  world.ship.y = sys.starY + 380;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.navTarget = null;
  world.warpAnim = 1.2;
  world.flare.timer = 9;
  world.flare.active = false;
  world.flare.warn = false;
  world.screen = SCREEN_PLAY;
  log(world, `Warped to ${sys.name}`);
  say(world, `Arrived: ${sys.name}. ${sys.blurb}`, 4);
  return true;
}

/** Reset the world to a fresh run (keeps the best score). */
export function reset(world) {
  const best = world.best;
  const fresh = createWorld(SEED);
  fresh.best = best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = SCREEN_PLAY;
  log(world, 'The Emberlight launches. Chart the nebula before its light goes out.');
}

/**
 * One fixed step of the game. `input` is { up, down, left, right } booleans plus an
 * optional navTarget the ship steers toward. Returns EVENT_OVER when the run ended.
 */
export function step(world, input, dt) {
  if (world.screen !== SCREEN_PLAY) return EVENT_NONE;
  const ship = world.ship;
  world.elapsed += dt;
  world.light -= dt;
  if (world.light <= 0) {
    world.light = 0;
    world.screen = SCREEN_OVER;
    log(world, 'The nebula light went out.');
    return EVENT_OVER;
  }
  if (ship.invuln > 0) ship.invuln -= dt;
  if (world.scanAnim > 0) world.scanAnim -= dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.warpAnim > 0) world.warpAnim -= dt;
  if (world.shake > 0) world.shake -= dt;

  // --- thrust: keyboard, or autopilot toward the clicked nav target ---
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (world.navTarget && ax === 0 && ay === 0) {
    const dx = world.navTarget.x - ship.x;
    const dy = world.navTarget.y - ship.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 26) {
      world.navTarget = null;
    } else {
      ax = dx / d;
      ay = dy / d;
    }
  }
  const mag = Math.sqrt(ax * ax + ay * ay);
  const ion = inIonStorm(world) && !world.ionDamp;
  ship.thrusting = false;
  if (mag > 0 && ship.fuel > 0) {
    const power = THRUST * world.thrustMul * (ion ? 0.5 : 1);
    ship.vx += (ax / mag) * power * dt;
    ship.vy += (ay / mag) * power * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - FUEL_THRUST_DRAIN * dt * (ion ? 1.6 : 1));
  }
  // drag + speed cap
  ship.vx *= (1 - DRAG * dt);
  ship.vy *= (1 - DRAG * dt);
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  const maxSpeed = MAX_SPEED * world.thrustMul;
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // world bounds: the nebula edge pushes back
  if (ship.x < 60) { ship.x = 60; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 60) { ship.x = WORLD.width - 60; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 60) { ship.y = 60; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 60) { ship.y = WORLD.height - 60; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // --- fuel: solar sail charges near the star, trickles anywhere ---
  const sd = starDist(world);
  if (sd < 520) {
    ship.fuel = Math.min(100, ship.fuel + FUEL_STAR_RATE * world.scoopMul * dt);
  } else {
    ship.fuel = Math.min(100, ship.fuel + FUEL_TRICKLE * dt);
  }
  if (ion) {
    ship.fuel = Math.max(0, ship.fuel - 3 * dt);
    if (world.rng() < dt * 0.5) say(world, 'ION STORM — thrust halved, fuel draining!', 1.5);
  }

  // --- hazards ---
  const sys = system(world);
  if (sys.hazards.includes('gravity')) {
    const anom = sys.bodies.find((b) => b.kind === 'anomaly');
    if (anom) {
      const dx = anom.x - ship.x;
      const dy = anom.y - ship.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 460 && d > 10) {
        const pull = 260 * (1 - d / 460);
        ship.vx += (dx / d) * pull * dt;
        ship.vy += (dy / d) * pull * dt;
      }
    }
  }
  for (const rock of sys.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 80) rock.vx = Math.abs(rock.vx);
    if (rock.x > WORLD.width - 80) rock.vx = -Math.abs(rock.vx);
    if (rock.y < 80) rock.vy = Math.abs(rock.vy);
    if (rock.y > WORLD.height - 80) rock.vy = -Math.abs(rock.vy);
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < rock.r + SHIP_R) {
      damage(world, 8, 'Asteroid impact');
      ship.vx = (dx / (d || 1)) * 220;
      ship.vy = (dy / (d || 1)) * 220;
    }
  }
  for (const mine of sys.mines) {
    if (!mine.armed) continue;
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.blink += dt * 4;
    if (mine.x < 80) mine.vx = Math.abs(mine.vx);
    if (mine.x > WORLD.width - 80) mine.vx = -Math.abs(mine.vx);
    if (mine.y < 80) mine.vy = Math.abs(mine.vy);
    if (mine.y > WORLD.height - 80) mine.vy = -Math.abs(mine.vy);
    const dx = ship.x - mine.x;
    const dy = ship.y - mine.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 42) {
      mine.armed = false;
      damage(world, 15, 'Mine detonation');
      ship.vx = (dx / (d || 1)) * 320;
      ship.vy = (dy / (d || 1)) * 320;
    }
  }
  // solar flares: warning, then a burst near the star
  if (sys.hazards.includes('flare')) {
    const fl = world.flare;
    fl.timer -= dt;
    if (!fl.active && !fl.warn && fl.timer <= 3) fl.warn = true;
    if (!fl.active && fl.timer <= 0) {
      fl.active = true;
      fl.phase = 2.2;
      fl.warn = false;
    }
    if (fl.active) {
      fl.phase -= dt;
      if (sd < 560 && ship.invuln <= 0) damage(world, 12, 'Solar flare');
      if (fl.phase <= 0) {
        fl.active = false;
        fl.timer = 14 + world.rng() * 8;
      }
    }
  }

  // camera follows the ship
  world.camera.x += (ship.x - world.camera.x) * Math.min(1, dt * 5);
  world.camera.y += (ship.y - world.camera.y) * Math.min(1, dt * 5);
  if (world.screen === SCREEN_OVER) return EVENT_OVER;
  return EVENT_NONE;
}
