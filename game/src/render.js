// Drawing for Emberlight Cartographer: a 1280x720 canvas, one clear look — a dark
// nebula, glowing stars, banded planets, and a gold-trimmed dart of a ship. Every
// frame is drawn from the world state, so the screenshots are the game itself.
// No images, no fonts from the network: canvas shapes and system fonts only.

import { makeRng, range } from './prng.js';
import { SYSTEMS, MAP_POINTS, UPGRADES, HAZARD_NAMES } from './data.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_MAP, SCREEN_OVER, system, bodiesChartedIn, starDist } from './world.js';

const W = 1280;
const H = 720;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Nebula clouds: fixed positions from their own seed, so the backdrop never changes.
const nebRng = makeRng(777001);
const CLOUDS = [];
for (let i = 0; i < 26; i += 1) {
  CLOUDS.push({
    x: nebRng() * 2400, y: nebRng() * 1600, r: range(nebRng, 180, 420),
    color: ['#3a2a6e', '#1e3a5f', '#5f2a4a', '#2a4a3a'][Math.floor(nebRng() * 4)],
    a: range(nebRng, 0.10, 0.22),
  });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) {
    rr(ctx, x + 2, y + 2, fw, h - 4, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function drawBody(ctx, body, t) {
  const { x, y, r } = body;
  ctx.save();
  ctx.translate(x, y);
  // halo for charted bodies, pulsing ring for uncharted relic bodies with the magnet
  if (body.charted) {
    ctx.strokeStyle = 'rgba(255,210,122,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (body.kind === 'gas') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    g.addColorStop(0, body.color);
    g.addColorStop(1, '#2a1a08');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(-r, i * r * 0.42, r * 2, r * 0.16);
    ctx.fillStyle = 'rgba(120,40,20,0.5)';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, r * 0.3, r * 0.34, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // ring
    ctx.strokeStyle = 'rgba(230,200,140,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.34, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (body.kind === 'anomaly') {
    const pulse = 1 + 0.08 * Math.sin(t * 2.4);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * pulse);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, body.color);
    g.addColorStop(1, 'rgba(20,8,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.45 + i * 0.28), t * (0.6 + i * 0.2), t * (0.6 + i * 0.2) + Math.PI * 1.3);
      ctx.stroke();
    }
  } else if (body.kind === 'station') {
    ctx.fillStyle = '#20283a';
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.rotate(t * 0.4);
    ctx.strokeStyle = 'rgba(127,212,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#eef1f5';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.15, 0, 0, r);
    g.addColorStop(0, body.color);
    g.addColorStop(1, '#101018');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if (body.kind === 'lava') {
      ctx.strokeStyle = 'rgba(255,220,90,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.3);
      ctx.bezierCurveTo(-r * 0.3, -r * 0.6, r * 0.2, r * 0.1, r, -r * 0.2);
      ctx.moveTo(-r, r * 0.45);
      ctx.bezierCurveTo(-r * 0.2, r * 0.2, r * 0.3, r * 0.7, r, r * 0.35);
      ctx.stroke();
    } else if (body.kind === 'ice' || body.kind === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.5, r * 0.5, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.35, r * 0.4, r * 0.45, r * 0.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // craters for rocky / moon
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      const craters = body.kind === 'moon'
        ? [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.18], [0.1, -0.5, 0.14]]
        : [[-0.35, 0.1, 0.2], [0.3, -0.3, 0.16], [0.05, 0.45, 0.13]];
      for (const [cx, cy, cr] of craters) {
        ctx.beginPath();
        ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // name label
  ctx.fillStyle = body.charted ? '#ffd27a' : '#dfe6f2';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(body.name.toUpperCase(), 0, r + 10);
  if (body.charted) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText('✓ CHARTED', 0, r + 27);
  } else if (body.scanned) {
    ctx.fillStyle = '#8b93a3';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText('SCANNED — DOCK TO CHART', 0, r + 27);
  }
  ctx.restore();
}

