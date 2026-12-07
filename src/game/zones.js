// Création du donjon de chaque zone (terrain spécial) + donjon de référence pour les tests.
import { ZONES } from '../data/zones.js';
import { makeGrid, refresh, idx } from './grid.js';
import { makeRng } from '../core/rng.js';

export function zoneGrid(zone, seed = zone) {
  const z = ZONES[zone - 1];
  const w = z.w, h = z.h;
  const entrances = z.entrances === 2 ? [3, w - 4] : [Math.floor(w / 2)];
  const rng = makeRng(seed * 977);
  const terrain = [];
  if (z.terrain) {
    // taches de terrain dans la roche : deviennent visibles en creusant (eau/glace/lave/racines)
    for (let k = 0; k < 10; k++) {
      const x = rng.int(1, w - 2), y = rng.int(3, h - 5);
      const t = z.terrain === 'crystal' ? 'floor' : z.terrain === 'roots' ? 'roots' : z.terrain;
      terrain.push([y * w + x, t === 'floor' ? 'rock' : t]);
    }
  }
  const g = makeGrid(w, h, { entrances });
  // terrain placé hors du couloir de départ
  for (const [i, t] of terrain) if (g.cells[i] === 'rock') g.cells[i] = t === 'roots' ? 'roots' : 'rock:' + t;
  // 'rock:water' = roche qui donnera de l'eau une fois creusée
  for (let i = 0; i < g.cells.length; i++) if (g.cells[i].startsWith('rock:')) { g.hidden = g.hidden || {}; g.hidden[i] = g.cells[i].slice(5); g.cells[i] = 'rock'; }
  g.zone = zone;
  refresh(g);
  return g;
}

// Donjon de référence : couloir en zigzag, pieux, lames et repaires de squelettes/goules.
export function referenceDungeon(zone) {
  const g = zoneGrid(zone);
  if (g.entrances.length > 1) {
    for (const ex of g.entrances) {
      for (const y of [5, 9, 13]) g.traps[idx(g, ex, y)] = { id: y === 9 ? 'pendulum' : 'spikes' };
      g.lairs[idx(g, ex, 7)] = { id: 'skeleton' }; g.lairs[idx(g, ex, 11)] = { id: 'ghoul' };
    }
    refresh(g);
    return g;
  }
  const cx = Math.floor(g.w / 2);
  for (let y = 3; y <= 12; y++) g.cells[idx(g, cx - 2, y)] = 'floor';
  for (const x of [cx - 1, cx - 2]) { g.cells[idx(g, x, 3)] = 'floor'; g.cells[idx(g, x, 12)] = 'floor'; }
  for (let y = 4; y <= 11; y++) g.cells[idx(g, cx, y)] = 'rock';
  g.traps[idx(g, cx - 2, 5)] = { id: 'spikes' };
  g.traps[idx(g, cx - 2, 8)] = { id: 'pendulum' };
  g.traps[idx(g, cx - 2, 11)] = { id: 'spikes' };
  g.lairs[idx(g, cx - 2, 7)] = { id: 'skeleton' };
  g.lairs[idx(g, cx, 14)] = { id: 'ghoul' };
  g.traps[idx(g, cx - 2, 4)] = { id: 'pit' };
  g.lairs[idx(g, cx - 1, 12)] = { id: 'spider' };
  refresh(g);
  return g;
}
