// Keyboard and mouse input. Keys are tracked as held booleans; `pressed` fires once
// per key-down so actions like scan and dock do not repeat while held.

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput() {
  return {
    held: { up: false, down: false, left: false, right: false },
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) {
      input.held[dir] = true;
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) input.held[dir] = false;
  });
  window.addEventListener('blur', () => {
    input.held.up = false;
    input.held.down = false;
    input.held.left = false;
    input.held.right = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    input.mouse.down = true;
    input.mouse.clicked = true;
    event.preventDefault();
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
}

/** True once when `code` was pressed since the last call; consumes it. */
export function wasPressed(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

/** True once when the mouse was clicked since the last call; consumes it. */
export function wasClicked(input) {
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    return true;
  }
  return false;
}
