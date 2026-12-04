// Keyboard and mouse: held keys for the helm, edge-triggered actions for the
// rest, and click-to-fly waypoints translated from screen to world space.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_LAND = 8;
export const ACTION_RESTART = 16;
export const ACTION_MUTE = 32;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  Escape: ACTION_PAUSE,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  e: ACTION_SCAN,
  E: ACTION_SCAN,
  f: ACTION_LAND,
  F: ACTION_LAND,
  r: ACTION_RESTART,
  R: ACTION_RESTART,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let queuedActions = 0;
  let mouse = { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 };

  function keyDown(event) {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    if (!event.repeat) queuedActions |= KEY_ACTIONS[event.key] ?? 0;
    keys.add(event.key.toLowerCase());
  }
  function keyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      clicked: true,
      worldX: 0,
      worldY: 0,
    };
    const world = toWorld(mouse.x, mouse.y);
    mouse.worldX = world.x;
    mouse.worldY = world.y;
  }
  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);

  function held(...names) {
    return names.some((name) => keys.has(name));
  }

  return {
    /** The helm state for this frame: thrust, turn, brake and boost. */
    helm() {
      return {
        thrust: held('w', 'arrowup'),
        boost: held('shift'),
        brake: held('s', 'arrowdown'),
        left: held('a', 'arrowleft'),
        right: held('d', 'arrowright'),
      };
    },
    /** Actions pressed since the last call; each fires once. */
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    /** A click since the last call, in world coordinates, or null. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.worldX, y: mouse.worldY, screenX: mouse.x, screenY: mouse.y };
    },
    mousePosition() {
      return { x: mouse.x, y: mouse.y };
    },
  };
}
