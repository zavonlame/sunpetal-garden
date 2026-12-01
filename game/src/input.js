// Pointer and keyboard input: clicks and taps on the canvas, keys for the
// tools. The game reads actions once a frame (takeActions) and the pointer
// position every frame, so the watering can follows the mouse. Coordinates
// are converted to the game's logical 1280x720 space, never raw pixels.
export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;
export const ACTION_HELP = 16;
export const ACTION_WATER_TOOL = 32;
export const ACTION_REFILL = 64;

export function createInput(canvas) {
  let actions = 0;
  let click = null; // {x, y} in logical pixels, consumed once
  const pointer = { x: 0, y: 0, inside: false };
  const keys = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = toLogical(event);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyE') actions |= ACTION_END_DAY;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyH') actions |= ACTION_HELP;
    else if (event.code === 'KeyW') actions |= ACTION_WATER_TOOL;
    else if (event.code === 'KeyR') actions |= ACTION_REFILL;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  return {
    pointer,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** Digit1..Digit5 select a seed; read once a frame. */
    takeSeedKey() {
      for (let i = 1; i <= 5; i += 1) {
        if (keys.has(`Digit${i}`)) {
          keys.delete(`Digit${i}`);
          return i - 1;
        }
      }
      return -1;
    },
  };
}
