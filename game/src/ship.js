// The survey skiff SSV Kestrel: Newtonian thrust, drift, fuel burn, and the bumps
// it takes from rocks, heat and hard landings.
import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, boosting: false, braking: false,
    // A mouse waypoint the helm steers toward while set.
    waypoint: null,
    trail: [],
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

function turnToward(ship, targetAngle, dt) {
  let diff = targetAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-SHIP.turnSpeed * dt, Math.min(SHIP.turnSpeed * dt, diff));
  ship.angle += step;
  return Math.abs(diff) < 0.25;
}

/**
 * Steer the ship for one step. `input` carries the held keys and the mouse
 * waypoint; `game` carries fuel, hull and the world for collisions. Returns
 * event flags the loop turns into log lines and sounds.
 */
export const EVENT_BOUNCE = 1;
export const EVENT_ROCK_HIT = 2;
export const EVENT_HEAT = 4;
export const EVENT_FLARE_HIT = 8;
export const EVENT_STRANDED = 16;

export function stepShip(game, input, dt) {
  const ship = game.ship;
  const world = game.world;
  let events = 0;
  ship.thrusting = false;
  ship.boosting = false;
  ship.braking = false;

  const wantThrust = input.thrust || input.boost;
  const wantBrake = input.brake;
  if (input.left) ship.angle -= SHIP.turnSpeed * dt;
  if (input.right) ship.angle += SHIP.turnSpeed * dt;

  // Mouse waypoint: the helm turns the nose toward it and burns when aligned.
  let autopilotThrust = false;
  if (ship.waypoint && !input.thrust && !input.boost) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const distance = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    const toward = Math.atan2(dy, dx);
    const aligned = turnToward(ship, toward, dt);
    // Brake late so the skiff arrives slow enough to land.
    if (distance < 240 && speed > 90) {
      ship.vx -= (ship.vx / speed) * SHIP.thrustAccel * 0.9 * dt;
      ship.vy -= (ship.vy / speed) * SHIP.thrustAccel * 0.9 * dt;
      ship.braking = true;
      game.fuel = Math.max(0, game.fuel - SHIP.brakeFuelPerSecond * dt);
    } else if (aligned && distance > 60) {
      autopilotThrust = true;
    }
    if (distance < 50) ship.waypoint = null;
  }

  if ((wantThrust || autopilotThrust) && game.fuel > 0) {
    const accel = input.boost ? SHIP.boostAccel : SHIP.thrustAccel;
    const burn = input.boost ? SHIP.boostFuelPerSecond : SHIP.thrustFuelPerSecond;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    game.fuel = Math.max(0, game.fuel - burn * dt);
    ship.thrusting = true;
    ship.boosting = Boolean(input.boost);
  }
  if (wantBrake && game.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      ship.vx -= (ship.vx / speed) * SHIP.thrustAccel * 0.9 * dt;
      ship.vy -= (ship.vy / speed) * SHIP.thrustAccel * 0.9 * dt;
      game.fuel = Math.max(0, game.fuel - SHIP.brakeFuelPerSecond * dt);
      ship.braking = true;
    }
  }

  // Drag keeps drift honest without killing it.
  ship.vx *= Math.max(0, 1 - SHIP.drag * dt);
  ship.vy *= Math.max(0, 1 - SHIP.drag * dt);
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has an edge: bounce off it, scuffed but alive.
  if (ship.x < 40 || ship.x > WORLD.width - 40 || ship.y < 40 || ship.y > WORLD.height - 40) {
    ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x));
    ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y));
    ship.vx *= -0.4;
    ship.vy *= -0.4;
    events |= EVENT_BOUNCE;
  }

  // Soft collision with bodies: slide around them, hard hits cost hull.
  for (const body of world.bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const distance = Math.hypot(dx, dy);
    const min = body.r + SHIP.radius;
    if (distance < min && distance > 0.01) {
      const speed = Math.hypot(ship.vx, ship.vy);
      const nx = dx / distance;
      const ny = dy / distance;
      ship.x = body.x + nx * min;
      ship.y = body.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= into * nx * 1.6;
        ship.vy -= into * ny * 1.6;
        if (speed > 150) {
          game.hull = Math.max(0, game.hull - SHIP.collisionDamage);
          events |= EVENT_BOUNCE;
        }
      }
    }
  }

  // The star's heat ring and an active flare both eat the hull.
  const starDistance = Math.hypot(ship.x - WORLD.starX, ship.y - WORLD.starY);
  if (starDistance < WORLD.heatRadius) {
    game.hull = Math.max(0, game.hull - WORLD.heatDamagePerSecond * dt);
    events |= EVENT_HEAT;
  }
  if (world.flare.state === 'active' && starDistance < 1500) {
    game.hull = Math.max(0, game.hull - 2.5 * dt);
    events |= EVENT_FLARE_HIT;
  }

  // Asteroid strikes: a rock breaks apart and the hull pays.
  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const distance = Math.hypot(dx, dy);
    if (distance < rock.r + SHIP.radius) {
      const nx = dx / (distance || 1);
      const ny = dy / (distance || 1);
      ship.x = rock.x + nx * (rock.r + SHIP.radius + 2);
      ship.y = rock.y + ny * (rock.r + SHIP.radius + 2);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      game.hull = Math.max(0, game.hull - SHIP.collisionDamage);
      rock.r = Math.max(4, rock.r * 0.6);
      events |= EVENT_ROCK_HIT;
    }
  }

  // Out of fuel and barely moving, far from help: stranded.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (game.fuel <= 0 && speed < 12 && !game.nearStation) events |= EVENT_STRANDED;

  // Engine trail for the renderer.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x - Math.cos(ship.angle) * 18, y: ship.y - Math.sin(ship.angle) * 18, life: 0.5 });
  }
  for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
    ship.trail[i].life -= dt;
    if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
  return events;
}

/** True when the skiff sits inside a body's landing window, slow enough to set down. */
export function landingTarget(game) {
  const ship = game.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.landingMaxSpeed) return null;
  for (const body of game.world.bodies) {
    const distance = Math.hypot(ship.x - body.x, ship.y - body.y) - body.r;
    if (distance < SHIP.landingRange) return body;
  }
  for (const anomaly of game.world.anomalies) {
    const distance = Math.hypot(ship.x - anomaly.x, ship.y - anomaly.y) - anomaly.r;
    if (distance < SHIP.landingRange) return anomaly;
  }
  if (game.world.hiddenCache.revealed) {
    const cache = game.world.hiddenCache;
    const distance = Math.hypot(ship.x - cache.x, ship.y - cache.y) - 24;
    if (distance < SHIP.landingRange) return cache;
  }
  return null;
}
