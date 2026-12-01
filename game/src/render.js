// Emberlight — every pixel is drawn here, in plain canvas 2D: the night
// garden, the lanterns, the wisps, the firefly, the HUD and every screen.
// Nothing is an image file, so the game has nothing to load over the network.

import { LANTERN, PALETTE, PLAYER, SNUFFER, VIEW, WAVE_TIME } from './config.js';
import { createRandom } from './random.js';
import { dashReadyFraction, isInvulnerable } from './player.js';
import { lanternsLitNow, waveTimeFraction } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Build the renderer for a canvas; the garden's stars and grass are fixed. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const decor = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: decor.range(0, VIEW.width), y: decor.range(0, 420), r: decor.range(0.6, 1.8), phase: decor.range(0, Math.PI * 2) });
  }
  const grass = [];
  for (let i = 0; i < 46; i += 1) {
    grass.push({ x: decor.range(10, VIEW.width - 10), y: decor.range(VIEW.height - 90, VIEW.height - 8), h: decor.range(14, 34), lean: decor.range(-8, 8) });
  }
  const motes = [];
  for (let i = 0; i < 14; i += 1) {
    motes.push({ x: decor.range(40, VIEW.width - 40), y: decor.range(120, VIEW.height - 120), phase: decor.range(0, Math.PI * 2), speed: decor.range(0.2, 0.6) });
  }

  function circle(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.75, PALETTE.skyBottom);
    sky.addColorStop(1, PALETTE.ground);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Stars twinkle slowly; the moon is a dim disc in the corner.
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 0.8 + star.phase);
      ctx.fillStyle = '#fff8d0';
      circle(star.x, star.y, star.r);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ead0';
    circle(1120, 92, 34);
    ctx.fillStyle = PALETTE.skyTop;
    circle(1108, 84, 30);
    // Fireflies that are only decoration drift through the dark.
    for (let i = 0; i < motes.length; i += 1) {
      const mote = motes[i];
      const mx = mote.x + Math.sin(time * mote.speed + mote.phase) * 26;
      const my = mote.y + Math.cos(time * mote.speed * 0.8 + mote.phase) * 18;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 2 + mote.phase);
      ctx.fillStyle = PALETTE.playerGlow;
      circle(mx, my, 2.5);
    }
    ctx.globalAlpha = 1;
    // Grass along the bottom edge, leaning in the night breeze.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < grass.length; i += 1) {
      const tuft = grass[i];
      ctx.beginPath();
      ctx.moveTo(tuft.x, tuft.y);
      ctx.quadraticCurveTo(tuft.x + tuft.lean, tuft.y - tuft.h * 0.6, tuft.x + tuft.lean * 1.6, tuft.y - tuft.h);
      ctx.stroke();
    }
  }

  function drawLantern(lantern, time) {
    const flicker = 0.85 + 0.15 * Math.sin(time * 3 + lantern.flicker);
    // The post it hangs from.
    ctx.strokeStyle = PALETTE.lanternPost;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lantern.x, lantern.y + 16);
    ctx.lineTo(lantern.x, lantern.y + 52);
    ctx.stroke();
    if (lantern.lit) {
      // A lit lantern throws warm light: a halo, then the lamp itself.
      const halo = ctx.createRadialGradient(lantern.x, lantern.y, 4, lantern.x, lantern.y, 86 * flicker);
      halo.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
      halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = halo;
      circle(lantern.x, lantern.y, 86 * flicker);
      ctx.fillStyle = PALETTE.lanternLit;
      ctx.beginPath();
      ctx.arc(lantern.x, lantern.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.lanternLitCore;
      circle(lantern.x, lantern.y, 13);
      // The lamp's ribs, so it reads as a lantern and not a blob.
      ctx.strokeStyle = 'rgba(120, 70, 10, 0.7)';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(lantern.x, lantern.y, 24, Math.PI * (0.5 + i * 0.28), Math.PI * (0.5 + i * 0.28 + 0.5));
        ctx.stroke();
      }
    } else {
      // Unlit: a dim outline and a cold ember, so the goal is always visible.
      ctx.fillStyle = PALETTE.lanternDark;
      ctx.beginPath();
      ctx.arc(lantern.x, lantern.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.lanternDarkGlow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lantern.x, lantern.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(time * 2 + lantern.flicker);
      ctx.fillStyle = '#7a5a22';
      circle(lantern.x, lantern.y, 6);
      ctx.globalAlpha = 1;
    }
  }

  function drawSnuffer(wisp, time) {
    // The smoke trail behind it, fading.
    for (let i = 0; i < wisp.trail.length; i += 1) {
      const step = wisp.trail[i];
      ctx.globalAlpha = (i / wisp.trail.length) * 0.25;
      ctx.fillStyle = PALETTE.snufferBody;
      circle(step.x, step.y, SNUFFER.radius * 0.7);
    }
    ctx.globalAlpha = 1;
    const pulse = 1 + 0.08 * Math.sin(time * 5 + wisp.wobble);
    ctx.fillStyle = PALETTE.snufferBody;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, SNUFFER.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.snufferEdge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, SNUFFER.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Two eyes, always looking at the firefly: the nearest threat, brightest.
    const eyeDx = 5;
    const eyeDy = -3;
    ctx.fillStyle = PALETTE.snufferEye;
    circle(wisp.x - eyeDx, wisp.y + eyeDy, 3.2);
    circle(wisp.x + eyeDx, wisp.y + eyeDy, 3.2);
    ctx.fillStyle = '#ffffff';
    circle(wisp.x - eyeDx + 1, wisp.y + eyeDy - 1, 1.2);
    circle(wisp.x + eyeDx + 1, wisp.y + eyeDy - 1, 1.2);
  }

  function drawPlayer(player, time) {
    const blink = isInvulnerable(player) && Math.floor(time * 10) % 2 === 0;
    // The dash trail: fading gold where the firefly has just been.
    for (let i = 0; i < player.trail.length; i += 1) {
      const step = player.trail[i];
      ctx.globalAlpha = (i / player.trail.length) * 0.3;
      ctx.fillStyle = PALETTE.playerGlow;
      circle(step.x, step.y, PLAYER.radius * 0.55);
    }
    ctx.globalAlpha = blink ? 0.35 : 1;
    const glow = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 54);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.75)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    circle(player.x, player.y, 54);
    // Wings: two ellipses beating fast, tilted by the flight direction.
    const flap = Math.sin(player.wingPhase) * 0.5;
    ctx.fillStyle = PALETTE.playerWing;
    ctx.save();
    ctx.translate(player.x, player.y - 6);
    ctx.rotate(player.facing * 0.3 + flap * 0.4);
    ctx.beginPath();
    ctx.ellipse(-12, -8, 12, 5 + flap * 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(12, -8, 12, 5 - flap * 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.playerCore;
    circle(player.x, player.y, PLAYER.radius);
    ctx.fillStyle = '#3a2c10';
    circle(player.x + player.facing * 5, player.y - 2, 2.4);
    circle(player.x + player.facing * 5, player.y + 4, 2.4);
    ctx.globalAlpha = 1;
    // The dash ring: full when the dash is ready, filling while it recharges.
    const fraction = dashReadyFraction(player);
    if (fraction < 1) {
      ctx.strokeStyle = 'rgba(255, 233, 168, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 9, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawWingIcon(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.playerGlow;
    ctx.beginPath();
    ctx.ellipse(-6, -4, 7, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -4, 7, 3.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(0, 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(world) {
    const score = world.score;
    // Top bar: a dark strip so the score always reads over the garden.
    ctx.fillStyle = 'rgba(8, 8, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, 72);
    // Lives, top-left, as wings: one per life left, grey when spent.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('LIVES', 24, 20);
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.globalAlpha = i < world.lives ? 1 : 0.25;
      drawWingIcon(44 + i * 40, 48, 1);
      ctx.restore();
    }
    // Score, top-centre, big: the number the whole game is about.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(String(score.score), VIEW.width / 2, 36);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px sans-serif';
    const lanternText = `LANTERNS ${lanternsLitNow(world)}/${world.lanterns.length}`;
    ctx.fillText(lanternText, VIEW.width / 2, 62);
    // The chain, under the score while it lives: x2, x3, x4, x5.
    if (score.combo > 1) {
      const comboFraction = score.comboTimeLeft / 4;
      ctx.fillStyle = '#ff9ecf';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`COMBO x${score.combo}`, VIEW.width / 2, 96);
      ctx.fillStyle = 'rgba(255, 158, 207, 0.35)';
      ctx.fillRect(VIEW.width / 2 - 60, 108, 120, 5);
      ctx.fillStyle = '#ff9ecf';
      ctx.fillRect(VIEW.width / 2 - 60, 108, 120 * comboFraction, 5);
    }
    // Wave, top-right, with its timer bar underneath.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`WAVE ${world.wave}`, VIEW.width - 24, 30);
    const timeFraction = waveTimeFraction(world);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(VIEW.width - 184, 48, 160, 8);
    ctx.fillStyle = timeFraction > 0.25 ? PALETTE.lanternLit : PALETTE.danger;
    ctx.fillRect(VIEW.width - 184, 48, 160 * timeFraction, 8);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${Math.ceil(world.waveTimeLeft)}s of night left`, VIEW.width - 24, 68);
  }

  function drawFloatingTexts(world) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < world.score.texts.length; i += 1) {
      const text = world.score.texts[i];
      ctx.globalAlpha = Math.max(0, text.life / text.maxLife);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = text.color;
      // Keep the text on the canvas: a point near the edge would clip it.
      const clampedX = Math.max(80, Math.min(VIEW.width - 80, text.x));
      ctx.fillText(text.text, clampedX, text.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(world) {
    if (!world.banner) return;
    const alpha = Math.min(1, world.banner.life / (world.banner.maxLife * 0.3));
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.banner;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(world.banner.text, VIEW.width / 2, 200);
    if (world.banner.sub) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(world.banner.sub, VIEW.width / 2, 238);
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(8, 8, 26, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.lanternLit;
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText('EMBERLIGHT', VIEW.width / 2, 210);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Light every lantern. Dodge the dark.', VIEW.width / 2, 272);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText('Move  WASD / Arrows      Dash  Space / Click      Pause  Esc      Restart  R      Mute  M', VIEW.width / 2, 340);
    ctx.fillText('Light lanterns fast to build a COMBO up to x5.', VIEW.width / 2, 378);
    ctx.fillText('A wisp that passes close pays CLOSE! +50 — risk is worth points.', VIEW.width / 2, 408);
    ctx.fillText('Three wings, then the night wins. A wave lasts 40 seconds.', VIEW.width / 2, 438);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press Enter or click to play', VIEW.width / 2, 510);
    if (best > 0) {
      ctx.fillStyle = PALETTE.hudDim;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 556);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 8, 26, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 320);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText('Esc / P to resume      R to restart      M to mute', VIEW.width / 2, 380);
  }

  function drawGameOver(world, best) {
    ctx.fillStyle = 'rgba(8, 8, 26, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GAME OVER', VIEW.width / 2, 180);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(world.lastDeathReason || 'The night wins this time.', VIEW.width / 2, 232);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText(String(world.score.score), VIEW.width / 2, 360);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '22px sans-serif';
    const closeCalls = world.score.nearMisses === 1 ? '1 close call' : `${world.score.nearMisses} close calls`;
    ctx.fillText(`Wave ${world.wave}  ·  ${world.score.lanternsLit} lanterns lit  ·  Best combo x${world.score.bestCombo}  ·  ${closeCalls}`, VIEW.width / 2, 440);
    if (world.score.score > 0 && world.score.score >= best) {
      ctx.fillStyle = PALETTE.banner;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('NEW BEST!', VIEW.width / 2, 486);
    } else if (best > 0) {
      ctx.fillStyle = PALETTE.hudDim;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`Best: ${best}`, VIEW.width / 2, 486);
    }
    ctx.fillStyle = PALETTE.banner;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press R or click to play again — restarts instantly', VIEW.width / 2, 550);
  }

  return {
    /** Paint the world on the current screen; `best` is the saved best score. */
    draw(world, screen, best) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      drawBackground(world.time);
      for (let i = 0; i < world.lanterns.length; i += 1) drawLantern(world.lanterns[i], world.time);
      for (let i = 0; i < world.snuffers.length; i += 1) drawSnuffer(world.snuffers[i], world.time);
      drawPlayer(world.player, world.time);
      drawHud(world);
      drawFloatingTexts(world);
      drawBanner(world);
      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawGameOver(world, best);
    },
  };
}
