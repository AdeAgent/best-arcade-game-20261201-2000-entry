// Emberlight — the snuffers: dark wisps that hunt the firefly. Each one
// steers toward the player with a wobble, so its path stays readable and a
// near miss is the player's own doing, never a surprise from off-screen.

import { SNUFFER, VIEW } from './config.js';

/** How many wisps hunt on a wave (1 on wave 1, one more each wave, at most 6). */
export function snufferCountForWave(wave) {
  return Math.min(SNUFFER.maxCount, SNUFFER.baseCount + (wave - 1) * SNUFFER.perWaveCount);
}

/** How fast a wisp moves on a wave (92 px/s on wave 1, +13 each wave, at most 225). */
export function snufferSpeedForWave(wave) {
  return Math.min(SNUFFER.maxSpeed, SNUFFER.baseSpeed + (wave - 1) * SNUFFER.perWave);
}

/** Spawn a wave's wisps at the arena edges, far from the firefly's spawn. */
export function spawnSnuffers(random, wave) {
  const count = snufferCountForWave(wave);
  const speed = snufferSpeedForWave(wave);
  const wisps = [];
  for (let i = 0; i < count; i += 1) {
    const edge = i % 4;
    let x;
    let y;
    if (edge === 0) { x = random.range(60, VIEW.width - 60); y = SNUFFER.spawnMargin; } else if (edge === 1) { x = random.range(60, VIEW.width - 60); y = VIEW.height - SNUFFER.spawnMargin; } else if (edge === 2) { x = SNUFFER.spawnMargin; y = random.range(100, VIEW.height - 60); } else { x = VIEW.width - SNUFFER.spawnMargin; y = random.range(100, VIEW.height - 60); }
    wisps.push({
      x, y, speed,
      wobble: random.range(0, Math.PI * 2),
      wobbleSpeed: random.range(1.4, 2.6),
      nearMissReady: true, // may pay CLOSE! points once, then again after leaving range
      trail: [],
    });
  }
  return wisps;
}

/**
 * Steer every wisp one step toward the player. Returns nothing; the wisp
 * positions and trails are updated in place. A wisp never leaves the garden.
 */
export function steerSnuffers(wisps, playerX, playerY, step, time) {
  for (let i = 0; i < wisps.length; i += 1) {
    const wisp = wisps[i];
    const dx = playerX - wisp.x;
    const dy = playerY - wisp.y;
    const distance = Math.hypot(dx, dy) || 1;
    // A sideways wobble keeps the chase from being a straight laser line.
    const wobble = Math.sin(time * wisp.wobbleSpeed + wisp.wobble) * 0.45;
    const nx = dx / distance;
    const ny = dy / distance;
    const mx = nx - ny * wobble;
    const my = ny + nx * wobble;
    const mLen = Math.hypot(mx, my) || 1;
    wisp.x += (mx / mLen) * wisp.speed * step;
    wisp.y += (my / mLen) * wisp.speed * step;
    wisp.x = Math.max(20, Math.min(VIEW.width - 20, wisp.x));
    wisp.y = Math.max(76, Math.min(VIEW.height - 20, wisp.y));
    wisp.trail.push({ x: wisp.x, y: wisp.y });
    if (wisp.trail.length > 10) wisp.trail.shift();
  }
}

/** Index of the first wisp touching the player, or -1 when none does. */
export function touchingSnuffer(wisps, playerX, playerY) {
  for (let i = 0; i < wisps.length; i += 1) {
    const dx = wisps[i].x - playerX;
    const dy = wisps[i].y - playerY;
    if (dx * dx + dy * dy < SNUFFER.touchDistance * SNUFFER.touchDistance) return i;
  }
  return -1;
}

/**
 * Near misses: a wisp inside near-miss range that is not touching pays once
 * (its flag clears until it drifts away again). Returns the points earned.
 */
export function nearMissPoints(wisps, playerX, playerY) {
  let points = 0;
  for (let i = 0; i < wisps.length; i += 1) {
    const wisp = wisps[i];
    const dx = wisp.x - playerX;
    const dy = wisp.y - playerY;
    const distance = Math.hypot(dx, dy);
    if (distance < SNUFFER.nearMissDistance && distance >= SNUFFER.touchDistance) {
      if (wisp.nearMissReady) {
        wisp.nearMissReady = false;
        points += SNUFFER.nearMissPoints;
      }
    } else if (distance >= SNUFFER.nearMissDistance + 40) {
      wisp.nearMissReady = true;
    }
  }
  return points;
}