function drawShip(ctx, world, t) {
  const ship = world.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 26 + 8 * Math.sin(t * 42);
    const g = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(0.5, 'rgba(255,140,60,0.8)');
    g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  if (ship.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // the Emberlight: a gold-trimmed dart
  ctx.fillStyle = '#e8ecf4';
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, -4);
  ctx.lineTo(-7, 4);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b2a4a';
  ctx.beginPath();
  ctx.arc(7, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(7, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const ship = world.ship;
  const sys = system(world);
  ctx.fillStyle = 'rgba(6,10,20,0.82)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = 'rgba(255,210,122,0.35)';
  ctx.fillRect(0, 64, W, 1);
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERLIGHT CARTOGRAPHER', 16, 20);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}`, 16, 46);
  ctx.fillStyle = '#8fd4ff';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`◈ ${world.credits} credits`, 190, 46);
  // centre bars
  bar(ctx, 330, 10, 220, 18, ship.fuel / 100, '#ffb347', 'FUEL', `${Math.round(ship.fuel)}%`);
  bar(ctx, 330, 34, 220, 18, ship.hull / ship.maxHull, ship.hull > 35 ? '#5ad18a' : '#e5534b', 'HULL', `${Math.round(ship.hull)}/${ship.maxHull}`);
  const lightFrac = world.light / 900;
  bar(ctx, 570, 10, 250, 18, lightFrac, lightFrac > 0.25 ? '#ffe27a' : '#e5534b', 'NEBULA LIGHT', `${Math.floor(world.light / 60)}:${String(Math.floor(world.light % 60)).padStart(2, '0')}`);
  ctx.fillStyle = '#c9d2e0';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(`${sys.name} · ${sys.star}`, 570, 44);
  // right counts
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText(`RELICS ${world.relics}/12`, 1264, 20);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`SYSTEMS ${world.systemsCharted}/7   BODIES ${world.bodiesCharted}/18`, 1264, 44);
  ctx.textAlign = 'left';
}

function drawLog(ctx, world) {
  const x = 984;
  const y = 76;
  const w = 280;
  const h = 300;
  ctx.fillStyle = 'rgba(6,10,20,0.78)';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 18);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('every find, numbered', x + 12, y + 36);
  let ly = y + 62;
  ctx.font = `500 12.5px ${FONT}`;
  for (const entry of world.log) {
    const isRelic = entry.text.startsWith('RELIC');
    ctx.fillStyle = isRelic ? '#ffd27a' : '#dfe6f2';
    const num = `#${String(entry.n).padStart(3, '0')}  `;
    const maxChars = 34;
    const text = entry.text.length > maxChars ? entry.text.slice(0, maxChars - 1) + '…' : entry.text;
    ctx.fillText(num + text, x + 12, ly);
    ly += 22;
    if (ly > y + h - 14) break;
  }
  if (world.log.length === 0) {
    ctx.fillStyle = '#8b93a3';
    ctx.fillText('No finds yet — fly to a body', x + 12, ly);
    ctx.fillText('and press SPACE to scan it.', x + 12, ly + 22);
  }
}

function drawScanPanel(ctx, world) {
  if (!world.scanResult) return;
  const x = 16;
  const y = 588;
  const w = 640;
  // Wrap the scan text onto two lines so the relic hint is never cut off.
  const words = world.scanResult.split(' ');
  const lines = [''];
  for (const word of words) {
    const trial = lines[lines.length - 1] === '' ? word : lines[lines.length - 1] + ' ' + word;
    if (trial.length > 88 && lines[lines.length - 1] !== '') lines.push(word);
    else lines[lines.length - 1] = trial;
  }
  const shown = lines.slice(0, 2);
  const h = 28 + shown.length * 20;
  ctx.fillStyle = 'rgba(6,10,20,0.82)';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = world.scanAnim > 0 ? 'rgba(127,212,255,0.9)' : 'rgba(127,212,255,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = '#8fd4ff';
  ctx.font = `600 12.5px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  shown.forEach((line, i) => ctx.fillText(line, x + 12, y + 22 + i * 20));
}

function drawMessage(ctx, world) {
  if (world.messageTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.messageTimer);
  ctx.fillStyle = 'rgba(6,10,20,0.8)';
  const text = world.message;
  ctx.font = `600 14px ${FONT}`;
  const w = ctx.measureText(text).width + 28;
  rr(ctx, (W - w) / 2, 668, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#ffe27a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, 686);
  ctx.restore();
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(139,147,163,0.9)';
  ctx.font = `500 11.5px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows thrust · click to set a course · SPACE scan · E dock · M star map · U upgrades · R restart · H help', 16, 706);
}

function drawFlareWarning(ctx, world) {
  const fl = world.flare;
  if (!fl.warn && !fl.active) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (fl.active) {
    ctx.fillStyle = 'rgba(229,83,75,0.16)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff8a7a';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('☀ SOLAR FLARE — GET CLEAR OF THE STAR', W / 2, 100);
  } else {
    ctx.fillStyle = '#ffb347';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('⚠ SOLAR FLARE INCOMING — MOVE AWAY FROM THE STAR', W / 2, 100);
  }
  ctx.restore();
}

