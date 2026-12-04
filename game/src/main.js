// Boot and the one loop: input every frame, the world in fixed 1/60 s steps,
// and the renderer painting what is there. Screens: title, play, paused, over.
//
// ?seed=N fixes the Reach. ?shot=title|orbit|survey|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, VIEW, WORLD } from './config.js';
import { createGame, restartMission, checkMissionEnd, endMission, addLog, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { stepWorldDynamics } from './world.js';
import { stepShip, EVENT_BOUNCE, EVENT_ROCK_HIT, EVENT_HEAT, EVENT_FLARE_HIT } from './ship.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, ACTION_LAND, ACTION_RESTART, ACTION_MUTE } from './input.js';
import { fireScan, stepScan, tryLand, refuelAtStation, sellSamples, repairHull, stepParticles } from './scan.js';
import { createRenderer } from './render.js';
import { drawHud, drawOffscreenMarkers, drawTitle, drawPaused, drawEnd, drawDockPanel } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let game = createGame(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
const camera = { x: 0, y: 0 };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

game.best = readBest();

function updateCamera() {
  const targetX = game.ship.x - VIEW.width / 2;
  const targetY = game.ship.y - VIEW.height / 2;
  camera.x += (targetX - camera.x) * 0.12;
  camera.y += (targetY - camera.y) * 0.12;
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, camera.x));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, camera.y));
}

function toWorld(screenX, screenY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  return { x: camera.x + screenX * scaleX, y: camera.y + screenY * scaleY };
}

const input = createInput(canvas, toWorld);

function announce(message) {
  status.textContent = message;
}

function startGame() {
  game.screen = SCREEN_PLAY;
  input.takeClick();
  audio.unlock();
  audio.click();
  announce('Flying. Survey the Reach before the clock runs out.');
}

function finishMission(outcome) {
  endMission(game, outcome);
  audio.stopThrust();
  if (outcome.kind === 'complete') audio.artifact();
  else audio.alarm();
  if (game.best > readBest()) saveBest(game.best);
  announce(`${outcome.title}. Survey ${game.data} data. Press R to fly again.`);
}

let lastHeatLog = -10;
let lastFlareState = 'idle';

function stepPlay(dt) {
  const helm = input.helm();
  const events = stepShip(game, helm, dt);
  stepWorldDynamics(game.world, dt);
  stepScan(game, dt);
  stepParticles(game, dt);
  game.timeLeft -= dt;
  const gate = game.world.bodies.find((body) => body.id === 'lantern');
  game.nearStation = Math.hypot(game.ship.x - gate.x, game.ship.y - gate.y) < gate.r + 120;
  game.stats.distance += Math.hypot(game.ship.vx * dt, game.ship.vy * dt);

  if (events & EVENT_ROCK_HIT) {
    audio.hit();
    addLog(game, 'Asteroid strike! Hull damaged.', 'info');
  } else if (events & EVENT_BOUNCE) {
    audio.hit();
  }
  if ((events & EVENT_HEAT) && game.world.elapsed - lastHeatLog > 4) {
    lastHeatLog = game.world.elapsed;
    addLog(game, 'Warning: hull temperature rising near Kethra.', 'info');
  }
  if (game.world.flare.state === 'warn' && lastFlareState !== 'warn') {
    audio.alarm();
    addLog(game, 'SOLAR FLARE WARNING — clear the sun.', 'info');
  }
  lastFlareState = game.world.flare.state;

  if (game.ship.thrusting) audio.startThrust();
  else audio.stopThrust();

  const outcome = checkMissionEnd(game);
  if (outcome) finishMission(outcome);
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    addLog(game, muted ? 'Sound muted.' : 'Sound on.', 'info');
  }
  if (game.screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) startGame();
    return;
  }
  if (game.screen === SCREEN_OVER) {
    if (actions & (ACTION_RESTART | ACTION_CONFIRM)) {
      game = restartMission(game);
      game.best = readBest();
      startGame();
    }
    return;
  }
  if (game.screen === SCREEN_PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      game.screen = SCREEN_PLAY;
      announce('Flying.');
    }
    return;
  }
  if (actions & ACTION_PAUSE) {
    game.screen = SCREEN_PAUSED;
    audio.stopThrust();
    announce('Paused.');
    return;
  }
  if (actions & ACTION_SCAN) {
    if (fireScan(game)) audio.scan();
  }
  if (actions & ACTION_LAND) {
    const result = tryLand(game);
    if (result.ok) {
      audio.land();
      if (result.site && result.site.kind === 'artifact') audio.artifact();
      else if (result.site) audio.discover();
    } else if (result.text) {
      addLog(game, result.text, 'info');
    }
  }
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    audio.click();
    game.ship.waypoint = { x: click.x, y: click.y };
  }
}

