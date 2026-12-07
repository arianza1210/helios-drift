// Input, stubbed for the map screen: it records what the player presses and where the pointer is,
// so the next screens (jump, scan, route plotting) can read one small object instead of the DOM.

export function attachInput(canvas) {
  const state = {
    keys: new Set(),
    pointer: { x: 0, y: 0, inside: false, down: false },
    pressed: null, // the last key pressed this frame, cleared by the game loop
  };

  const onKeyDown = (event) => {
    state.keys.add(event.key.toLowerCase());
    state.pressed = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(event.key.toLowerCase())) {
      event.preventDefault();
    }
  };
  const onKeyUp = (event) => state.keys.delete(event.key.toLowerCase());

  // Pointer positions are converted from CSS pixels into the fixed 1280x720 map space.
  const onPointerMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.pointer.inside = true;
  };
  const onPointerDown = (event) => {
    state.pointer.down = true;
    onPointerMove(event);
  };
  const onPointerUp = () => {
    state.pointer.down = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
  });

  return {
    state,
    held: (key) => state.keys.has(key),
    consumePress() {
      const key = state.pressed;
      state.pressed = null;
      return key;
    },
  };
}
