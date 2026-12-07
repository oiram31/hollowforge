// Sorts du Seigneur (vue du Seigneur), payés en Malveillance.
import { BALANCE as B } from '../data/balance.js';
import { MONSTERS } from '../data/monsters.js';
import { damage, nearest } from './combat.js';
import { makeUnit } from './entities.js';
import { wouldBlock, refresh } from './grid.js';
import { fireTrap } from './traps.js';

export const SPELLS = [
  { id: 'shadowbolt', name: 'Éclair d\'ombre' },
  { id: 'bonewall', name: 'Mur d\'os' },
  { id: 'horde', name: 'Appel de la horde' },
];

export function castSpell(w, id, x, y) {
  const S = B.spells[id];
  const cost = S.cost * (w.mods.spellCost || 1);
  if (w.malice < cost) return 'Pas assez de Malveillance.';
  const g = w.g;
  if (id === 'shadowbolt') {
    const t = nearest(w.units.filter((u) => u.team === 1 && u.hp > 0 && !u.gone), x, y);
    if (!t) return 'Aucune cible.';
    damage(w, null, t, S.dmg * w.tier * (1 + 0.03 * w.level) * (w.mods.spellDmg || 1), { element: 'shadow' });
    w.fx.push({ k: 'bolt', x: t.x, y: t.y, t: 0.4 });
  } else if (id === 'bonewall') {
    const i = Math.floor(y) * g.w + Math.floor(x);
    if (!['floor', 'water', 'ice'].includes(g.cells[i]) || g.tempBlocks.includes(i)) return 'Il faut viser un couloir.';
    if (w.units.some((u) => u.hp > 0 && Math.floor(u.x) === i % g.w && Math.floor(u.y) === Math.floor(i / g.w))) return 'Quelqu\'un se tient là.';
    if (wouldBlock(g, [i])) return 'Ce mur bloquerait le dernier chemin.';
    g.tempBlocks.push(i); refresh(g);
    w.walls.push({ i, t: S.dur + (w.mods.wallDur || 0) });
  } else if (id === 'horde') {
    const def = MONSTERS[0];
    for (let k = 0; k < S.count + (w.mods.hordeExtra || 0); k++) {
      const m = makeUnit(def, { team: 0, level: 1, growth: 1, hpMult: w.tier * 1.5, dmgMult: w.tier * 1.5, kind: 'monster', x: g.heart.x + 1 + (k - 1) * 0.5, y: g.heart.y - 0.5 });
      m.home = { x: m.x, y: m.y }; m.leash = 6; m.temp = 20; w.addUnit(m);
    }
  }
  w.malice -= cost;
  return null;
}

export function tickWalls(w, dt) {
  let changed = false;
  for (const wl of w.walls) { wl.t -= dt; if (wl.t <= 0) { w.g.tempBlocks = w.g.tempBlocks.filter((i) => i !== wl.i); changed = true; } }
  if (changed) { w.walls = w.walls.filter((wl) => wl.t > 0); refresh(w.g); }
}

export function triggerTrap(w, trap) {
  if (!trap.def.active) return 'Ce piège est automatique.';
  if (trap.t > 0) return 'Piège en recharge.';
  if (trap.off > 0) return 'Piège désamorcé.';
  fireTrap(w, trap);
  return null;
}
