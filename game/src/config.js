// Tuning and fiction constants for Vela's Reach: one place holds every number the
// rest of the game balances against, so a balance pass touches this file only.
export const WORLD = {
  width: 6400,
  height: 6400,
  starX: 3200,
  starY: 3200,
  starRadius: 230,
  // Inside this ring the star's heat eats the hull.
  heatRadius: 620,
  heatDamagePerSecond: 3,
};

export const SHIP = {
  radius: 14,
  thrustAccel: 150,
  boostAccel: 300,
  turnSpeed: 3.4,
  // Light drag so drift is felt but the ship stays controllable.
  drag: 0.12,
  maxSpeed: 430,
  thrustFuelPerSecond: 2.1,
  boostFuelPerSecond: 5.6,
  brakeFuelPerSecond: 1.2,
  // Landing needs the ship slow and close to a body's edge.
  landingRange: 78,
  landingMaxSpeed: 70,
  collisionDamage: 11,
};

export const MISSION = {
  // Mission clock, in real seconds, shown as T-minus.
  durationSeconds: 480,
  startFuel: 100,
  startHull: 100,
  startCredits: 40,
  // An artifact's cartographer cache buys the crew more survey time.
  artifactTimeBonusSeconds: 90,
  // Fuel bought at Lantern Gate: credits per unit.
  fuelPricePerUnit: 0.6,
  sampleSellPrice: 12,
  // Survey data is the score; a primary site is worth this much.
  dataPerPrimarySite: 120,
  dataPerBonusSite: 200,
  dataPerArtifact: 350,
};

export const SCAN = {
  radius: 950,
  cooldownSeconds: 4,
  // A scan only names a site the pulse reaches.
  revealRadius: 950,
};

// Survey sites: kind -> what the crew takes home from one.
export const SITE_KINDS = {
  mineral: { label: 'Mineral seam', data: 120, samples: 2 },
  bio: { label: 'Bio-sign', data: 120, samples: 1 },
  ice: { label: 'Ice field', data: 120, samples: 1, fuel: 30 },
  data: { label: 'Old beacon', data: 180, samples: 0 },
  artifact: { label: 'Alien artifact', data: 350, samples: 0 },
  cache: { label: 'Cartographer cache', data: 200, samples: 2 },
  wreck: { label: 'Wreck survey', data: 200, samples: 1 },
};

// The Kethra Reach: every body is original fiction, placed on its own orbit ring.
export const BODY_DEFS = [
  { id: 'lantern', name: 'Lantern Gate', kind: 'station', orbit: 720, angle: 0.6, radius: 52, palette: ['#c8d4e0', '#7d93a8', '#e8b34b'], blurb: 'Home station. Refuel and sell samples here.' },
  { id: 'cinder', name: 'Cinder', kind: 'ember', orbit: 1080, angle: 2.4, radius: 74, palette: ['#e25822', '#7a1f0d', '#ffb347'], blurb: 'A ember world, cracked and glowing.' },
  { id: 'thessa', name: 'Thessa', kind: 'ocean', orbit: 1420, angle: 4.1, radius: 96, palette: ['#2e6fb0', '#123a5e', '#7fd4ff'], blurb: 'An ocean world under a thin sky.' },
  { id: 'brumal', name: 'Brumal', kind: 'ice', orbit: 1760, angle: 5.5, radius: 84, palette: ['#bfe3ea', '#6fa8bd', '#ffffff'], blurb: 'Ice fields. Melt water into fuel.' },
  { id: 'varkas', name: 'Varkas', kind: 'gas', orbit: 2150, angle: 1.2, radius: 150, palette: ['#c98f4e', '#8a5a2b', '#e8c07a'], blurb: 'A banded gas giant. Mind its pull.' },
  { id: 'hollow', name: 'Hollow', kind: 'dead', orbit: 2480, angle: 3.3, radius: 66, palette: ['#8d8578', '#4a443c', '#c9bfa8'], blurb: 'A dead world, quiet and pitted.' },
  { id: 'tamsin', name: 'Tamsin', kind: 'jungle', orbit: 2780, angle: 0.2, radius: 88, palette: ['#3f7d44', '#1d4a24', '#9ed68a'], blurb: 'A jungle world, loud with life.' },
  { id: 'meridian', name: 'SS Meridian', kind: 'wreck', orbit: 1950, angle: 2.9, radius: 26, palette: ['#9aa7b5', '#5d6b7a', '#d8b25c'], blurb: 'A derelict freighter, drifting for decades.' },
];

export const ANOMALY_DEFS = [
  { id: 'monolith', name: 'The Pale Monolith', kind: 'artifact', x: 5600, y: 900, radius: 30, blurb: 'Something old waits past the far edge.' },
  { id: 'comet', name: 'Comet Ilya', kind: 'comet', x: 900, y: 5400, radius: 22, blurb: 'A comet on a long fall sunward.' },
];

export const ASTEROID_BELT = { inner: 1960, outer: 2120, count: 110 };
export const FLARE = { warnSeconds: 5, activeSeconds: 8, cycleSeconds: 78, damagePerSecond: 2.5 };

export const RANKS = [
  { min: 100, letter: 'S', title: 'Master Cartographer' },
  { min: 75, letter: 'A', title: 'Veteran Surveyor' },
  { min: 50, letter: 'B', title: 'Journeyman Pilot' },
  { min: 25, letter: 'C', title: 'Rookie Drifter' },
  { min: 0, letter: 'D', title: 'Lost in the Reach' },
];

export const VIEW = { width: 1280, height: 800 };
export const BEST_KEY = 'velas-reach-best-survey';
