// Emberlight — the world: the pure rules, no DOM and no canvas, so the logic
// can be tested in plain Node. One step advances the firefly, the wisps, the
// wave timer and the chain, and reports what happened as event bits.

import { LIVES, PLAYER, STEP, VIEW, WAVE_TIME } from './config.js';
import { allLit, lightTouched, litCount, spawnLanterns } from './lanterns.js';
import { nearMissPoints, spawnSnuffers, steerSnuffers, touchingSnuffer } from './snuffers.js';
import { createPlayer, isInvulnerable, movePlayer, respawnPlayer } from './player.js';
import { addLight, addNearMiss, addWaveClear, createScore, tickScore } from './score.js';

export const EVENT_NONE = 0;
export const EVENT_LIT = 1; // a lantern caught light
export const EVENT_NEAR_MISS = 2; // a wisp passed close without touching
export const EVENT_HIT = 4; // a life was lost to a wisp
export const EVENT_TIMEOUT = 8; // the wave timer ran out and cost a life
export const EVENT_WAVE = 16; // every lantern burns: the wave is cleared
export const EVENT_OVER = 32; // the last life is gone: game over

/** A fresh world for a wave: lanterns laid out, wisps at the edges, timer full. */
export function createWorld(random) {
  const world = {
    random,
    player: createPlayer(),
    score: createScore(),
    lanterns: [],
    snuffers: [],
    lives: LIVES,
    wave: 1,
    waveTimeLeft: WAVE_TIME,
    time: 0,
    over: false,
    banner: null, // {text, sub, life, maxLife} shown over the playfield
    lastDeathReason: '',
    wavesCleared: 0,
  };
  startWave(world);
  return world;
}

/** Lay out a wave's lanterns and wisps and refill its timer. */
export function startWave(world) {
  world.lanterns = spawnLanterns(world.random, world.wave);
  world.snuffers = spawnSnuffers(world.random, world.wave);
  world.waveTimeLeft = WAVE_TIME;
}

/** Back to wave 1 with everything fresh, for an instant restart. */
export function resetWorld(world) {
  world.player = createPlayer();
  world.score = createScore();
  world.lives = LIVES;
  world.wave = 1;
  world.time = 0;
  world.over = false;
  world.banner = null;
  world.lastDeathReason = '';
  world.wavesCleared = 0;
  startWave(world);
}

function showBanner(world, text, sub, life) {
  world.banner = { text, sub, life, maxLife: life };
}

/** Lose one life for `reason`; returns true when that was the last life. */
function loseLife(world, reason) {
  world.lives -= 1;
  world.lastDeathReason = reason;
  world.score.combo = 0;
  world.score.comboTimeLeft = 0;
  if (world.lives <= 0) {
    world.over = true;
    return true;
  }
  respawnPlayer(world.player);
  showBanner(world, reason, `${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left — fly careful`, 1.8);
  return false;
}

/**
 * Advance the world one fixed step. `input` is {moveX, moveY, dash,
 * dashTarget}; `attract` steps the garden gently for the title screen without
 * letting anything die. Returns the event bits for this step.
 */
export function stepWorld(world, input, step, attract) {
  if (world.over) return EVENT_NONE;
  world.time += step;
  let events = EVENT_NONE;
  tickScore(world.score, step);
  if (world.banner) {
    world.banner.life -= step;
    if (world.banner.life <= 0) world.banner = null;
  }

  if (attract) {
    // Title-screen drift: the firefly wanders a slow circle, lanterns flicker.
    const drift = world.time * 0.5;
    world.player.x = VIEW.width / 2 + Math.cos(drift) * 180;
    world.player.y = VIEW.height / 2 + Math.sin(drift * 1.3) * 90;
    world.player.wingPhase += step * 14;
    return EVENT_NONE;
  }

  // The wave timer is the night itself: when it runs out, a life goes with it.
  world.waveTimeLeft -= step;
  if (world.waveTimeLeft <= 0) {
    world.waveTimeLeft = WAVE_TIME;
    world.lanterns = spawnLanterns(world.random, world.wave);
    events |= EVENT_TIMEOUT;
    if (loseLife(world, 'Night fell — the wave timer ran out!')) return events | EVENT_OVER;
  }

  movePlayer(world.player, input.moveX, input.moveY, input.dash, input.dashTarget, step);
  steerSnuffers(world.snuffers, world.player.x, world.player.y, step, world.time);

  // Lighting: a touch lights a lantern; a dash through one lights it too.
  const lit = lightTouched(world.lanterns, world.player.x, world.player.y);
  if (lit > 0) {
    events |= EVENT_LIT;
    for (let i = 0; i < lit; i += 1) addLight(world.score, world.player.x, world.player.y);
    if (allLit(world.lanterns)) {
      events |= EVENT_WAVE;
      world.wavesCleared += 1;
      addWaveClear(world.score);
      showBanner(world, `WAVE ${world.wave} CLEAR!`, 'Every lantern burns — the night gets darker', 1.6);
      world.wave += 1;
      startWave(world);
    }
  }

  // Risk pays: a wisp that passes close without touching is worth points.
  if (!isInvulnerable(world.player)) {
    const near = nearMissPoints(world.snuffers, world.player.x, world.player.y);
    if (near > 0) {
      events |= EVENT_NEAR_MISS;
      addNearMiss(world.score, world.player.x, world.player.y);
    }
  }

  // A touch from a wisp snuffs a life — unless the firefly still blinks safe.
  if (!isInvulnerable(world.player) && touchingSnuffer(world.snuffers, world.player.x, world.player.y) >= 0) {
    events |= EVENT_HIT;
    if (loseLife(world, 'Snuffed by a wisp!')) return events | EVENT_OVER;
  }

  return events;
}

/** Seconds left on the wave timer, for the HUD bar (0..1). */
export function waveTimeFraction(world) {
  return Math.max(0, world.waveTimeLeft / WAVE_TIME);
}

/** How many lanterns burn right now, for the HUD. */
export function lanternsLitNow(world) {
  return litCount(world.lanterns);
}

export { STEP };
