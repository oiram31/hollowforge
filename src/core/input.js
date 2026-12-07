// Keyboard + virtual joystick + action buttons. Actions: attack, skill1, skill2, dodge, swap.
const KEYMAP = {
  KeyJ: 'attack', Space: 'dodge', KeyK: 'skill1', KeyL: 'skill2', Tab: 'swap',
};
const MOVE = {
  KeyW: [0, -1], KeyZ: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyQ: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export const input = {
  move: { x: 0, y: 0 },
  held: new Set(),
  queued: new Set(),
  keys: new Set(),
  stick: { x: 0, y: 0 },
  consume(a) { const has = this.queued.has(a); this.queued.delete(a); return has; },
  press(a) { this.queued.add(a); this.held.add(a); },
  release(a) { this.held.delete(a); },
  update() {
    let x = this.stick.x, y = this.stick.y;
    for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    const l = Math.hypot(x, y);
    this.move.x = l > 1 ? x / l : x; this.move.y = l > 1 ? y / l : y;
  },
};

export function bindKeyboard() {
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    input.keys.add(e.code);
    const a = KEYMAP[e.code];
    if (a) { e.preventDefault(); if (!e.repeat) input.press(a); }
  });
  addEventListener('keyup', (e) => { input.keys.delete(e.code); const a = KEYMAP[e.code]; if (a) input.release(a); });
  addEventListener('blur', () => { input.keys.clear(); input.held.clear(); });
}

// Joystick element: a div; knob follows the finger.
export function bindJoystick(el, knob) {
  let id = null, cx = 0, cy = 0;
  const R = 50;
  const set = (x, y) => {
    let dx = x - cx, dy = y - cy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    input.stick.x = dx / R; input.stick.y = dy / R;
  };
  el.addEventListener('pointerdown', (e) => {
    id = e.pointerId; el.setPointerCapture(id);
    const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX, e.clientY); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; set(cx, cy); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

export function bindButton(el, action) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); input.press(action); });
  const up = () => input.release(action);
  el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
}
