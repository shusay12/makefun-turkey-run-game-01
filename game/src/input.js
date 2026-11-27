// Keyboard and pointer input. Held keys give the run state (jump is edge-triggered,
// duck and sprint are held); one-shot presses (start or restart, pause, gobble, mute)
// are queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GOBBLE = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const SPRINT = new Set(['ArrowRight', 'KeyD', 'ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const GOBBLE = new Set(['KeyG']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(target) {
  let duck = false;
  let sprint = false;
  let jumpQueued = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) jumpQueued = true;
      if (CONFIRM.has(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    } else if (DUCK.has(event.code)) duck = true;
    else if (SPRINT.has(event.code)) sprint = true;
    else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (GOBBLE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_GOBBLE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DUCK.has(event.code)) duck = false;
    else if (SPRINT.has(event.code)) sprint = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    duck = false;
    sprint = false;
  });
  // Click or tap: jump while playing, confirm on the title and end screens.
  target.addEventListener('pointerdown', () => {
    jumpQueued = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The run input for this step: jump is true only on the step it was pressed. */
    read() {
      const input = { jump: jumpQueued, duck, sprint, gobble: false };
      jumpQueued = false;
      return input;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
