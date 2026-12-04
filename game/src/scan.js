// Scan, land and trade: the verbs that turn flying into surveying. A scan pulse
// reveals nearby sites; landing on one surveys it; Lantern Gate sells fuel and
// buys samples. Discoveries change what happens next.
import { MISSION, SCAN, SITE_KINDS } from './config.js';
import { allSites, siteReward } from './world.js';
import { landingTarget } from './ship.js';
import { addLog, showBanner, surveyPercent } from './state.js';

export function canScan(game) {
  return game.scanCooldown <= 0;
}

/** Fire a scan pulse: reveal every unrevealed site inside the pulse. */
export function fireScan(game) {
  if (!canScan(game)) return false;
  game.scanCooldown = SCAN.cooldownSeconds;
  game.scan = { x: game.ship.x, y: game.ship.y, radius: 0, max: SCAN.radius, age: 0 };
  game.stats.scans += 1;
  let revealed = 0;
  for (const entry of allSites(game.world)) {
    if (entry.site.revealed || entry.site.surveyed) continue;
    const at = entry.body ?? entry.anomaly ?? { x: game.world.hiddenCache.x, y: game.world.hiddenCache.y };
    const distance = Math.hypot(at.x - game.ship.x, at.y - game.ship.y);
    if (distance <= SCAN.revealRadius) {
      entry.site.revealed = true;
      revealed += 1;
      addLog(game, `Scan contact: ${entry.site.name} — ${SITE_KINDS[entry.site.kind].label}.`, 'scan');
    }
  }
  if (revealed === 0) addLog(game, 'Scan pulse: no new contacts in range.', 'scan');
  else game.stats.discoveries += revealed;
  return true;
}

/** True when some unrevealed site sits inside the scan's reach. */
export function hasUnrevealedNearby(game, radius) {
  for (const entry of allSites(game.world)) {
    if (entry.site.revealed || entry.site.surveyed) continue;
    const at = entry.body ?? entry.anomaly ?? { x: game.world.hiddenCache.x, y: game.world.hiddenCache.y };
    if (Math.hypot(at.x - game.ship.x, at.y - game.ship.y) <= radius) return true;
  }
  return false;
}

export function stepScan(game, dt) {
  if (game.scanCooldown > 0) game.scanCooldown -= dt;
  if (game.scan) {
    game.scan.age += dt;
    game.scan.radius = Math.min(game.scan.max, game.scan.age * 520);
    if (game.scan.age > 2.2) game.scan = null;
  }
}

/** What landing on `place` surveys, and what the crew takes home. */
export function landAt(game, place) {
  const isBody = Boolean(place.sites);
  const sites = isBody ? place.sites : [place.site ?? place];
  const pending = sites.filter((site) => !site.surveyed);
  if (pending.length === 0) {
    if (place.id === 'lantern') return { ok: true, station: true, text: 'Docked at Lantern Gate.' };
    return { ok: false, text: 'Nothing left to survey here.' };
  }
  const site = pending[0];
  site.surveyed = true;
  const reward = siteReward(site.kind);
  game.data += reward.data;
  game.samples += reward.samples;
  if (reward.fuel) game.fuel = Math.min(100, game.fuel + reward.fuel);
  game.stats.landings += 1;
  game.stats.discoveries += 1;
  addLog(game, `Surveyed ${site.name}: +${reward.data} data${reward.samples ? `, +${reward.samples} samples` : ''}${reward.fuel ? `, +${reward.fuel} fuel` : ''}.`, 'find');
  if (site.kind === 'artifact') {
    game.artifacts += 1;
    game.timeLeft += MISSION.artifactTimeBonusSeconds;
    addLog(game, `ARTIFACT recovered — +${MISSION.artifactTimeBonusSeconds}s survey window.`, 'artifact');
    if (site.id === 'monolith-site' && !game.world.hiddenCache.revealed) {
      addLog(game, "The monolith marks a cartographer cache on the chart.", 'artifact');
      showBanner(game, 'ARTIFACT RECOVERED — a hidden cache is marked on your chart', 6);
      game.world.hiddenCache.revealed = true;
    } else {
      showBanner(game, 'ARTIFACT RECOVERED', 4);
    }
  } else {
    showBanner(game, `${site.name} surveyed — ${surveyPercent(game)}% of the Reach charted`, 3);
  }
  spawnSurveyBurst(game, place);
  return { ok: true, site, text: `${site.name} surveyed.` };
}

/** Try to land wherever the skiff sits; returns what happened. */
export function tryLand(game) {
  const place = landingTarget(game);
  if (!place) return { ok: false, text: 'No landing site in range — slow down near a body.' };
  return landAt(game, place);
}

/** Docked services at Lantern Gate: fuel by the unit, samples by the crate. */
export function refuelAtStation(game, units) {
  const room = 100 - game.fuel;
  if (room <= 0) return { ok: false, text: 'Tanks already full.' };
  const affordable = Math.floor(game.credits / MISSION.fuelPricePerUnit);
  const wanted = Math.min(units, room, affordable);
  if (wanted <= 0) return { ok: false, text: `Need ${Math.ceil(Math.min(units, room) * MISSION.fuelPricePerUnit)} credits for fuel — sell samples first.` };
  const cost = Math.ceil(wanted * MISSION.fuelPricePerUnit);
  game.credits -= cost;
  game.fuel += wanted;
  game.stats.refuels += 1;
  addLog(game, `Refuelled ${Math.round(wanted)} units for ${cost} credits.`, 'trade');
  return { ok: true, text: `+${wanted} fuel.` };
}

export function sellSamples(game) {
  if (game.samples <= 0) return { ok: false, text: 'No samples to sell.' };
  const earned = game.samples * MISSION.sampleSellPrice;
  game.credits += earned;
  addLog(game, `Sold ${game.samples} samples for ${earned} credits.`, 'trade');
  game.samples = 0;
  return { ok: true, text: `+${earned} credits.` };
}

/** Hull plating at Lantern Gate: 0.4 credits per hull point. */
export function repairHull(game) {
  const missing = Math.ceil(100 - game.hull);
  if (missing <= 0) return { ok: false, text: 'Hull already at full strength.' };
  const cost = Math.ceil(missing * 0.4);
  if (game.credits < cost) return { ok: false, text: `Need ${cost} credits for a full repair.` };
  game.credits -= cost;
  game.hull = 100;
  addLog(game, `Hull repaired to full for ${cost} credits.`, 'trade');
  return { ok: true, text: 'Hull repaired.' };
}

function spawnSurveyBurst(game, place) {
  const at = place.x !== undefined ? place : { x: game.ship.x, y: game.ship.y };
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2;
    game.particles.push({
      x: at.x + Math.cos(angle) * 10,
      y: at.y + Math.sin(angle) * 10,
      vx: Math.cos(angle) * 90,
      vy: Math.sin(angle) * 90,
      life: 0.9,
      maxLife: 0.9,
      color: '#ffd76a',
      size: 3,
    });
  }
}

export function stepParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}
