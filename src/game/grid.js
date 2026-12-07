// Dungeon grid. Cells: rock, floor, wall, entrance, heart, water, lava, ice, roots.
// Objects on cells: trap / lair / room tracked in separate maps; rooms block movement.
import { computeFlow, hasPath } from './pathfinding.js';

export const WALKABLE = { floor: 1, entrance: 1, heart: 1, water: 1, ice: 1, lava: 1 };

export function makeGrid(w = 11, h = 19, opts = {}) {
  const cells = new Array(w * h).fill('rock');
  const g = { w, h, cells, entrances: [], heart: null, traps: {}, lairs: {}, rooms: [], tempBlocks: [], dug: 0, flow: null, blocked: new Set(), version: 0 };
  for (let x = 0; x < w; x++) { cells[x] = 'wall'; cells[(h - 1) * w + x] = 'wall'; }
  for (let y = 0; y < h; y++) { cells[y * w] = 'wall'; cells[y * w + w - 1] = 'wall'; }
  const ents = opts.entrances || [Math.floor(w / 2)];
  for (const ex of ents) { const i = ex; cells[i] = 'entrance'; g.entrances.push(i); cells[i + w] = 'floor'; }
  // heart: 2x2 at bottom center
  const hx = Math.floor(w / 2) - 1 + (w % 2 ? 0 : 0), hy = h - 3;
  g.heart = { x: hx, y: hy };
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cells[(hy + dy) * w + hx + dx] = 'heart';
  // starter corridor straight down from each entrance
  for (const ex of ents) {
    for (let y = 1; y < hy; y++) cells[y * w + ex] = 'floor';
    for (let x = Math.min(ex, hx); x <= Math.max(ex, hx + 1); x++) cells[(hy - 1) * w + x] = 'floor';
  }
  for (const [i, t] of opts.terrain || []) cells[i] = t;
  refresh(g);
  return g;
}

export const idx = (g, x, y) => y * g.w + x;
export const inside = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h;
export const cellAt = (g, x, y) => (inside(g, x, y) ? g.cells[idx(g, x, y)] : 'wall');

export function isWalkable(g, i) {
  return !!WALKABLE[g.cells[i]] && !g.blocked.has(i);
}

export function refresh(g) {
  g.blocked = new Set();
  for (const r of g.rooms) for (const i of roomCells(g, r)) g.blocked.add(i);
  for (const i of g.tempBlocks || []) g.blocked.add(i);
  g.flow = computeFlow(g);
  g.version++;
}

export const digCost = (g, base = 10, growth = 1.04) => Math.round(base * growth ** g.dug);

// Returns null on success or a French error message.
export function canDig(g, x, y) {
  if (!inside(g, x, y)) return 'Hors du donjon.';
  const c = cellAt(g, x, y);
  if (c !== 'rock' && c !== 'roots') return 'Il n\'y a rien à creuser ici.';
  const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => WALKABLE[cellAt(g, x + dx, y + dy)]);
  if (!adj) return 'Creuse à côté d\'un couloir existant.';
  return null;
}

export function dig(g, x, y) {
  const err = canDig(g, x, y);
  if (err) return err;
  g.cells[idx(g, x, y)] = g.hidden?.[idx(g, x, y)] || 'floor';
  g.dug++;
  refresh(g);
  return null;
}

// Would blocking these cells cut the last path? Uses a scratch copy of `blocked`.
export function wouldBlock(g, cellsToBlock) {
  const extra = new Set(cellsToBlock);
  return !hasPath(g, (i) => isWalkable(g, i) && !extra.has(i));
}

export function roomCells(g, r) {
  const out = [];
  for (let dy = 0; dy < r.h; dy++) for (let dx = 0; dx < r.w; dx++) out.push(idx(g, r.x + dx, r.y + dy));
  return out;
}

export function fillRock(g, x, y) {
  const i = idx(g, x, y);
  if (g.cells[i] !== 'floor') return 'Seul un sol peut être rebouché.';
  if (g.traps[i] || g.lairs[i]) return 'Retire d\'abord ce qui est posé ici.';
  if (wouldBlock(g, [i])) return 'Impossible : cela bloquerait le dernier chemin vers le Cœur.';
  g.cells[i] = 'rock'; refresh(g); return null;
}
