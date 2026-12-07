// Canvas 2D renderer with placeholder shapes. Static grid is cached in an offscreen canvas.
import { SPRITES } from './sprites.js';
const TILE_KIND = { floor: 'floor', rock: 'rock', wall: 'wall', entrance: 'entrance', heart: 'floor', water: 'special', ice: 'special', lava: 'special', roots: 'special' };
const TILE_COL = { rock: '#2a2620', floor: '#3a4150', wall: '#12141a', entrance: '#6a5a2a', heart: '#5a1020', water: '#1f4a6a', lava: '#8a2a08', ice: '#7ab0d0', roots: '#3a4a2a' };

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const r = { canvas, ctx, dpr: 1, w: 0, h: 0, cache: null, cacheVer: -1, tile: 32, cam: { x: 0, y: 0 } };
  r.resize = () => {
    r.dpr = Math.min(2, devicePixelRatio || 1);
    r.w = innerWidth; r.h = innerHeight;
    canvas.width = r.w * r.dpr; canvas.height = r.h * r.dpr;
    r.cacheVer = -1;
  };
  addEventListener('resize', r.resize); r.resize();
  return r;
}

function drawStatic(r, g) {
  const T = r.tile, c = r.cache || (r.cache = document.createElement('canvas'));
  c.width = g.w * T; c.height = g.h * T;
  const x2 = c.getContext('2d'); x2.imageSmoothingEnabled = false;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = g.cells[y * g.w + x];
    const sp = SPRITES.get(`tile_${TILE_KIND[t]}_${g.zone || 1}`);
    if (sp) {
      const c = sp.canvas, s = Math.min(c.width, c.height); x2.drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, x * T, y * T, T, T);
      // murs indestructibles plus sombres que la roche à creuser
      if (t === 'wall') { x2.fillStyle = '#000a'; x2.fillRect(x * T, y * T, T, T); } else if (t === 'rock') { x2.fillStyle = '#0003'; x2.fillRect(x * T, y * T, T, T); }
      continue;
    }
    x2.fillStyle = TILE_COL[t] || '#f0f'; x2.fillRect(x * T, y * T, T, T);
    x2.strokeStyle = '#0006'; x2.lineWidth = 1; x2.strokeRect(x * T + .5, y * T + .5, T - 1, T - 1);
    if (t === 'rock') { x2.fillStyle = '#ffffff10'; x2.fillRect(x * T + 6, y * T + 6, 6, 4); x2.fillRect(x * T + 18, y * T + 18, 5, 4); }
    if (t === 'wall') { x2.fillStyle = '#000'; x2.fillRect(x * T + 4, y * T + 4, T - 8, T - 8); }
  }
  r.cacheVer = g.version;
}

// Fit the grid into the top `frac` of the screen (preparation view).
export function fitGrid(r, g, frac = 0.7) {
  r.tile = Math.floor(Math.min(r.w / g.w, (r.h * frac - 50) / g.h));
  r.cam.x = -(r.w - g.w * r.tile) / 2; r.cam.y = -50;
}

export function drawGrid(r, g) {
  if (r.cacheVer !== g.version || r.cache.width !== g.w * r.tile) drawStatic(r, g);
  const { ctx } = r;
  ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
  ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, r.w, r.h);
  ctx.drawImage(r.cache, -r.cam.x, -r.cam.y);
}

// helpers used by scene renderers
export function circle(ctx, x, y, rad, fill, stroke = '#000', lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
export function label(ctx, txt, x, y, size, color = '#fff') {
  ctx.font = `bold ${size}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(txt, x, y); ctx.fillStyle = color; ctx.fillText(txt, x, y);
}
