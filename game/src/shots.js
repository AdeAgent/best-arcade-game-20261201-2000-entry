// Emberlight — the screenshot scenes behind ?shot=cover|dash|title|end.
// Each one plays the real rules forward from a fresh world for a fixed time,
// steered by a simple autopilot (chase the nearest unlit lantern, keep clear
// of wisps when it can), so the frame is what a short game really looks like
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_NEAR_MISS, EVENT_OVER, resetWorld, stepWorld } from './world.js';
import { litCount } from './lanterns.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 3;
const COVER_SECONDS = 45;
const DASH_SECONDS = 40;
const END_LIMIT_SECONDS = 150;
const SAMPLE_HORIZON = 90; // px: a wisp inside this makes the pilot flee

/** Unit vector from (x, y) toward (tx, ty), or {x: 0, y: 0} when on top of it. */
function toward(x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

function nearestUnlitLantern(world) {
  let best = null;
  let bestDistance = Infinity;
  for (let i = 0; i < world.lanterns.length; i += 1) {
    const lantern = world.lanterns[i];
    if (lantern.lit) continue;
    const distance = Math.hypot(lantern.x - world.player.x, lantern.y - world.player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = lantern;
    }
  }
  return { lantern: best, distance: bestDistance };
}

function nearestSnuffer(world) {
  let best = null;
  let bestDistance = Infinity;
  for (let i = 0; i < world.snuffers.length; i += 1) {
    const wisp = world.snuffers[i];
    const distance = Math.hypot(wisp.x - world.player.x, wisp.y - world.player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = wisp;
    }
  }
  return { wisp: best, distance: bestDistance };
}

/**
 * The careful pilot: chase the nearest unlit lantern, dash when it is close
 * and the dash is ready, and run from a wisp that gets too near — unless the
 * lantern is closer than the wisp is, when the light is worth the risk.
 */
function carefulPilot(world) {
  const { lantern, distance: lanternDistance } = nearestUnlitLantern(world);
  const { wisp, distance: wispDistance } = nearestSnuffer(world);
  if (!lantern) return { moveX: 0, moveY: 0, dash: false, dashTarget: null };
  let move = toward(world.player.x, world.player.y, lantern.x, lantern.y);
  if (wisp && wispDistance < SAMPLE_HORIZON && wispDistance < lanternDistance + 40) {
    move = toward(wisp.x, wisp.y, world.player.x, world.player.y);
  }
  const dash = lanternDistance < 80 && world.player.dashCooldownLeft <= 0;
  return { moveX: move.x, moveY: move.y, dash, dashTarget: null };
}

/** The reckless pilot: chase the nearest lantern and ignore the wisps. */
function recklessPilot(world) {
  const { lantern } = nearestUnlitLantern(world);
  if (!lantern) return { moveX: 0, moveY: 0, dash: false, dashTarget: null };
  const move = toward(world.player.x, world.player.y, lantern.x, lantern.y);
  return { moveX: move.x, moveY: move.y, dash: false, dashTarget: null };
}

/** The suicidal pilot: fly straight at the nearest wisp, so the end comes. */
function suicidalPilot(world) {
  const { wisp } = nearestSnuffer(world);
  if (!wisp) return recklessPilot(world);
  const move = toward(world.player.x, world.player.y, wisp.x, wisp.y);
  return { moveX: move.x, moveY: move.y, dash: false, dashTarget: null };
}

/** Step the world with the careful pilot until `done` says stop, or the limit. */
function playCareful(world, limitSeconds, done) {
  for (let i = 0; i < limitSeconds / STEP; i += 1) {
    if (world.over) break;
    const events = stepWorld(world, carefulPilot(world), STEP, false);
    if (done && done(world, events)) break;
  }
}

/**
 * Set `world` to the named scene (cover, dash, title or end; any other name
 * is the title) and return the screen to draw over it and the best score.
 * The title scene needs attract stepping, so the caller steps it and paints.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'title' || !name) {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      stepWorld(world, { moveX: 0, moveY: 0, dash: false, dashTarget: null }, STEP, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'cover') {
    // Wave 2, at least 3 lanterns lit and a chain running: the game at its best.
    playCareful(world, COVER_SECONDS, (w) => w.wave >= 2 && litCount(w.lanterns) >= 3 && w.score.combo >= 2);
    // Let a death banner fade first: the cover's centre should show the
    // garden, not the message of a hit that just happened.
    for (let i = 0; i < 150 && world.banner; i += 1) {
      if (world.over) break;
      stepWorld(world, carefulPilot(world), STEP, false);
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score.score };
  }
  if (name === 'dash') {
    // The first CLOSE! near miss, caught a third of a second later while its
    // floating text still hangs in the air — then a dash toward the nearest
    // lantern, captured while its gold trail is still fresh.
    let caught = false;
    playCareful(world, DASH_SECONDS, (w, events) => {
      if (events & EVENT_NEAR_MISS) { caught = true; return true; }
      return false;
    });
    if (caught) {
      // Dash at once, while the CLOSE! text is still at full strength: a
      // longer wait only gives a wisp time to land a hit and cover the
      // frame with a death banner.
      const pilot = carefulPilot(world);
      stepWorld(world, { moveX: pilot.moveX, moveY: pilot.moveY, dash: true, dashTarget: null }, STEP, false);
      for (let i = 0; i < 3; i += 1) stepWorld(world, carefulPilot(world), STEP, false);
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score.score };
  }
  if (name === 'end') {
    // A short careful opening first, so the final score is a real one and
    // lit lanterns stand behind the game-over screen; then fly at the wisps
    // until the wings run out: a real game over, with a final score, a wave
    // reached and a reason for the last death.
    playCareful(world, 8, null);
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.over) break;
      const events = stepWorld(world, suicidalPilot(world), STEP, false);
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.score.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
