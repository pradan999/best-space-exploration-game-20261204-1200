// The Kethra Reach itself: builds the star system from a seed and advances everything
// in it that moves on its own — orbits, the asteroid belt, the comet, solar flares.
import { ASTEROID_BELT, ANOMALY_DEFS, BODY_DEFS, FLARE, SITE_KINDS, WORLD } from './config.js';

const SITES_BY_BODY = {
  lantern: [],
  cinder: [
    { id: 'cinder-1', name: 'Glowfield Seam', kind: 'mineral', primary: true },
    { id: 'cinder-2', name: 'Ashen Vent', kind: 'mineral', primary: true },
  ],
  thessa: [
    { id: 'thessa-1', name: 'Reef Beacon', kind: 'data', primary: true },
    { id: 'thessa-2', name: 'Tide Pools', kind: 'bio', primary: true },
  ],
  brumal: [
    { id: 'brumal-1', name: 'Blue Ice Field', kind: 'ice', primary: true },
    { id: 'brumal-2', name: 'Frost Hollow', kind: 'ice', primary: true },
  ],
  varkas: [
    { id: 'varkas-1', name: 'Storm Band', kind: 'data', primary: true },
    { id: 'varkas-2', name: 'Cloud Scoop', kind: 'mineral', primary: true },
  ],
  hollow: [
    { id: 'hollow-1', name: 'Crater Floor', kind: 'data', primary: true },
    { id: 'hollow-2', name: 'Silent Ruin', kind: 'artifact', primary: true },
  ],
  tamsin: [
    { id: 'tamsin-1', name: 'Canopy Nest', kind: 'bio', primary: true },
    { id: 'tamsin-2', name: 'Spore Glade', kind: 'bio', primary: true },
  ],
  meridian: [
    { id: 'meridian-1', name: 'Meridian Wreck', kind: 'wreck', primary: true },
  ],
};

// The hidden cache only exists once the monolith's artifact reveals it.
const HIDDEN_CACHE = { id: 'cache-1', name: 'Cartographer Cache', kind: 'cache', primary: false };

function placeOnOrbit(def) {
  return {
    x: WORLD.starX + Math.cos(def.angle) * def.orbit,
    y: WORLD.starY + Math.sin(def.angle) * def.orbit,
  };
}

/** Build every body, anomaly, asteroid and the flare clock from the seed. */
export function createWorld(random) {
  const bodies = BODY_DEFS.map((def) => {
    const at = placeOnOrbit(def);
    return {
      ...def,
      ...at,
      r: def.radius,
      orbitAngle: def.angle,
      // Slow Kepler-ish drift: outer bodies crawl, inner ones hurry.
      angularSpeed: 0.011 / Math.sqrt(def.orbit / 720),
      sites: (SITES_BY_BODY[def.id] ?? []).map((site) => ({ ...site, surveyed: false, revealed: def.id === 'lantern' })),
      surveyed: false,
    };
  });
  const anomalies = ANOMALY_DEFS.map((def) => ({
    ...def,
    r: def.radius,
    discovered: false,
    surveyed: false,
    site: { id: `${def.id}-site`, name: def.name, kind: def.kind === 'artifact' ? 'artifact' : 'data', primary: def.kind === 'artifact', surveyed: false, revealed: false },
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i += 1) {
    const angle = random.angle();
    const radius = random.range(ASTEROID_BELT.inner, ASTEROID_BELT.outer);
    asteroids.push({
      x: WORLD.starX + Math.cos(angle) * radius,
      y: WORLD.starY + Math.sin(angle) * radius,
      angle,
      radius,
      angularSpeed: 0.02 / Math.sqrt(radius / 720),
      r: random.range(6, 20),
      spin: random.range(-1, 1),
      seed: random.next(),
    });
  }
  return {
    bodies,
    anomalies,
    asteroids,
    hiddenCache: { ...HIDDEN_CACHE, x: WORLD.starX + 420, y: WORLD.starY - 1330, revealed: false, surveyed: false },
    comet: { x: 900, y: 5400, vx: 26, vy: -31, r: 22, active: true },
    flare: { state: 'idle', timer: FLARE.cycleSeconds, until: 0 },
    elapsed: 0,
  };
}

/** Advance orbits, the belt, the comet and the flare clock by dt seconds. */
export function stepWorldDynamics(world, dt) {
  world.elapsed += dt;
  for (const body of world.bodies) {
    body.orbitAngle += body.angularSpeed * dt;
    body.x = WORLD.starX + Math.cos(body.orbitAngle) * body.orbit;
    body.y = WORLD.starY + Math.sin(body.orbitAngle) * body.orbit;
  }
  for (const rock of world.asteroids) {
    rock.angle += rock.angularSpeed * dt;
    rock.x = WORLD.starX + Math.cos(rock.angle) * rock.radius;
    rock.y = WORLD.starY + Math.sin(rock.angle) * rock.radius;
  }
  const comet = world.comet;
  if (comet.active) {
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
    if (comet.x > WORLD.width + 200 || comet.y < -200 || comet.x < -200 || comet.y > WORLD.height + 200) {
      comet.active = false;
    }
  } else if (world.elapsed > 200 && world.elapsed < 400) {
    comet.active = true;
    comet.x = 900;
    comet.y = 5400;
    comet.vx = 26;
    comet.vy = -31;
  }
  const flare = world.flare;
  flare.timer -= dt;
  if (flare.state === 'idle' && flare.timer <= 0) {
    flare.state = 'warn';
    flare.timer = FLARE.warnSeconds;
  } else if (flare.state === 'warn' && flare.timer <= 0) {
    flare.state = 'active';
    flare.timer = FLARE.activeSeconds;
  } else if (flare.state === 'active' && flare.timer <= 0) {
    flare.state = 'idle';
    flare.timer = FLARE.cycleSeconds;
  }
}

/** Every surveyable site in the Reach, primary ones first. */
export function allSites(world) {
  const sites = [];
  for (const body of world.bodies) {
    for (const site of body.sites) sites.push({ site, body, anomaly: null });
  }
  for (const anomaly of world.anomalies) sites.push({ site: anomaly.site, body: null, anomaly });
  if (world.hiddenCache.revealed) sites.push({ site: world.hiddenCache, body: null, anomaly: null });
  return sites;
}

export function primarySiteCount(world) {
  return allSites(world).filter((entry) => entry.site.primary).length;
}

export function surveyedPrimaryCount(world) {
  return allSites(world).filter((entry) => entry.site.primary && entry.site.surveyed).length;
}

export function siteReward(kind) {
  return SITE_KINDS[kind] ?? SITE_KINDS.data;
}

/** The nearest body or anomaly centre to a point, with its distance. */
export function nearestLandmark(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  const consider = (thing, label) => {
    const d = Math.hypot(thing.x - x, thing.y - y) - thing.r;
    if (d < bestDistance) {
      bestDistance = d;
      best = { ...thing, label, distance: d };
    }
  };
  for (const body of world.bodies) consider(body, body.name);
  for (const anomaly of world.anomalies) consider(anomaly, anomaly.name);
  return { landmark: best, distance: bestDistance };
}
