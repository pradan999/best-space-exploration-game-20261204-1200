// The mission state: what the crew owns, what the log says, what is left to
// survey, and when the mission ends — in victory, in wreckage, or out of time.
import { MISSION, RANKS } from './config.js';
import { createWorld, allSites, primarySiteCount, surveyedPrimaryCount } from './world.js';
import { createShip } from './ship.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A fresh mission: the skiff starts docked beside Lantern Gate. */
export function createGame(seed) {
  const random = createRandom(seed);
  const world = createWorld(random);
  const gate = world.bodies.find((body) => body.id === 'lantern');
  const game = {
    seed,
    world,
    ship: createShip(gate.x + gate.r + 90, gate.y + 40),
    screen: SCREEN_TITLE,
    timeLeft: MISSION.durationSeconds,
    fuel: MISSION.startFuel,
    hull: MISSION.startHull,
    credits: MISSION.startCredits,
    samples: 0,
    data: 0,
    artifacts: 0,
    log: [],
    particles: [],
    scan: null,
    scanCooldown: 0,
    banner: null,
    bannerUntil: 0,
    nearStation: true,
    outcome: null,
    stats: { scans: 0, landings: 0, distance: 0, discoveries: 0, refuels: 0 },
    flareWarned: false,
    best: 0,
  };
  addLog(game, 'Mission start — survey the Reach before the window closes.', 'info');
  addLog(game, 'Lantern Gate is home. Fuel, repairs and buyers are here.', 'info');
  return game;
}

export function addLog(game, text, kind = 'info') {
  game.log.push({ t: game.world.elapsed, text, kind });
  if (game.log.length > 40) game.log.shift();
}

export function showBanner(game, text, seconds = 4) {
  game.banner = text;
  game.bannerUntil = game.world.elapsed + seconds;
}

export function surveyPercent(game) {
  const total = primarySiteCount(game.world);
  if (total === 0) return 0;
  return Math.round((surveyedPrimaryCount(game.world) / total) * 100);
}

export function primaryTotals(game) {
  return { done: surveyedPrimaryCount(game.world), total: primarySiteCount(game.world) };
}

/** The next thing the crew should do, in plain words for the HUD. */
export function currentObjective(game) {
  const { done, total } = primaryTotals(game);
  if (done >= total) return 'All primary sites surveyed — return to Lantern Gate.';
  const next = allSites(game.world).find((entry) => entry.site.primary && !entry.site.surveyed && entry.site.revealed);
  if (next) return `Survey ${next.site.name} (${next.body ? next.body.name : next.anomaly.name})`;
  const hidden = allSites(game.world).find((entry) => entry.site.primary && !entry.site.surveyed);
  if (hidden) return 'Scan to reveal the next survey site.';
  return 'Survey the Reach.';
}

/** Rank the finished mission by survey percent, then by data gathered. */
export function missionRank(game) {
  const percent = surveyPercent(game);
  for (const rank of RANKS) {
    if (percent >= rank.min) return rank;
  }
  return RANKS[RANKS.length - 1];
}

export function missionComplete(game) {
  return primaryTotals(game).done >= primaryTotals(game).total;
}

/** Decide whether the mission is over, and how it ended. */
export function checkMissionEnd(game) {
  if (game.screen !== SCREEN_PLAY) return null;
  if (game.hull <= 0) return { kind: 'wrecked', title: 'MISSION LOST', line: 'The Kestrel broke apart in the Reach.' };
  if (missionComplete(game)) {
    const bonus = Math.round(game.timeLeft * 0.5 + game.fuel);
    game.data += bonus;
    return { kind: 'complete', title: 'MISSION COMPLETE', line: `The Reach is charted. Time and fuel bonus +${bonus} data.` };
  }
  if (game.timeLeft <= 0) return { kind: 'timeout', title: 'WINDOW CLOSED', line: 'The survey window closed with sites still uncharted.' };
  if (game.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 12 && !game.nearStation) {
    return { kind: 'stranded', title: 'ADRIFT', line: 'Out of fuel, out of reach of help.' };
  }
  return null;
}

export function endMission(game, outcome) {
  game.outcome = outcome;
  game.screen = SCREEN_OVER;
  if (surveyPercent(game) > game.best) game.best = surveyPercent(game);
}

export function restartMission(game) {
  const fresh = createGame(game.seed);
  fresh.best = game.best;
  return fresh;
}
