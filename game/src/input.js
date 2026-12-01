// Emberlight — keyboard and mouse. Every action has both: arrows/WASD move,
// Space dashes, Enter/click confirms, Esc/P pauses, R restarts instantly,
// M mutes. The page never scrolls on game keys.

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1; // Enter, Space (on menus) or click
export const ACTION_PAUSE = 2; // Esc or P
export const ACTION_RESTART = 4; // R, instant, from anywhere
export const ACTION_MUTE = 8; // M
export const ACTION_DASH = 16; // Space (in play) or click (in play)

/** Key names the game listens to, so holding two at once still works. */
const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

/** Wire the canvas and the window; returns the live input state. */
export function createInput(canvas) {
  const held = new Set();
  let actions = ACTION_NONE;
  let dashTarget = null; // {x, y} in canvas pixels, from the last click

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (MOVE_KEYS[event.code]) held.add(event.code);
    if (event.code === 'Space') actions |= ACTION_CONFIRM | ACTION_DASH;
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'Escape' || event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (MOVE_KEYS[event.code] || event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  canvas.addEventListener('mousedown', (event) => {
    dashTarget = canvasPoint(event.clientX, event.clientY);
    actions |= ACTION_CONFIRM | ACTION_DASH;
  });
  // Losing focus drops held keys so the firefly never flies on alone.
  window.addEventListener('blur', () => held.clear());

  return {
    /** The held move direction, normalised, {x, y} each in -1..1. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const move = MOVE_KEYS[code];
        if (move) { x += move[0]; y += move[1]; }
      }
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    /** Actions pressed since the last take, then cleared. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    /** The last click point (canvas pixels), or null; cleared on take. */
    takeDashTarget() {
      const target = dashTarget;
      dashTarget = null;
      return target;
    },
  };
}
