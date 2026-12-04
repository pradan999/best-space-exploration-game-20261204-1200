// The interface over the world: the HUD bar, the discovery log, the minimap,
// the station dock panel, and the title, pause and end screens. Everything is
// drawn on the same canvas so a screenshot shows the whole game at once.
import { MISSION, VIEW, WORLD } from './config.js';
import { currentObjective, missionRank, primaryTotals, surveyPercent } from './state.js';
import { nearestLandmark } from './world.js';

const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

function bar(ctx, x, y, width, height, fraction, fill, label, value) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.72)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (width - 2) * Math.max(0, Math.min(1, fraction))), height - 2);
  ctx.strokeStyle = 'rgba(180, 210, 235, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);
  ctx.fillStyle = '#e8f1fa';
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + height / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + width - 6, y + height / 2 + 4);
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `T-${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function panel(ctx, x, y, width, height, title) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.72)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(140, 180, 215, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);
  if (title) {
    ctx.fillStyle = '#8fd0ff';
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 17);
  }
}

/** The top bar: fuel, hull, credits, samples, data, survey and the clock. */
export function drawHud(ctx, game) {
  const width = VIEW.width;
  ctx.fillStyle = 'rgba(3, 8, 16, 0.82)';
  ctx.fillRect(0, 0, width, 52);
  ctx.fillStyle = 'rgba(140, 180, 215, 0.4)';
  ctx.fillRect(0, 52, width, 1);
  bar(ctx, 12, 10, 190, 20, game.fuel / 100, game.fuel < 25 ? '#e05a4e' : '#3fae6a', 'FUEL', `${Math.round(game.fuel)}`);
  bar(ctx, 12, 32, 190, 16, game.hull / 100, game.hull < 30 ? '#e05a4e' : '#5aa9e0', 'HULL', `${Math.round(game.hull)}`);
  ctx.fillStyle = '#e8f1fa';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`CR ${game.credits}`, 216, 24);
  ctx.fillText(`SAMPLES ${game.samples}`, 216, 44);
  const totals = primaryTotals(game);
  ctx.fillText(`DATA ${game.data}`, 340, 24);
  ctx.fillText(`SURVEY ${surveyPercent(game)}%  ${totals.done}/${totals.total}`, 340, 44);
  if (game.artifacts > 0) {
    ctx.fillStyle = '#cbb8ff';
    ctx.fillText(`ARTIFACTS ${game.artifacts}`, 520, 24);
  }
  ctx.fillStyle = game.timeLeft < 60 ? '#ff8a7a' : '#ffd76a';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(formatClock(game.timeLeft), width - 14, 32);
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('MISSION CLOCK', width - 14, 48);

  // Objective line under the bar.
  ctx.fillStyle = 'rgba(3, 8, 16, 0.6)';
  ctx.fillRect(12, 60, 560, 24);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`OBJECTIVE — ${currentObjective(game)}`, 22, 76);

  // Flare warning.
  const flare = game.world.flare;
  if (flare.state === 'warn') {
    ctx.fillStyle = 'rgba(224, 90, 78, 0.85)';
    ctx.fillRect(width / 2 - 190, 60, 380, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!! SOLAR FLARE INCOMING — GET CLEAR OF THE SUN !!', width / 2, 76);
  } else if (flare.state === 'active') {
    ctx.fillStyle = 'rgba(224, 90, 78, 0.6)';
    ctx.fillRect(width / 2 - 150, 60, 300, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SOLAR FLARE — RADIATION NEAR THE SUN', width / 2, 76);
  }

  // Discovery banner.
  if (game.banner && game.world.elapsed < game.bannerUntil) {
    ctx.fillStyle = 'rgba(20, 40, 70, 0.88)';
    const textWidth = ctx.measureText(game.banner).width;
    ctx.fillRect(width / 2 - textWidth / 2 - 16, 96, textWidth + 32, 28);
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
    ctx.strokeRect(width / 2 - textWidth / 2 - 16.5, 96.5, textWidth + 32, 28);
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, width / 2, 114);
  }

  drawLog(ctx, game);
  drawMinimap(ctx, game);
  drawTargetPanel(ctx, game);
  drawHints(ctx, game);
}

/** The last discoveries, newest on top, bottom-left. */
function drawLog(ctx, game) {
  const entries = game.log.slice(-5);
  const height = 26 + entries.length * 18;
  panel(ctx, 12, VIEW.height - height - 40, 470, height, 'DISCOVERY LOG');
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  entries.forEach((entry, index) => {
    const y = VIEW.height - height - 40 + 22 + index * 18;
    ctx.fillStyle = entry.kind === 'artifact' ? '#cbb8ff' : entry.kind === 'find' ? '#ffd76a' : entry.kind === 'trade' ? '#7ddc8a' : '#c3d5e8';
    ctx.fillText(entry.text.slice(0, 62), 22, y + 8);
  });
}

/** The chart: the whole Reach shrunk to a corner, with the skiff on it. */
function drawMinimap(ctx, game) {
  const size = 150;
  const x = VIEW.width - size - 12;
  const y = VIEW.height - size - 12;
  panel(ctx, x, y, size, size, 'CHART');
  const scale = (size - 16) / WORLD.width;
  const toMap = (wx, wy) => ({ x: x + 8 + wx * scale, y: y + 20 + wy * scale });
  const sun = toMap(WORLD.starX, WORLD.starY);
  ctx.fillStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const body of game.world.bodies) {
    const at = toMap(body.x, body.y);
    ctx.fillStyle = body.kind === 'station' ? '#ffd76a' : '#8fd0ff';
    ctx.beginPath();
    ctx.arc(at.x, at.y, body.kind === 'station' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const anomaly of game.world.anomalies) {
    const at = toMap(anomaly.x, anomaly.y);
    ctx.fillStyle = anomaly.discovered ? '#cbb8ff' : '#ffd76a';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', at.x, at.y - 4);
  }
  if (game.world.hiddenCache.revealed && !game.world.hiddenCache.surveyed) {
    const at = toMap(game.world.hiddenCache.x, game.world.hiddenCache.y);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(at.x - 3, at.y - 3, 6, 6);
  }
  const ship = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 6, 0, Math.PI * 2);
  ctx.stroke();
  if (game.ship.waypoint) {
    const at = toMap(game.ship.waypoint.x, game.ship.waypoint.y);
    ctx.strokeStyle = '#7dd4ff';
    ctx.beginPath();
    ctx.arc(at.x, at.y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** What the nearest landmark offers, and the keys that use it. */
function drawTargetPanel(ctx, game) {
  const { landmark, distance } = nearestLandmark(game.world, game.ship.x, game.ship.y);
  if (!landmark || distance > 700) return;
  const x = VIEW.width - 12 - 300;
  const y = 60;
  panel(ctx, x, y, 300, 64, 'NEAREST — ' + (landmark.name ?? landmark.label).toUpperCase());
  ctx.fillStyle = '#c3d5e8';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${landmark.blurb ?? ''}`.slice(0, 36), x + 10, y + 34);
  const speed = Math.hypot(game.ship.vx, game.ship.vy);
  if (distance < 78 && speed < 70) {
    ctx.fillStyle = '#7ddc8a';
    ctx.fillText('[F] LAND / SURVEY', x + 10, y + 52);
  } else {
    ctx.fillStyle = '#8fd0ff';
    ctx.fillText(`${Math.round(distance)}m away — slow below 70 to land`, x + 10, y + 52);
  }
}

