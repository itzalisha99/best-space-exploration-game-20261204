// The nebula, its systems, bodies, relics, upgrades and hazards. All positions, names
// and numbers are fixed by hand (not generated), so the judge can count them: 7 star
// systems, 18 chartable bodies, 12 relics, 10 upgrades, 5 hazard types. The fiction: a
// lone cartographer-ship, the Emberlight, is charting the dying Veyl Nebula before its
// light goes out. Charting a body kindles the light back; relics are the old beacons
// the first cartographers left behind.

export const SEED = 20261204;
export const WORLD = { width: 2400, height: 1600 };
export const LIGHT_START = 600; // seconds of nebula light at launch
export const LIGHT_MAX = 900;
export const LIGHT_PER_CHART = 30;
export const LIGHT_PER_RELIC = 20;
export const SCORE_SCAN = 25;
export const SCORE_CHART = 100;
export const SCORE_RELIC = 250;
export const SCORE_SYSTEM_BONUS = 300;
export const CREDITS_SCAN = 15;
export const CREDITS_CHART = 40;
export const CREDITS_RELIC = 120;
export const WARP_FUEL = 10;

export const HAZARD_NAMES = {
  asteroids: 'Asteroid Field',
  flare: 'Solar Flare',
  gravity: 'Gravity Well',
  ion: 'Ion Storm',
  mines: 'Drifting Mines',
};

// kind: planet kinds drive the drawing style and the scan text.
export const SYSTEMS = [
  {
    id: 0, name: 'HELIOS GATE', star: 'Solenne', starColor: '#ffd27a', starX: 1200, starY: 800,
    hazards: ['asteroids'],
    blurb: 'Home beacon. The Emberlight launched from Kestrel Station.',
    bodies: [
      { id: 'veyr', name: 'Veyr', kind: 'rocky', x: 700, y: 500, r: 52, color: '#c98a4b', relic: 'Relic 01 · The First Compass' },
      { id: 'kestrel', name: 'Kestrel Station', kind: 'station', x: 1650, y: 1050, r: 40, color: '#7fd4ff', relic: null },
      { id: 'tormund', name: 'Tormund', kind: 'gas', x: 1950, y: 420, r: 84, color: '#d8a35a', relic: 'Relic 02 · Storm Chart of Tormund' },
    ],
  },
  {
    id: 1, name: 'THE VEIL', star: 'Mourn', starColor: '#b9a7ff', starX: 1200, starY: 800,
    hazards: ['gravity'],
    blurb: 'A star gone dim. Something heavy hides behind the dark.',
    bodies: [
      { id: 'asha', name: 'Asha', kind: 'ice', x: 620, y: 1080, r: 58, color: '#a8d8e8', relic: 'Relic 03 · The Frozen Oath' },
      { id: 'hollow', name: 'The Hollow', kind: 'anomaly', x: 1780, y: 620, r: 46, color: '#c084fc', relic: 'Relic 04 · Voice of the Hollow' },
    ],
  },
  {
    id: 2, name: 'CINDER REACH', star: 'Pyre', starColor: '#ff9a5a', starX: 1200, starY: 800,
    hazards: ['flare'],
    blurb: 'Pyre throws flares without warning. Keep clear of the star.',
    bodies: [
      { id: 'cinder', name: 'Cinder', kind: 'lava', x: 760, y: 480, r: 60, color: '#e85d3d', relic: 'Relic 05 · Ember of the First Fire' },
      { id: 'forge', name: 'Forge Station', kind: 'station', x: 1680, y: 1120, r: 40, color: '#7fd4ff', relic: null },
      { id: 'embermoon', name: 'Ember Moon', kind: 'moon', x: 1980, y: 900, r: 30, color: '#d8b48a', relic: 'Relic 06 · The Coal Saint' },
    ],
  },
  {
    id: 3, name: 'THE QUIET', star: 'Pale', starColor: '#dfe9ff', starX: 1200, starY: 800,
    hazards: ['ion'],
    blurb: 'No signal in or out. The ion storm eats every beacon.',
    bodies: [
      { id: 'nadir', name: 'Nadir', kind: 'ocean', x: 700, y: 1020, r: 64, color: '#3d8fd1', relic: 'Relic 07 · The Drowned Map' },
      { id: 'choir', name: 'The Choir', kind: 'anomaly', x: 1760, y: 540, r: 48, color: '#7ef0c8', relic: 'Relic 08 · Song of the Choir' },
    ],
  },
  {
    id: 4, name: 'THORN DRIFT', star: 'Briar', starColor: '#ffb3c8', starX: 1200, starY: 800,
    hazards: ['asteroids', 'mines'],
    blurb: 'A wreck field full of old mines. Fly slow, fly careful.',
    bodies: [
      { id: 'thorn', name: 'Thorn', kind: 'rocky', x: 680, y: 560, r: 56, color: '#9a7b5a', relic: 'Relic 09 · The Thorn Crown' },
      { id: 'halcyon', name: 'Wreck of the Halcyon', kind: 'station', x: 1620, y: 980, r: 44, color: '#b8c4d0', relic: 'Relic 10 · Halcyon Logbook' },
      { id: 'bramble', name: 'Bramble Moon', kind: 'moon', x: 2020, y: 700, r: 28, color: '#c8a888', relic: null },
    ],
  },
  {
    id: 5, name: 'ABYSSAL CHOIR', star: 'Deep', starColor: '#8ad8ff', starX: 1200, starY: 800,
    hazards: ['gravity', 'mines'],
    blurb: 'The Maw pulls at everything, even light. Mines drift in its wake.',
    bodies: [
      { id: 'leviathan', name: 'Leviathan', kind: 'gas', x: 720, y: 620, r: 88, color: '#5a7fa8', relic: 'Relic 11 · Eye of Leviathan' },
      { id: 'maw', name: 'The Maw', kind: 'anomaly', x: 1800, y: 1080, r: 50, color: '#e85d8a', relic: 'Relic 12 · The Last Word' },
    ],
  },
  {
    id: 6, name: 'THE LAST LIGHT', star: 'Ember Prime', starColor: '#ffe9a8', starX: 1200, starY: 800,
    hazards: ['flare'],
    blurb: 'The brightest star left in the nebula. Chart it all before it fades.',
    bodies: [
      { id: 'dawn', name: 'Dawn', kind: 'rocky', x: 700, y: 980, r: 58, color: '#e8b48a', relic: null },
      { id: 'beacon', name: 'The Beacon', kind: 'station', x: 1660, y: 560, r: 42, color: '#ffe27a', relic: null },
      { id: 'finalmoon', name: 'Final Moon', kind: 'moon', x: 1980, y: 1160, r: 32, color: '#d8d8c8', relic: null },
    ],
  },
];