function drawMapBackdrop(ctx, world, t) {
  // The star map gets its own quiet backdrop — the live play view (HUD, log, scan
  // panel) would bleed through the overlay and clutter the map.
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  for (const c of CLOUDS) {
    const g = ctx.createRadialGradient((c.x / 2400) * W, (c.y / 1600) * H, 10, (c.x / 2400) * W, (c.y / 1600) * H, c.r * 0.55);
    g.addColorStop(0, c.color + Math.round(c.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc((c.x / 2400) * W, (c.y / 1600) * H, c.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stars) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.9 + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${(s.bright * tw).toFixed(3)})`;
    ctx.fillRect((s.x / 2400) * W, (s.y / 1600) * H, s.r * 1.6, s.r * 1.6);
  }
}

function drawMap(ctx, world, mouse, t) {
  ctx.fillStyle = 'rgba(4,7,14,0.97)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAR MAP — THE VEYL NEBULA', W / 2, 52);
  ctx.fillStyle = '#c9d2e0';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('Click a system to warp there (10 fuel). Gold = fully charted.', W / 2, 82);
  // route lines in visit order
  ctx.strokeStyle = 'rgba(127,212,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  MAP_POINTS.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  MAP_POINTS.forEach((p, i) => {
    const sys = SYSTEMS[i];
    const charted = bodiesChartedIn(world, world.systems[i]);
    const full = charted === sys.bodies.length;
    const current = i === world.systemIndex;
    const hover = mouse && Math.hypot(mouse.x - p.x, mouse.y - p.y) < 34;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (current) {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 34 + 3 * Math.sin(t * 2.2), 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, sys.starColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sys.starColor;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    if (hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = full ? '#ffd27a' : '#eef1f5';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(sys.name, 0, 46);
    ctx.fillStyle = '#8b93a3';
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(`${sys.star} · ${charted}/${sys.bodies.length} charted`, 0, 64);
    ctx.fillText(sys.hazards.map((h) => HAZARD_NAMES[h]).join(' · '), 0, 80);
    if (current) {
      ctx.fillStyle = '#ffd27a';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText('◈ YOU ARE HERE', 0, -38);
    }
    ctx.restore();
  });
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('M or ESC to close · warp costs 10 fuel · stations refuel you for free', W / 2, 668);
}

function drawUpgrades(ctx, world) {
  ctx.fillStyle = 'rgba(4,7,14,0.88)';
  ctx.fillRect(0, 0, W, H);
  const x = 340;
  const y = 90;
  const w = 600;
  const h = 540;
  ctx.fillStyle = 'rgba(10,16,30,0.97)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHIP UPGRADES', x + 24, y + 30);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(`Credits: ${world.credits}`, x + 24, y + 58);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 12px ${FONT}`;
  ctx.fillText('Press a number key to buy · U or ESC to close', x + 24, y + 80);
  let uy = y + 112;
  for (const up of UPGRADES) {
    const owned = world.owned.has(up.apply);
    const afford = world.credits >= up.cost;
    ctx.fillStyle = owned ? 'rgba(255,210,122,0.14)' : 'rgba(255,255,255,0.04)';
    rr(ctx, x + 16, uy - 18, w - 32, 36, 6);
    ctx.fill();
    ctx.fillStyle = owned ? '#ffd27a' : '#eef1f5';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`[${up.key}]  ${up.name}`, x + 28, uy);
    ctx.fillStyle = '#8b93a3';
    ctx.font = `500 12.5px ${FONT}`;
    ctx.fillText(up.desc, x + 240, uy);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#5ad18a' : afford ? '#ffd27a' : '#e5534b';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(owned ? 'INSTALLED' : `${up.cost} cr`, x + w - 28, uy);
    ctx.textAlign = 'left';
    uy += 42;
  }
}

function drawTitle(ctx, world, t) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  // drifting stars behind the title
  for (let i = 0; i < 140; i += 1) {
    const s = world.stars[i];
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${(s.bright * tw).toFixed(3)})`;
    ctx.fillRect((s.x / 2400) * W, (s.y / 1600) * H, s.r * 1.6, s.r * 1.6);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('A CARTOGRAPHER\'S LAST SURVEY', W / 2, 128);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText('EMBERLIGHT', W / 2, 196);
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText('CARTOGRAPHER', W / 2, 268);
  ctx.fillStyle = '#c9d2e0';
  ctx.font = `500 17px ${FONT}`;
  ctx.fillText('The Veyl Nebula is dying. One ship, one light, seven star systems left to chart', W / 2, 330);
  ctx.fillText('before the dark takes them. Scan the bodies. Dock to chart them. Find the 12 relics.', W / 2, 356);
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('7 SYSTEMS · 18 BODIES · 12 RELICS · 10 UPGRADES · 5 HAZARDS', W / 2, 408);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 18px ${FONT}`;
  const blink = 0.55 + 0.45 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER or click to launch', W / 2, 480);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 13.5px ${FONT}`;
  ctx.fillText('WASD / arrows thrust · click to set a course · SPACE scan · E dock · M star map · U upgrades', W / 2, 540);
  ctx.fillText('Fuel is light: charge your sails near a star, spend it crossing the dark. Charting kindles the light back.', W / 2, 564);
  ctx.fillText('Best score: ' + world.best.toLocaleString('en-US'), W / 2, 606);
}

