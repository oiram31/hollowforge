// Pièges en raid. trap = { def, i, x, y, lvl, t (recharge), off (désamorcé) }.
import { BALANCE as B } from '../data/balance.js';
import { TRAPS } from '../data/traps.js';
import { damage, applyStatus } from './combat.js';

export const trapDef = (id) => TRAPS.find((t) => t.id === id);
export const trapDamage = (def, lvl, mods = {}) => def.dmg * B.trapLevelGrowth ** (lvl - 1) * (mods.trapDmg || 1) * (mods['trap_' + def.id] || 1);

function victims(w, t) {
  const R = t.def.radius;
  return w.units.filter((u) => {
    if (u.team !== 1 || u.hp <= 0 || u.gone) return false;
    if (t.def.place === 'floor' && u.def.avoidsFloorTraps && !t.def.pulse) return false;
    if (t.def.beam) return (Math.abs(u.x - t.x) < 0.6 || Math.abs(u.y - t.y) < 0.6) && Math.hypot(u.x - t.x, u.y - t.y) < R;
    return (u.x - t.x) ** 2 + (u.y - t.y) ** 2 <= R * R;
  });
}

export function fireTrap(w, t) {
  const v = victims(w, t);
  const dmg = trapDamage(t.def, t.lvl, w.mods) * (t.boost || 1);
  for (const u of v) {
    if (dmg > 0) damage(w, null, u, dmg, { trap: t.def.id, element: t.def.element, status: t.def.id === 'spikes' && w.mods.spikesBurn ? 'burn' : t.def.status, dur: t.def.dur || 3, dotPower: dmg * 0.3 });
    else applyStatus(u, t.def.status, t.def.dur);
  }
  if (t.def.cloud) w.zones.push({ k: 'cloud', x: t.x, y: t.y, r: t.def.radius, t: t.def.cloud, dps: dmg, trap: t.def.id, team: 0 });
  w.fx.push({ k: 'trap', x: t.x, y: t.y, r: t.def.radius, id: t.def.id, beam: t.def.beam, t: 0.3 });
  t.t = t.def.cd * (w.mods.trapCd || 1) * (t.def.active ? w.mods.activeCd || 1 : 1);
  return v.length;
}

export function tickTraps(w, dt) {
  for (const t of w.traps) {
    t.t -= dt; t.off -= dt;
    if (t.off > 0 || t.t > 0 || t.def.active || t.def.soulbind) continue;
    if (victims(w, t).length) fireTrap(w, t);
  }
}

// Totem lieur à proximité ? (pour l'achèvement à 50 %)
export function soulbindNear(w, u) {
  return w.traps.some((t) => t.def.soulbind && t.off <= 0 && (t.x - u.x) ** 2 + (t.y - u.y) ** 2 <= t.def.radius ** 2);
}
