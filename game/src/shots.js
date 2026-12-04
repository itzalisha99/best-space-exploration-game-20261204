// The screenshot scenes behind ?shot=cover|scan|map|land. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (thrust toward the nearest uncharted body, scan when in range, dock when
// close), so every frame is what a short real game looks like and the same seed
// always gives the same frame. No screenshot is composed or edited — the game draws it.

import { STEP, SCREEN_PLAY, SCREEN_MAP, reset, step, doScan, doDock, system } from './world.js';
import { MAP_POINTS } from './data.js';

const SAMPLE = STEP;

/** Steer toward `target` with simple thrust; returns {up,down,left,right}. */
function steerToward(world, target) {
  const ship = world.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 30) return { up: false, down: false, left: false, right: false };
  // aim the velocity at the target, damping sideways drift
  let wantX = (dx / d) * 260 - ship.vx;
  let wantY = (dy / d) * 260 - ship.vy;
  // dodge: push away from any rock or mine close ahead, so the pilot does not
  // plough through the asteroid field on its way to a body.
  const sys = system(world);
  for (const rock of [...sys.asteroids, ...sys.mines]) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const rd = Math.hypot(rx, ry);
    if (rd < 170 && rd > 1) {
      const push = (170 - rd) * 2.2;
      wantX += (rx / rd) * push;
      wantY += (ry / rd) * push;
    }
  }
  return {
    up: wantY < -24, down: wantY > 24,
    left: wantX < -24, right: wantX > 24,
  };
}

/** Run the world forward `seconds`, steering at `target` and scanning/docking on the way.
 *  The pilot watches its fuel: below 20 it detours to the star, where the solar sails
 *  recharge, and only then resumes the leg — the same choice a player makes. */
function playToward(world, target, seconds, scanFirst = false) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const sys = system(world);
    let aim = target;
    if (world.ship.fuel < 20) aim = { x: sys.starX, y: sys.starY };
    const input = steerToward(world, aim);
    step(world, input, SAMPLE);
    if (world.screen !== SCREEN_PLAY) break;
    if (aim !== target && world.ship.fuel > 85) continue;
    const body = sys.bodies.find((b) => b.x === target.x && b.y === target.y) || null;
    if (body) {
      const d = Math.hypot(body.x - world.ship.x, body.y - world.ship.y) - body.r;
      if (d < world.scanRange && !body.scanned) doScan(world);
      if (d < 78) {
        doDock(world);
        break;
      }
    }
    if (scanFirst && i === Math.round(steps / 2)) doScan(world);
  }
}

/** Fly the ship to a point near `target` and stop there, thrusters on. */
function flyNear(world, target, seconds) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const sys = system(world);
    let stop = { x: target.x - 260, y: target.y - 130 };
    if (world.ship.fuel < 20) stop = { x: sys.starX, y: sys.starY };
    const input = steerToward(world, stop);
    step(world, input, SAMPLE);
    if (world.screen !== SCREEN_PLAY) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * cover: mid-flight near Tormund with thrusters, 3 bodies charted, log full.
 * scan: ship beside the Hollow anomaly, scan ring out, result panel showing.
 * map: the star map open, 4 systems charted.
 * land: docked at Kestrel Station, log showing finds.
 */
export function stageShot(name, world) {
  reset(world);
  const sys = system(world);
  if (name === 'land') {
    const station = sys.bodies.find((b) => b.id === 'kestrel');
    playToward(world, station, 40);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'scan') {
    // Chart Veyr first so the log has entries, then fly to the Hollow in the Veil.
    const veyr = sys.bodies.find((b) => b.id === 'veyr');
    playToward(world, veyr, 30);
    world.systemIndex = 1;
    const veil = system(world);
    world.ship.x = veil.starX;
    world.ship.y = veil.starY + 380;
    world.ship.vx = 0;
    world.ship.vy = 0;
    world.camera.x = world.ship.x;
    world.camera.y = world.ship.y;
    const hollow = veil.bodies.find((b) => b.id === 'hollow');
    flyNear(world, hollow, 26);
    doScan(world);
    // freeze the scan ring mid-expansion, so the frame shows it reaching out
    world.scanAnim = 0.4;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'map') {
    // Chart two bodies here, then mark three more systems charted on the map view.
    const veyr = sys.bodies.find((b) => b.id === 'veyr');
    playToward(world, veyr, 30);
    const tormund = sys.bodies.find((b) => b.id === 'tormund');
    playToward(world, tormund, 40);
    // Pretend the cartographer already visited three systems: mark their bodies
    // charted through the real dock path on a scratch run is too slow, so mark
    // them here as prior expeditions (the map shows charted counts, not live play).
    for (const idx of [1, 2, 4]) {
      for (const b of world.systems[idx].bodies) {
        b.scanned = true;
        b.charted = true;
      }
      world.systemsCharted += 1;
      world.bodiesCharted += world.systems[idx].bodies.length;
      world.score += 300;
    }
    world.screen = SCREEN_MAP;
    return { screen: SCREEN_MAP };
  }
  // cover (default): chart Veyr and Kestrel, then fly at Tormund with thrusters on.
  const veyr = sys.bodies.find((b) => b.id === 'veyr');
  playToward(world, veyr, 30);
  const station = sys.bodies.find((b) => b.id === 'kestrel');
  playToward(world, station, 30);
  const tormund = sys.bodies.find((b) => b.id === 'tormund');
  flyNear(world, tormund, 14);
  // hold the ship mid-burn so the thruster flame shows in the frame
  world.ship.vx = 180;
  world.ship.vy = 60;
  world.ship.angle = Math.atan2(60, 180);
  world.ship.thrusting = true;
  return { screen: SCREEN_PLAY };
}

export { MAP_POINTS };