function drawOver(ctx, world, t) {
  ctx.fillStyle = 'rgba(4,6,12,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const outOfLight = world.light <= 0;
  ctx.fillStyle = outOfLight ? '#ffe27a' : '#ff8a7a';
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText(outOfLight ? 'THE LIGHT WENT OUT' : 'THE EMBERLIGHT IS LOST', W / 2, 220);
  ctx.fillStyle = '#c9d2e0';
  ctx.font = `500 17px ${FONT}`;
  ctx.fillText(outOfLight
    ? 'The nebula faded before its map was finished.'
    : 'Hull breached among the stars. The chart survives.', W / 2, 272);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}   ·   RELICS ${world.relics}/12   ·   BODIES ${world.bodiesCharted}/18   ·   SYSTEMS ${world.systemsCharted}/7`, W / 2, 330);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText(`Best: ${world.best.toLocaleString('en-US')}    ·    Time in the nebula: ${Math.floor(world.elapsed / 60)}:${String(Math.floor(world.elapsed % 60)).padStart(2, '0')}`, W / 2, 368);
  const blink = 0.55 + 0.45 * Math.sin(t * 3.4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('Press R to fly again', W / 2, 440);
  ctx.globalAlpha = 1;
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,7,14,0.9)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd27a';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('HOW TO PLAY', 380, 110);
  const lines = [
    ['Thrust', 'WASD or arrow keys. The ship drifts — plan your burns.'],
    ['Set a course', 'Click anywhere in space; the ship steers there itself.'],
    ['Scan', 'SPACE near a body. A scan reveals what it is and hints at relics.'],
    ['Dock & chart', 'Fly close and press E. Charting earns score, credits and light.'],
    ['Fuel is light', 'Thrust burns fuel. Near a star your sails recharge fast.'],
    ['Stations', 'Dock at a station to refuel for free.'],
    ['Star map', 'M opens the map. Click a system to warp (10 fuel).'],
    ['Upgrades', 'U opens the workshop. Spend credits on 10 upgrades.'],
    ['Hazards', 'Asteroids, solar flares, gravity wells, ion storms, mines.'],
    ['The light', 'The nebula light drains. Chart bodies and find relics to feed it.'],
    ['Win', 'Chart all 18 bodies and find all 12 relics before the light dies.'],
  ];
  ctx.font = `500 15px ${FONT}`;
  let y = 160;
  for (const [head, body] of lines) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(head, 380, y);
    ctx.fillStyle = '#dfe6f2';
    ctx.font = `500 15px ${FONT}`;
    ctx.fillText(body, 540, y);
    y += 36;
  }
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('H or ESC to close · R restarts a run · M toggles the star map', 380, y + 20);
}

/** Draw the whole frame. `ui` carries the overlay flags (map open, upgrades open, help open). */
export function draw(ctx, world, ui, t) {
  const ship = world.ship;
  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world, t);
    return;
  }
  if (world.screen === SCREEN_OVER) {
    drawPlay(ctx, world, t);
    drawOver(ctx, world, t);
    return;
  }
  if (world.screen === SCREEN_MAP) {
    drawMapBackdrop(ctx, world, t);
    drawMap(ctx, world, ui.mouse, t);
    if (ui.upgrades) drawUpgrades(ctx, world);
    if (ui.help) drawHelp(ctx);
    return;
  }
  drawPlay(ctx, world, t);
  if (ui.paused && world.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(4,7,14,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `700 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.fillStyle = '#eef1f5';
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText('Press P to keep flying', W / 2, H / 2 + 30);
    ctx.textAlign = 'left';
  }
  if (ui.upgrades) drawUpgrades(ctx, world);
  if (ui.help) drawHelp(ctx);
}

