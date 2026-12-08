// Gestes sur le canvas : appui (tap), glisser pour déplacer la vue, pincer (ou molette) pour zoomer.
export function gestures(canvas, onTap, view, min = 1, max = 4) {
  const pts = new Map();
  let moved = false, pinched = false, d0 = 0, z0 = 1;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  const down = (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (pts.size === 1) moved = false;
    if (pts.size === 2) { pinched = true; d0 = dist(); z0 = view.zoom; }
  };
  const move = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    // deux doigts : pincer = zoom, glisser = déplacer la caméra (on suit le milieu des doigts)
    if (pts.size >= 2) { view.zoom = Math.min(max, Math.max(min, z0 * dist() / d0)); view.px -= dx / pts.size; view.py -= dy / pts.size; }
    else if (moved || Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 10) { moved = true; view.px -= dx; view.py -= dy; }
  };
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!pts.size) { if (!moved && !pinched) onTap(e); pinched = false; }
  };
  const wheel = (e) => { e.preventDefault(); view.zoom = Math.min(max, Math.max(min, view.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); };
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move);
  addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
  return () => {
    canvas.removeEventListener('pointerdown', down); removeEventListener('pointermove', move);
    removeEventListener('pointerup', up); removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel);
  };
}

// Place la grille dans une zone (top..bot) avec zoom et déplacement, en gardant la grille visible.
export function placeView(r, g, view, top, bot, base) {
  const T = Math.max(6, Math.floor(base * view.zoom)), gw = g.w * T, gh = g.h * T, areaH = bot - top;
  const mx = Math.max(0, (gw - r.w) / 2 + T), my = Math.max(0, (gh - areaH) / 2 + T);
  view.px = Math.max(-mx, Math.min(mx, view.px)); view.py = Math.max(-my, Math.min(my, view.py));
  r.tile = T; r.cam.x = -(r.w - gw) / 2 + view.px; r.cam.y = -top - (areaH - gh) / 2 + view.py;
}