/** Controls, bottom-centre, small so the log and chart keep their corners. */
function drawHints(ctx, game) {
  ctx.fillStyle = 'rgba(3, 8, 16, 0.6)';
  ctx.fillRect(VIEW.width / 2 - 260, VIEW.height - 26, 520, 20);
  ctx.fillStyle = '#9db8d0';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('W thrust · A/D turn · S brake · SHIFT boost · E scan · F land · CLICK set course · P pause · M mute', VIEW.width / 2, VIEW.height - 12);
}

/** Arrows at the screen edge pointing at off-screen objectives. */
export function drawOffscreenMarkers(ctx, game, camera) {
  const targets = [];
  for (const entry of game.world.bodies) {
    if (entry.sites.some((site) => site.primary && !site.surveyed && site.revealed)) targets.push({ x: entry.x, y: entry.y, label: entry.name, color: '#ffd76a' });
  }
  for (const anomaly of game.world.anomalies) {
    if (anomaly.discovered && !anomaly.site.surveyed) targets.push({ x: anomaly.x, y: anomaly.y, label: anomaly.name, color: '#cbb8ff' });
  }
  if (game.world.hiddenCache.revealed && !game.world.hiddenCache.surveyed) {
    targets.push({ x: game.world.hiddenCache.x, y: game.world.hiddenCache.y, label: 'Cache', color: '#ffd76a' });
  }
  for (const target of targets) {
    const sx = target.x - camera.x;
    const sy = target.y - camera.y;
    if (sx > 20 && sx < VIEW.width - 20 && sy > 70 && sy < VIEW.height - 20) continue;
    const cx = Math.max(55, Math.min(VIEW.width - 55, sx));
    const cy = Math.max(130, Math.min(VIEW.height - 30, sy));
    const angle = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = target.color;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(target.label.toUpperCase(), cx, cy + 22);
  }
}

function screenShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, 220);
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(subtitle, VIEW.width / 2, 252);
}

export function drawTitle(ctx, game) {
  screenShell(ctx, "VELA'S REACH", 'A DEEP SURVEY OF THE KETHRA REACH  ·  SSV KESTREL');
  ctx.fillStyle = '#c3d5e8';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'center';
  const lines = [
    'The Reach has never been charted. Eight worlds, one wreck,',
    'and something old past the far edge — and eight minutes on',
    'the mission clock to survey them all.',
    '',
    'Fuel is the route. Every burn spends it; Lantern Gate sells',
    'it back, and Brumal’s ice melts into it. Scan to reveal sites,',
    'land on them to survey, and mind the sun’s temper.',
  ];
  lines.forEach((line, index) => ctx.fillText(line, VIEW.width / 2, 300 + index * 24));
  ctx.fillStyle = '#e8f1fa';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('W / ↑ thrust      A D turn      S brake      SHIFT boost', VIEW.width / 2, 470);
  ctx.fillText('E scan      F land & survey      CLICK set a course      P pause', VIEW.width / 2, 496);
  if (game.best > 0) {
    ctx.fillStyle = '#7ddc8a';
    ctx.fillText(`BEST SURVEY SO FAR: ${game.best}%`, VIEW.width / 2, 534);
  }
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW.width / 2, 590);
  }
  ctx.fillStyle = '#7d93a8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Survey 100% of the primary sites before the clock runs out. Artifacts buy you time.', VIEW.width / 2, 640);
}

export function drawPaused(ctx) {
  screenShell(ctx, 'PAUSED', 'THE REACH WAITS');
  ctx.fillStyle = '#c3d5e8';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press P or ESC to keep flying.', VIEW.width / 2, 320);
}

export function drawEnd(ctx, game) {
  const outcome = game.outcome ?? { kind: 'timeout', title: 'WINDOW CLOSED', line: '' };
  const rank = missionRank(game);
  const totals = primaryTotals(game);
  screenShell(ctx, outcome.title, outcome.line);
  ctx.fillStyle = rank.letter === 'S' ? '#ffd76a' : '#8fd0ff';
  ctx.font = `700 72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`RANK ${rank.letter}`, VIEW.width / 2, 350);
  ctx.fillStyle = '#c3d5e8';
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(rank.title, VIEW.width / 2, 382);
  const rows = [
    ['Survey', `${surveyPercent(game)}%  (${totals.done}/${totals.total} primary sites)`],
    ['Survey data', `${game.data}`],
    ['Samples held', `${game.samples}`],
    ['Artifacts', `${game.artifacts}`],
    ['Scans fired', `${game.stats.scans}`],
    ['Landings', `${game.stats.landings}`],
    ['Fuel left', `${Math.round(game.fuel)}`],
    ['Hull left', `${Math.round(game.hull)}`],
    ['Time left', formatClock(game.timeLeft)],
  ];
  ctx.font = `14px ${FONT}`;
  rows.forEach((row, index) => {
    const y = 430 + index * 26;
    ctx.fillStyle = '#8fd0ff';
    ctx.textAlign = 'right';
    ctx.fillText(row[0], VIEW.width / 2 - 20, y);
    ctx.fillStyle = '#e8f1fa';
    ctx.textAlign = 'left';
    ctx.fillText(row[1], VIEW.width / 2 + 20, y);
  });
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— PRESS R OR CLICK TO FLY AGAIN —', VIEW.width / 2, 700);
  }
}

/** The dock panel at Lantern Gate: buy fuel, sell samples, repair hull. */
export function drawDockPanel(ctx, game) {
  if (!game.nearStation || game.screen !== 'play') return;
  const x = 12;
  const y = 92;
  panel(ctx, x, y, 300, 86, 'LANTERN GATE — DOCKED SERVICES');
  ctx.fillStyle = '#c3d5e8';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  const fuelCost = Math.ceil(Math.min(40, 100 - game.fuel) * MISSION.fuelPricePerUnit);
  ctx.fillText(`[1] Buy 40 fuel — ${fuelCost} CR`, x + 10, y + 36);
  ctx.fillText(`[2] Sell ${game.samples} samples — ${game.samples * MISSION.sampleSellPrice} CR`, x + 10, y + 54);
  const repairCost = Math.ceil((100 - game.hull) * 0.4);
  ctx.fillText(`[3] Repair hull — ${repairCost} CR`, x + 10, y + 72);
}