function drawPlay(ctx, world, t) {
  const ship = world.ship;
  const sys = system(world);
  const shakeX = world.shake > 0 ? (Math.sin(t * 61) * 5 * world.shake) : 0;
  const shakeY = world.shake > 0 ? (Math.cos(t * 53) * 5 * world.shake) : 0;
  // camera: centre on the ship, clamped to the world
  const camX = Math.max(640, Math.min(2400 - 640, world.camera.x));
  const camY = Math.max(360, Math.min(1600 - 360, world.camera.y));
  const ox = 640 - camX + shakeX;
  const oy = 360 - camY + shakeY;

  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  // nebula clouds
  ctx.save();
  ctx.translate(ox, oy);
  for (const c of CLOUDS) {
    const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
    g.addColorStop(0, c.color + Math.round(c.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // stars
  for (const s of world.stars) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.9 + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${(s.bright * tw).toFixed(3)})`;
    ctx.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
  }
  // world edge
  ctx.strokeStyle = 'rgba(255,210,122,0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 60, 2280, 1480);
  ctx.fillStyle = 'rgba(255,210,122,0.5)';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('— THE EDGE OF THE CHARTED NEBULA —', 1200, 112);

  // the star
  const sd = starDist(world);
  const starGlow = ctx.createRadialGradient(sys.starX, sys.starY, 10, sys.starX, sys.starY, 320);
  starGlow.addColorStop(0, sys.starColor);
  starGlow.addColorStop(0.25, sys.starColor + '55');
  starGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(sys.starX, sys.starY, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(sys.starX, sys.starY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sys.starColor;
  ctx.beginPath();
  ctx.arc(sys.starX, sys.starY, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef1f5';
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(sys.star.toUpperCase(), sys.starX, sys.starY + 62);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `500 11px ${FONT}`;
  ctx.fillText(sd < 520 ? 'SOLAR SAILS CHARGING' : 'sail near the star to charge', sys.starX, sys.starY + 80);

  // ion storm zone
  if (sys.hazards.includes('ion')) {
    const g = ctx.createRadialGradient(800, 500, 40, 800, 500, 340);
    g.addColorStop(0, 'rgba(127,212,255,0.10)');
    g.addColorStop(1, 'rgba(127,212,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(800, 500, 340, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127,212,255,0.45)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(800, 500, 340, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8fd4ff';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('ION STORM', 800, 500);
  }

  // bodies
  for (const body of sys.bodies) drawBody(ctx, body, t);

  // asteroids
  for (const rock of sys.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6b5a48';
    ctx.strokeStyle = '#8a7a62';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr2 = rock.r * (0.8 + 0.25 * Math.sin(i * 2.7));
      const px = Math.cos(a) * rr2;
      const py = Math.sin(a) * rr2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // mines
  for (const mine of sys.mines) {
    if (!mine.armed) continue;
    ctx.save();
    ctx.translate(mine.x, mine.y);
    const blink = 0.5 + 0.5 * Math.sin(mine.blink);
    ctx.fillStyle = '#2a2a30';
    ctx.strokeStyle = `rgba(229,83,75,${0.5 + blink * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, mine.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e5534b';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * mine.r, Math.sin(a) * mine.r);
      ctx.lineTo(Math.cos(a) * (mine.r + 6), Math.sin(a) * (mine.r + 6));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(229,83,75,${blink})`;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // scan ring
  if (world.scanAnim > 0) {
    const prog = 1 - world.scanAnim / 1.1;
    ctx.strokeStyle = `rgba(127,212,255,${1 - prog})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 40 + prog * world.scanRange, 0, Math.PI * 2);
    ctx.stroke();
  }

  // nav target
  if (world.navTarget) {
    ctx.save();
    ctx.translate(world.navTarget.x, world.navTarget.y);
    ctx.rotate(t * 1.5);
    ctx.strokeStyle = 'rgba(255,210,122,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 0); ctx.lineTo(-8, 0);
    ctx.moveTo(18, 0); ctx.lineTo(8, 0);
    ctx.moveTo(0, -18); ctx.lineTo(0, -8);
    ctx.moveTo(0, 18); ctx.lineTo(0, 8);
    ctx.stroke();
    ctx.restore();
  }

  // warp flash
  if (world.warpAnim > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(world.warpAnim / 1.2) * 0.35})`;
    ctx.fillRect(camX - 640, camY - 360, W, H);
  }

  drawShip(ctx, world, t);
  ctx.restore();

  drawHud(ctx, world);
  drawLog(ctx, world);
  drawScanPanel(ctx, world);
  drawMessage(ctx, world);
  drawFlareWarning(ctx, world);
  drawControlsHint(ctx);
}
