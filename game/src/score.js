// Emberlight — the score: what a light is worth, the chain that multiplies
// it, and the floating texts that tell the player why the number moved.

import { COMBO_MAX, COMBO_WINDOW, LANTERN, SNUFFER, WAVE_CLEAR_BONUS } from './config.js';

/** A fresh scoreboard: no points, no chain, no lights yet. */
export function createScore() {
  return {
    score: 0,
    combo: 0,
    comboTimeLeft: 0,
    bestCombo: 0,
    lanternsLit: 0,
    nearMisses: 0,
    texts: [], // floating {x, y, text, life, maxLife, color}
  };
}

/**
 * A lantern lit: 100 points times the chain. Lighting within the window of
 * the last light raises the chain (at most x5); letting it lapse resets it.
 * Returns the points earned for the HUD's floating text.
 */
export function addLight(score, x, y) {
  if (score.comboTimeLeft > 0) score.combo = Math.min(COMBO_MAX, score.combo + 1);
  else score.combo = 1;
  score.comboTimeLeft = COMBO_WINDOW;
  if (score.combo > score.bestCombo) score.bestCombo = score.combo;
  score.lanternsLit += 1;
  const points = LANTERN.basePoints * score.combo;
  score.score += points;
  addText(score, x, y - 34, `+${points}`, '#ffe9a8');
  return points;
}

/** A near miss with a wisp: +50 and a shout, the score paying for risk. */
export function addNearMiss(score, x, y) {
  score.score += SNUFFER.nearMissPoints;
  score.nearMisses += 1;
  addText(score, x, y - 30, `CLOSE! +${SNUFFER.nearMissPoints}`, '#ff9ecf');
}

/** Every lantern of the wave burns: a flat bonus for finishing the wave. */
export function addWaveClear(score) {
  score.score += WAVE_CLEAR_BONUS;
  addText(score, 640, 300, `WAVE CLEAR! +${WAVE_CLEAR_BONUS}`, '#ffe9a8');
}

/** Tick the chain window and the floating texts down by one step. */
export function tickScore(score, step) {
  if (score.comboTimeLeft > 0) {
    score.comboTimeLeft -= step;
    if (score.comboTimeLeft <= 0) score.combo = 0;
  }
  for (let i = score.texts.length - 1; i >= 0; i -= 1) {
    const text = score.texts[i];
    text.life -= step;
    text.y -= 28 * step;
    if (text.life <= 0) score.texts.splice(i, 1);
  }
}

function addText(score, x, y, text, color) {
  score.texts.push({ x, y, text, life: 1.1, maxLife: 1.1, color });
  if (score.texts.length > 12) score.texts.shift();
}
