// Salles : pose, Emprise, bonus d'adjacence, production de fin de raid.
import { ROOMS } from '../data/rooms.js';
import { TRAPS } from '../data/traps.js';
import { MONSTERS } from '../data/monsters.js';
import { BALANCE as B } from '../data/balance.js';
import { idx, inside, cellAt, roomCells, wouldBlock, refresh, WALKABLE } from './grid.js';

export const roomDef = (id) => ROOMS.find((r) => r.id === id);

const touches = (g, a, b) => {
  const A = roomCells(g, a), Bc = roomCells(g, b);
  return A.some((i) => Bc.some((j) => Math.abs((i % g.w) - (j % g.w)) + Math.abs(Math.floor(i / g.w) - Math.floor(j / g.w)) === 1));
};
const near = (g, r, i, d = 1) => roomCells(g, r).some((c) => Math.abs((c % g.w) - (i % g.w)) <= d && Math.abs(Math.floor(c / g.w) - Math.floor(i / g.w)) <= d);

export function empriseUsed(g) {
  let n = 0;
  for (const t of Object.values(g.traps)) n += TRAPS.find((d) => d.id === t.id).emprise;
  for (const l of Object.values(g.lairs)) n += 4;
  for (const r of g.rooms) n += roomDef(r.id).emprise;
  return n;
}

export function shrineBonus(g) {
  let n = 0;
  for (const r of g.rooms) if (r.id === 'shrine') n += 6 * (g.rooms.some((o) => o !== r && o.id === 'shrine' && touches(g, r, o)) ? 0.9 : 1);
  return Math.floor(n);
}

// Pose d'une salle (coin haut-gauche x,y) sur de la roche ou du sol libre ; doit toucher un couloir.
export function canPlaceRoom(g, id, x, y) {
  const d = roomDef(id);
  const r = { id, x, y, w: d.w, h: d.h };
  const cells = [];
  for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) {
    if (!inside(g, x + dx, y + dy)) return 'Hors du donjon.';
    const c = cellAt(g, x + dx, y + dy), i = idx(g, x + dx, y + dy);
    if (!['rock', 'floor'].includes(c) || g.traps[i] || g.lairs[i] || g.rooms.some((o) => roomCells(g, o).includes(i))) return 'Il faut de la place libre (roche ou sol vide).';
    cells.push(i);
  }
  const adj = cells.some((i) => [1, -1, g.w, -g.w].some((o) => WALKABLE[g.cells[i + o]] && !cells.includes(i + o)));
  if (!adj) return 'Une salle doit toucher un couloir.';
  if (wouldBlock(g, cells)) return 'Impossible : cela bloquerait le dernier chemin vers le Cœur.';
  return { r, cells };
}

export function placeRoom(g, id, x, y) {
  const res = canPlaceRoom(g, id, x, y);
  if (typeof res === 'string') return res;
  for (const i of res.cells) if (g.cells[i] === 'rock') g.cells[i] = 'floor';
  g.rooms.push(res.r); refresh(g); return null;
}

// Production de fin de raid. pillagedKeys = Set de clés pillées.
export function roomIncome(g, pillaged = new Set(), mods = {}) {
  const out = { bones: 0, gold: 0, research: 0, soulChance: 0 };
  const pathLen = (r) => {
    const cells = roomCells(g, r);
    let best = 1e9;
    for (const i of cells) for (const o of [1, -1, g.w, -g.w]) { const d = g.flow[i + o]; if (d >= 0) best = Math.min(best, (g.flow[g.entrances[0]] || 0) - d); }
    return best;
  };
  for (const r of g.rooms) {
    const key = r.id + r.x + ',' + r.y, robbed = pillaged.has(key);
    if (r.id === 'ossuary') { const n = Math.min(2, g.rooms.filter((o) => o !== r && o.id === 'ossuary' && touches(g, r, o)).length); out.bones += 15 * (1 + 0.25 * n) * (robbed ? 0.5 : 1); }
    if (r.id === 'treasury') out.gold += 60 * (robbed ? 0.5 : 1.5);
    if (r.id === 'library') out.research += 4 * (pathLen(r) > 12 ? 1.2 : 1);
    if (r.id === 'altar') out.soulChance += 0.05 + (Object.entries(g.traps).some(([i, t]) => t.id === 'soulbind' && near(g, r, +i, 1)) ? 0.1 : 0);
  }
  out.bones *= mods.roomYield || 1; out.gold *= mods.roomYield || 1; out.research *= mods.roomYield || 1;
  return out;
}

export function canPlaceTrap(g, id, x, y) {
  const d = TRAPS.find((t) => t.id === id), i = idx(g, x, y), c = cellAt(g, x, y);
  if (g.traps[i] || g.lairs[i] || g.rooms.some((r) => roomCells(g, r).includes(i))) return 'Case déjà occupée.';
  if (d.place === 'floor') { if (!['floor', 'water', 'ice'].includes(c)) return 'Ce piège se pose sur un sol de couloir.'; }
  else if (c !== 'rock' || ![1, -1, g.w, -g.w].some((o) => WALKABLE[g.cells[i + o]])) return 'Ce piège se pose dans la roche, contre un couloir.';
  return null;
}

export function canPlaceLair(g, id, x, y) {
  const i = idx(g, x, y), c = cellAt(g, x, y);
  if (g.traps[i] || g.lairs[i]) return 'Case déjà occupée.';
  if (!['floor', 'water', 'ice'].includes(c)) return 'Un repaire se pose sur un sol de couloir.';
  return null;
}

export const lairDef = (id) => MONSTERS.find((m) => m.id === id);
export const upgradeCost = (base, lvl) => Math.round(base * B.upgradeCostGrowth ** lvl);
