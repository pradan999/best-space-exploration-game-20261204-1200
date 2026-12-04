// The view of the Reach: starfield, nebula, sun, worlds, the skiff and everything
// that moves. All art is drawn in code — no image files — so the game stays one
// self-contained canvas.
import { WORLD } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = layer === 0 ? 260 : layer === 1 ? 160 : 90;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * WORLD.width,
        y: Math.random() * WORLD.height,
        layer,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }
  const nebulae = [
    { x: 1400, y: 1200, r: 900, color: 'rgba(88, 60, 160, 0.20)' },
    { x: 4800, y: 4200, r: 1100, color: 'rgba(20, 90, 120, 0.18)' },
    { x: 5200, y: 1500, r: 800, color: 'rgba(160, 60, 90, 0.14)' },
    { x: 1100, y: 5000, r: 950, color: 'rgba(40, 110, 70, 0.13)' },
  ];

  function drawBackground(camera, time) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const nebula of nebulae) {
      const sx = nebula.x - camera.x;
      const sy = nebula.y - camera.y;
      if (sx < -nebula.r || sx > canvas.width + nebula.r || sy < -nebula.r || sy > canvas.height + nebula.r) continue;
      const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.r);
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(sx - nebula.r, sy - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    for (const star of stars) {
      const parallax = 0.25 + star.layer * 0.25;
      const sx = star.x * parallax - camera.x * parallax;
      const sy = star.y * parallax - camera.y * parallax;
      const wrappedX = ((sx % (WORLD.width * parallax)) + WORLD.width * parallax) % (WORLD.width * parallax);
      const wrappedY = ((sy % (WORLD.height * parallax)) + WORLD.height * parallax) % (WORLD.height * parallax);
      if (wrappedX < -4 || wrappedX > canvas.width + 4 || wrappedY < -4 || wrappedY > canvas.height + 4) continue;
      const alpha = 0.45 + 0.4 * Math.sin(time * 1.4 + star.twinkle);
      ctx.fillStyle = `rgba(235, 240, 255, ${alpha.toFixed(3)})`;
      ctx.fillRect(wrappedX, wrappedY, star.size, star.size);
    }
  }

  function drawStar(camera) {
    const sx = WORLD.starX - camera.x;
    const sy = WORLD.starY - camera.y;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, WORLD.starRadius * 3.2);
    glow.addColorStop(0, 'rgba(255, 226, 150, 0.6)');
    glow.addColorStop(0.35, 'rgba(255, 180, 70, 0.25)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - WORLD.starRadius * 3.2, sy - WORLD.starRadius * 3.2, WORLD.starRadius * 6.4, WORLD.starRadius * 6.4);
    const body = ctx.createRadialGradient(sx - 40, sy - 40, 10, sx, sy, WORLD.starRadius);
    body.addColorStop(0, '#fffbe8');
    body.addColorStop(0.5, '#ffe9a8');
    body.addColorStop(1, '#ffb03a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, WORLD.starRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBody(body, camera, time) {
    const sx = body.x - camera.x;
    const sy = body.y - camera.y;
    if (sx < -body.r - 200 || sx > canvas.width + body.r + 200 || sy < -body.r - 200 || sy > canvas.height + body.r + 200) return;
    const [main, dark, light] = body.palette;
    const gradient = ctx.createRadialGradient(sx - body.r * 0.35, sy - body.r * 0.4, body.r * 0.1, sx, sy, body.r);
    gradient.addColorStop(0, light);
    gradient.addColorStop(0.55, main);
    gradient.addColorStop(1, dark);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(sx, sy, body.r, 0, Math.PI * 2);
    ctx.fill();
    // Surface character per kind, drawn from the body's own seed angle.
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, body.r, 0, Math.PI * 2);
    ctx.clip();
    if (body.kind === 'gas') {
      for (let band = -3; band <= 3; band += 1) {
        ctx.fillStyle = band % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(sx - body.r, sy + band * body.r * 0.28 - body.r * 0.1, body.r * 2, body.r * 0.2);
      }
      ctx.fillStyle = 'rgba(255,120,60,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx + body.r * 0.3, sy + body.r * 0.35, body.r * 0.34, body.r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (body.kind === 'ember') {
      ctx.strokeStyle = 'rgba(255, 190, 80, 0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * body.r * 0.2, sy + Math.sin(a) * body.r * 0.2);
        ctx.lineTo(sx + Math.cos(a + 0.7) * body.r * 0.7, sy + Math.sin(a + 0.7) * body.r * 0.7);
        ctx.stroke();
      }
    } else if (body.kind === 'ice' || body.kind === 'dead') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 7; i += 1) {
        const a = i * 1.7 + body.orbitAngle;
        const d = body.r * (0.25 + ((i * 37) % 60) / 100);
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, body.r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body.kind === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(sx - body.r * 0.25, sy - body.r * 0.3, body.r * 0.5, body.r * 0.16, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx + body.r * 0.3, sy + body.r * 0.25, body.r * 0.4, body.r * 0.13, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (body.kind === 'jungle') {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let i = 0; i < 9; i += 1) {
        const a = i * 2.1;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * body.r * 0.55, sy + Math.sin(a) * body.r * 0.55, body.r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Night side: the far side of the sun falls dark.
    const toSun = Math.atan2(WORLD.starY - body.y, WORLD.starX - body.x);
    ctx.fillStyle = 'rgba(2,4,10,0.30)';
    ctx.beginPath();
    ctx.arc(sx, sy, body.r, toSun + Math.PI / 2, toSun + (Math.PI * 3) / 2);
    ctx.fill();
    ctx.restore();
    if (body.kind === 'gas') {
      ctx.strokeStyle = 'rgba(232, 192, 122, 0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, body.r * 1.45, body.r * 0.34, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (body.kind === 'station') {
      // Lantern Gate: a ring that turns, and docking lights.
      ctx.strokeStyle = '#e8b34b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, body.r + 14, time * 0.4, time * 0.4 + Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      for (let i = 0; i < 6; i += 1) {
        const a = time * 0.4 + (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * (body.r + 14), sy + Math.sin(a) * (body.r + 14), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Name tag, and how many of its sites are charted.
    const done = body.sites.filter((site) => site.surveyed).length;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(220, 232, 245, 0.92)';
    ctx.fillText(body.name.toUpperCase(), sx, sy - body.r - 28);
    if (body.sites.length > 0) {
      ctx.fillStyle = done === body.sites.length ? '#7ddc8a' : 'rgba(160, 190, 220, 0.85)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`${done}/${body.sites.length} surveyed`, sx, sy - body.r - 12);
    }
    // Unrevealed-site hint: a faint "?" where a scan has not looked yet.
    const hidden = body.sites.filter((site) => !site.revealed && !site.surveyed).length;
    if (hidden > 0) {
      ctx.fillStyle = 'rgba(255, 215, 106, 0.9)';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillText('?', sx + body.r * 0.7, sy - body.r * 0.7);
    }
  }

  function drawAnomaly(anomaly, camera, time) {
    const sx = anomaly.x - camera.x;
    const sy = anomaly.y - camera.y;
    if (sx < -80 || sx > canvas.width + 80 || sy < -80 || sy > canvas.height + 80) return;
    const pulse = 0.6 + 0.4 * Math.sin(time * 2 + anomaly.x);
    if (anomaly.kind === 'artifact') {
      ctx.strokeStyle = `rgba(190, 160, 255, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, anomaly.r + 12 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#cbb8ff';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(0.5);
      ctx.fillRect(-7, -22, 14, 44);
      ctx.restore();
    } else {
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(sx, sy, anomaly.r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 232, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, anomaly.r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = anomaly.discovered ? 'rgba(220, 232, 245, 0.92)' : 'rgba(255, 215, 106, 0.9)';
    ctx.fillText(anomaly.discovered ? anomaly.name.toUpperCase() : '? ANOMALY', sx, sy - anomaly.r - 14);
  }

  function drawShip(ship, camera) {
    const sx = ship.x - camera.x;
    const sy = ship.y - camera.y;
    // Engine flame and trail.
    if (ship.thrusting) {
      const flame = 16 + Math.random() * 10 + (ship.boosting ? 10 : 0);
      const bx = sx - Math.cos(ship.angle) * 16;
      const by = sy - Math.sin(ship.angle) * 16;
      const gradient = ctx.createRadialGradient(bx, by, 0, bx - Math.cos(ship.angle) * flame, by - Math.sin(ship.angle) * flame, flame);
      gradient.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
      gradient.addColorStop(0.5, 'rgba(255, 140, 50, 0.6)');
      gradient.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(bx - Math.cos(ship.angle) * flame * 0.5, by - Math.sin(ship.angle) * flame * 0.5, flame * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const dot of ship.trail) {
      const alpha = Math.max(0, dot.life * 1.4);
      ctx.fillStyle = `rgba(255, 170, 80, ${alpha.toFixed(2)})`;
      ctx.fillRect(dot.x - camera.x - 1.5, dot.y - camera.y - 1.5, 3, 3);
    }
    // The Kestrel: a dart hull, swept solar wings and a survey dish, drawn a
    // touch large so the silhouette reads at a glance.
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle);
    ctx.scale(1.3, 1.3);
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b6cb0';
    ctx.fillRect(-14, -16, 12, 5);
    ctx.fillRect(-14, 11, 12, 5);
    ctx.fillStyle = '#7dd4ff';
    ctx.beginPath();
    ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8d4e0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-2, -12);
    ctx.stroke();
    ctx.restore();
    // Waypoint marker.
    if (ship.waypoint) {
      ctx.strokeStyle = 'rgba(125, 212, 255, 0.9)';
      ctx.lineWidth = 2;
      const wx = ship.waypoint.x - camera.x;
      const wy = ship.waypoint.y - camera.y;
      ctx.beginPath();
      ctx.arc(wx, wy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx - 15, wy);
      ctx.lineTo(wx - 6, wy);
      ctx.moveTo(wx + 6, wy);
      ctx.lineTo(wx + 15, wy);
      ctx.moveTo(wx, wy - 15);
      ctx.lineTo(wx, wy - 6);
      ctx.moveTo(wx, wy + 6);
      ctx.lineTo(wx, wy + 15);
      ctx.stroke();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(125, 212, 255, 0.4)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawScanPulse(scan, camera) {
    if (!scan) return;
    const sx = scan.x - camera.x;
    const sy = scan.y - camera.y;
    const alpha = Math.max(0, 0.85 - scan.age * 0.35);
    ctx.strokeStyle = `rgba(125, 220, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, scan.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(125, 220, 255, ${(alpha * 0.4).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0, scan.radius - 26), 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawParticles(particles, camera) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x - camera.x - p.size / 2, p.y - camera.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawAsteroids(asteroids, camera) {
    ctx.fillStyle = '#8d8578';
    for (const rock of asteroids) {
      const sx = rock.x - camera.x;
      const sy = rock.y - camera.y;
      if (sx < -30 || sx > canvas.width + 30 || sy < -30 || sy > canvas.height + 30) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, rock.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(sx - rock.r * 0.3, sy - rock.r * 0.3, rock.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8d8578';
    }
  }

  /** Paint the world for one frame; HUD and screens are drawn elsewhere. */
  function drawWorld(game, camera, time) {
    drawBackground(camera, time);
    drawStar(camera);
    drawAsteroids(game.world.asteroids, camera);
    for (const body of game.world.bodies) drawBody(body, camera, time);
    for (const anomaly of game.world.anomalies) {
      // The comet is drawn at its live position below, not at its fixed chart mark.
      if (anomaly.kind === 'comet') continue;
      drawAnomaly(anomaly, camera, time);
    }
    if (game.world.comet.active) {
      const comet = game.world.comet;
      const sx = comet.x - camera.x;
      const sy = comet.y - camera.y;
      const tail = ctx.createLinearGradient(sx, sy, sx - comet.vx * 4, sy - comet.vy * 4);
      tail.addColorStop(0, 'rgba(207, 232, 255, 0.7)');
      tail.addColorStop(1, 'rgba(207, 232, 255, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - comet.vx * 4, sy - comet.vy * 4);
      ctx.stroke();
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 232, 245, 0.92)';
      ctx.font = '600 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COMET ILYA', sx, sy - 18);
    }
    if (game.world.hiddenCache.revealed && !game.world.hiddenCache.surveyed) {
      const cache = game.world.hiddenCache;
      const sx = cache.x - camera.x;
      const sy = cache.y - camera.y;
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 12, sy - 12, 24, 24);
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CACHE', sx, sy - 20);
    }
    drawParticles(game.particles, camera);
    drawScanPulse(game.scan, camera);
    drawShip(game.ship, camera);
  }

  return { drawWorld, ctx };
}