// Docked services on keys 1/2/3 while sitting at Lantern Gate.
window.addEventListener('keydown', (event) => {
  if (game.screen !== SCREEN_PLAY || !game.nearStation) return;
  if (event.key === '1') {
    const result = refuelAtStation(game, 40);
    if (result.ok) audio.coin();
    addLog(game, result.text, 'trade');
  } else if (event.key === '2') {
    const result = sellSamples(game);
    if (result.ok) audio.coin();
    addLog(game, result.text, 'trade');
  } else if (event.key === '3') {
    const result = repairHull(game);
    if (result.ok) audio.coin();
    addLog(game, result.text, 'trade');
  }
});

function snapCameraToShip() {
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, game.ship.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, game.ship.y - VIEW.height / 2));
}

function runShot(name) {
  const screen = stageShot(name, game);
  if (name === 'title') {
    // Frame the sun and Lantern Gate together behind the title.
    const gate = game.world.bodies.find((body) => body.id === 'lantern');
    const midX = (WORLD.starX + gate.x) / 2;
    const midY = (WORLD.starY + gate.y) / 2;
    camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, midX - VIEW.width / 2));
    camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, midY - VIEW.height / 2));
  } else {
    snapCameraToShip();
  }
  let painted = 0;
  function paint() {
    const ctx = renderer.ctx;
    ctx.save();
    ctx.scale(canvas.width / VIEW.width, canvas.height / VIEW.height);
    renderer.drawWorld(game, camera, game.world.elapsed);
    if (screen === SCREEN_PLAY) {
      drawOffscreenMarkers(ctx, game, camera);
      drawHud(ctx, game);
      drawDockPanel(ctx, game);
    } else if (screen === SCREEN_TITLE) {
      drawTitle(ctx, game);
    } else if (screen === SCREEN_OVER) {
      drawEnd(ctx, game);
    }
    ctx.restore();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (game.screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        stepWorldDynamics(game.world, STEP);
        accumulator -= STEP;
      }
    } else if (game.screen === SCREEN_PLAY) {
      while (accumulator >= STEP && game.screen === SCREEN_PLAY) {
        stepPlay(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    updateCamera();
    const ctx = renderer.ctx;
    ctx.save();
    ctx.scale(canvas.width / VIEW.width, canvas.height / VIEW.height);
    renderer.drawWorld(game, camera, game.world.elapsed);
    if (game.screen === SCREEN_PLAY) {
      drawOffscreenMarkers(ctx, game, camera);
      drawHud(ctx, game);
      drawDockPanel(ctx, game);
    } else if (game.screen === SCREEN_TITLE) {
      drawTitle(ctx, game);
    } else if (game.screen === SCREEN_PAUSED) {
      drawHud(ctx, game);
      drawPaused(ctx);
    } else if (game.screen === SCREEN_OVER) {
      drawEnd(ctx, game);
    }
    ctx.restore();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      audio.stopThrust();
      announce('Paused.');
    }
  });

  // The canvas fills the window; clicks on the title and end screens launch.
  canvas.addEventListener('pointerdown', () => {
    audio.unlock();
    if (game.screen === SCREEN_TITLE) startGame();
    else if (game.screen === SCREEN_OVER) {
      game = restartMission(game);
      game.best = readBest();
      startGame();
    }
  });

  announce("Vela's Reach. Press Enter or click to launch.");
  requestAnimationFrame(frame);
}

// For play-testing and screenshots: the live state, read-only from outside.
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message ?? event.error ?? 'unknown error'));
});
window.__vela = {
  get game() {
    return game;
  },
  get screen() {
    return game.screen;
  },
};

if (shot) runShot(shot);
else runGame();
