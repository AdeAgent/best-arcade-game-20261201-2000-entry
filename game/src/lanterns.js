// Emberlight — the lanterns: where they stand, which are lit, and the chain
// that pays for lighting them quickly one after another.

import { LANTERN, VIEW } from './config.js';

/** How many lanterns a wave holds (6 on wave 1, one more each wave, at most 9). */
export function lanternCountForWave(wave) {
  return Math.min(LANTERN.maxCount, LANTERN.baseCount + (wave - 1) * LANTERN.perWave);
}

function farEnough(x, y, placed, minDistance) {
  for (let i = 0; i < placed.length; i += 1) {
    const dx = x - placed[i].x;
    const dy = y - placed[i].y;
    if (dx * dx + dy * dy < minDistance * minDistance) return false;
  }
  return true;
}

/**
 * Lay out a wave's lanterns: spread across the garden, never on top of each
 * other, never within 120 px of where the firefly spawns, so the first light
 * always takes a short flight and the player can read the whole field at once.
 */
export function spawnLanterns(random, wave) {
  const count = lanternCountForWave(wave);
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < 400) {
    guard += 1;
    const x = random.range(90, VIEW.width - 90);
    const y = random.range(110, VIEW.height - 90);
    const spawnDx = x - VIEW.width / 2;
    const spawnDy = y - (VIEW.height / 2 + 140);
    if (spawnDx * spawnDx + spawnDy * spawnDy < 120 * 120) continue;
    if (!farEnough(x, y, placed, 130)) continue;
    placed.push({ x, y, lit: false, flicker: random.range(0, Math.PI * 2) });
  }
  return placed;
}

/** Light every lantern the firefly touches (or dashes through); returns how many lit this step. */
export function lightTouched(lanterns, x, y) {
  let lit = 0;
  for (let i = 0; i < lanterns.length; i += 1) {
    const lantern = lanterns[i];
    if (lantern.lit) continue;
    const dx = x - lantern.x;
    const dy = y - lantern.y;
    if (dx * dx + dy * dy < LANTERN.radius * LANTERN.radius) {
      lantern.lit = true;
      lit += 1;
    }
  }
  return lit;
}

/** True when every lantern of the wave burns. */
export function allLit(lanterns) {
  for (let i = 0; i < lanterns.length; i += 1) {
    if (!lanterns[i].lit) return false;
  }
  return lanterns.length > 0;
}

/** How many lanterns burn right now. */
export function litCount(lanterns) {
  let count = 0;
  for (let i = 0; i < lanterns.length; i += 1) {
    if (lanterns[i].lit) count += 1;
  }
  return count;
}