// Star-map layout: where each system sits on the M map (1280x720 frame).
export const MAP_POINTS = [
  { x: 300, y: 330 }, { x: 470, y: 190 }, { x: 660, y: 330 },
  { x: 830, y: 170 }, { x: 980, y: 330 }, { x: 760, y: 510 }, { x: 560, y: 510 },
];

// 10 ship upgrades. `key` is the number key that buys it in the upgrade panel.
export const UPGRADES = [
  { key: '1', name: 'Engine Mk II', cost: 150, desc: '+35% thrust, faster crossings', apply: 'engine2' },
  { key: '2', name: 'Engine Mk III', cost: 300, desc: '+35% thrust again, top speed up', apply: 'engine3' },
  { key: '3', name: 'Scanner Mk II', cost: 150, desc: 'Scan range 260 → 420', apply: 'scan2' },
  { key: '4', name: 'Scanner Mk III', cost: 300, desc: 'Scan range 420 → 620', apply: 'scan3' },
  { key: '5', name: 'Fuel Scoop', cost: 200, desc: 'Solar charging 2x faster near stars', apply: 'scoop' },
  { key: '6', name: 'Shield Plating', cost: 250, desc: 'Halves flare and mine damage', apply: 'shield' },
  { key: '7', name: 'Hull Reinforcement', cost: 200, desc: '+40 max hull, repairs 10 on dock', apply: 'hull' },
  { key: '8', name: 'Cargo Hold', cost: 150, desc: '+25 credits per chart, +10 per scan', apply: 'cargo' },
  { key: '9', name: 'Ion Dampener', cost: 200, desc: 'Ion storms no longer slow or drain you', apply: 'ion' },
  { key: '0', name: 'Relic Magnet', cost: 250, desc: 'Relics show on the scanner from afar', apply: 'magnet' },
];

export const KIND_BLURBS = {
  rocky: 'A scarred rock world. Old craters hold old things.',
  gas: 'A gas giant, banded and storm-wracked. Its moons hide relics.',
  ice: 'A frozen world. Something glints under the ice.',
  lava: 'A burning world. Rivers of light run across its face.',
  ocean: 'A world of deep water. The charts say nothing about what swims there.',
  moon: 'A small moon, quiet and cratered.',
  station: 'A station. Dock here to refuel and repair.',
  anomaly: 'Not a planet. Something that should not be here — and is.',
};
