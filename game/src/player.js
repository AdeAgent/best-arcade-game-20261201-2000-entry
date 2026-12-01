// Emberlight — the firefly: movement, the dash, and the short safety window
// after a hit. Movement is velocity in the pressed direction, so a keypress
// answers in the same frame; the dash is a burst in the current direction
// (or toward the mouse click) with a cooldown the HUD shows.

import { PLAYER, VIEW } from './config.js';

/** A fresh firefly at its spawn, wings full, dash ready. */
export function createPlayer() {
  return {
    x: PLAYER.spawnX,
    y: PLAYER.spawnY,
    vx: 0,
    vy: 0,
    dashX: 0,
    dashY: 0,
    dashTimeLeft: 0,
    dashCooldownLeft: 0,
    invulnerableLeft: 0,
    facing: -1, // -1 left, 1 right: which way the wings tilt
    wingPhase: 0,
    trail: [],
  };
}

/** Back to spawn after a hit, briefly untouchable so the next death is fair. */
export function respawnPlayer(player) {
  player.x = PLAYER.spawnX;
  player.y = PLAYER.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.dashTimeLeft = 0;
  player.dashCooldownLeft = 0;
  player.invulnerableLeft = PLAYER.invulnerableTime;
  player.trail.length = 0;
}

/**
 * Move the firefly one step. `moveX`/`moveY` is the held direction (-1..1 each,
 * already normalised by the caller). `dash` requests a dash; `dashTarget` is an
 * optional {x, y} the mouse asked to dash toward. Returns true when a dash fired.
 */
export function movePlayer(player, moveX, moveY, dash, dashTarget, step) {
  let fired = false;
  if (dash && player.dashCooldownLeft <= 0 && player.dashTimeLeft <= 0) {
    let dx = moveX;
    let dy = moveY;
    if (dashTarget) {
      dx = dashTarget.x - player.x;
      dy = dashTarget.y - player.y;
    }
    if (dx === 0 && dy === 0) { dx = 0; dy = -1; }
    const len = Math.hypot(dx, dy) || 1;
    player.dashX = dx / len;
    player.dashY = dy / len;
    player.dashTimeLeft = PLAYER.dashTime;
    player.dashCooldownLeft = PLAYER.dashCooldown;
    fired = true;
  }
  if (player.dashTimeLeft > 0) {
    player.dashTimeLeft -= step;
    player.vx = player.dashX * PLAYER.dashSpeed;
    player.vy = player.dashY * PLAYER.dashSpeed;
  } else {
    player.vx = moveX * PLAYER.speed;
    player.vy = moveY * PLAYER.speed;
  }
  player.x += player.vx * step;
  player.y += player.vy * step;
  // The garden walls hold: the firefly never leaves the playfield.
  player.x = Math.max(PLAYER.radius + 4, Math.min(VIEW.width - PLAYER.radius - 4, player.x));
  player.y = Math.max(76 + PLAYER.radius, Math.min(VIEW.height - PLAYER.radius - 4, player.y));
  if (moveX !== 0) player.facing = moveX > 0 ? 1 : -1;
  if (player.dashCooldownLeft > 0) player.dashCooldownLeft -= step;
  if (player.invulnerableLeft > 0) player.invulnerableLeft -= step;
  player.wingPhase += step * (player.dashTimeLeft > 0 ? 42 : 18);
  player.trail.push({ x: player.x, y: player.y });
  if (player.trail.length > 8) player.trail.shift();
  return fired;
}

/** True while the firefly blinks safe after a hit. */
export function isInvulnerable(player) {
  return player.invulnerableLeft > 0;
}

/** Dash readiness as a fraction (1 = ready now) for the HUD cooldown ring. */
export function dashReadyFraction(player) {
  if (player.dashCooldownLeft <= 0) return 1;
  return 1 - player.dashCooldownLeft / PLAYER.dashCooldown;
}
