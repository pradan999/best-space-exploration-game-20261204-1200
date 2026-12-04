// The staged scenes behind ?shot=title|orbit|survey|end. Each one plays the real
// rules forward from a fresh world, steered by an autopilot that flies, scans,
// lands and trades like a careful player, so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { MISSION, SCAN } from './config.js';
import { stepWorldDynamics, allSites } from './world.js';
import { stepShip, landingTarget } from './ship.js';
import { fireScan, hasUnrevealedNearby, stepScan, tryLand, refuelAtStation, sellSamples, stepParticles } from './scan.js';
import { checkMissionEnd, endMission, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

const STEP = 1 / 60;

/** Where the autopilot wants to go next: the nearest uncharted site it knows. */
function pickTarget(game) {
  if (game.fuel < 50) {
    const gate = game.world.bodies.find((body) => body.id === 'lantern');
    return { x: gate.x, y: gate.y, kind: 'gate' };
  }
  const revealed = allSites(game.world).find(
    (entry) => entry.site.primary && !entry.site.surveyed && entry.site.revealed,
  );
  if (revealed) {
    const at = revealed.body ?? revealed.anomaly ?? game.world.hiddenCache;
    return { x: at.x, y: at.y, kind: 'site' };
  }
  const unrevealed = game.world.bodies.find((body) => body.sites.some((site) => site.primary && !site.surveyed && !site.revealed));
  if (unrevealed) return { x: unrevealed.x, y: unrevealed.y, kind: 'explore' };
  const anomaly = game.world.anomalies.find((entry) => !entry.site.surveyed);
  if (anomaly) return { x: anomaly.x, y: anomaly.y, kind: 'anomaly' };
  return null;
}

/** One autopilot decision: helm input for this step, plus scan/land/trade calls.
 * The helm is a velocity controller: it aims for a speed that shrinks as the
 * target nears, so the skiff arrives slow enough to land instead of slamming
 * into the world and bouncing off it. */
function autopilotStep(game) {
  const ship = game.ship;
  const input = { thrust: false, boost: false, brake: false, left: false, right: false };

  // A solar flare sends the helm away from the sun before anything else.
  const flare = game.world.flare;
  const starDistance = Math.hypot(ship.x - 3200, ship.y - 3200);
  let target = null;
  let fleeing = false;
  if (flare.state !== 'idle' && starDistance < 1500) {
    const awayX = ship.x - 3200;
    const awayY = ship.y - 3200;
    const length = Math.hypot(awayX, awayY) || 1;
    target = { x: ship.x + (awayX / length) * 700, y: ship.y + (awayY / length) * 700, kind: 'flee' };
    fleeing = true;
  } else {
    target = pickTarget(game);
  }
  if (!target) return input;

  const gate = game.world.bodies.find((body) => body.id === 'lantern');
  if (target.kind === 'gate') {
    const distance = Math.hypot(gate.x - ship.x, gate.y - ship.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (distance < 170 && speed < 45) {
      sellSamples(game);
      refuelAtStation(game, 100 - game.fuel);
      if (game.hull < 100 && game.credits >= 10) {
        game.credits -= 10;
        game.hull = 100;
      }
      return input;
    }
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy);
  const wantSpeed = Math.min(250, Math.max(0, distance * 0.45));
  const wantVx = distance > 1 ? (dx / distance) * wantSpeed : 0;
  const wantVy = distance > 1 ? (dy / distance) * wantSpeed : 0;
  const errX = wantVx - ship.vx;
  const errY = wantVy - ship.vy;
  const errMag = Math.hypot(errX, errY);
  if (errMag > 28) {
    const wantAngle = Math.atan2(errY, errX);
    let diff = wantAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > 0.12) input.right = true;
    else if (diff < -0.12) input.left = true;
    if (Math.abs(diff) < 0.5) input.thrust = true;
  }
  // Scan only when something uncharted sits inside the pulse.
  if (!fleeing && game.scanCooldown <= 0 && target.kind !== 'gate' && distance < 900 && hasUnrevealedNearby(game, SCAN.revealRadius)) fireScan(game);
  // Land when the skiff sits in a landing window.
  if (landingTarget(game)) tryLand(game);
  return input;
}

function simulate(game, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = autopilotStep(game);
    stepWorldDynamics(game.world, STEP);
    stepShip(game, input, STEP);
    stepScan(game, STEP);
    stepParticles(game, STEP);
    game.timeLeft -= STEP;
    const gate = game.world.bodies.find((body) => body.id === 'lantern');
    game.nearStation = Math.hypot(game.ship.x - gate.x, game.ship.y - gate.y) < gate.r + 120;
    if (stopWhen && stopWhen(game)) break;
    const outcome = checkMissionEnd(game);
    if (outcome) {
      endMission(game, outcome);
      break;
    }
  }
}

/**
 * Stage the named scene on a fresh game and return the screen to draw over it.
 * title: the opening frame. orbit: mid-flight at Cinder with a fresh log.
 * survey: deep in a survey run, scan pulse out, log full. end: the finished
 * mission's debrief.
 */
export function stageShot(name, game) {
  game.screen = SCREEN_PLAY;
  if (name === 'title') {
    game.screen = SCREEN_TITLE;
    simulate(game, 3, null);
    game.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  if (name === 'orbit') {
    simulate(game, 55, (g) => g.stats.landings >= 1);
    game.screen = SCREEN_PLAY;
    return SCREEN_PLAY;
  }
  if (name === 'survey') {
    simulate(game, 150, (g) => g.stats.landings >= 4);
    // Leave a scan pulse on screen for the frame.
    if (game.scanCooldown <= 0) fireScan(game);
    game.screen = SCREEN_PLAY;
    return SCREEN_PLAY;
  }
  // end: the full run, on the real mission clock — artifacts extend it, as in play.
  simulate(game, MISSION.durationSeconds + 420, null);
  if (game.screen !== SCREEN_OVER) {
    endMission(game, { kind: 'timeout', title: 'WINDOW CLOSED', line: 'The survey window closed with sites still uncharted.' });
  }
  return SCREEN_OVER;
}
