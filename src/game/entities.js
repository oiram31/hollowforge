// Création des personnages. team 0 = donjon (monstres, champions), team 1 = héros.
import { BALANCE as B } from '../data/balance.js';

let nextId = 1;
export const resetIds = () => { nextId = 1; };

export function makeUnit(def, { team, level = 1, kind, x = 0, y = 0, hpMult = 1, dmgMult = 1, growth = B.heroGrowth, extra = {} }) {
  const scale = growth ** (level - 1);
  const maxHp = def.hp * scale * hpMult;
  return {
    id: nextId++, def, kind, team, level, x, y, px: x, py: y, r: def.elite || extra.boss ? 0.42 : 0.3,
    hp: maxHp, maxHp, dmg: def.dmg * scale * dmgMult, armor: def.armor + (extra.armor || 0),
    res: { fire: 0, cold: 0, poison: 0, shadow: 0, ...(def.res || {}), ...(extra.res || {}) },
    speed: def.speed, range: def.range, atkCd: def.atkCd, atkT: 0.5,
    skills: (def.skills || []).map((s) => ({ ...s, t: s.cd * 0.5 })),
    st: {}, faceX: 0, faceY: 1, flash: 0, swing: 0, home: { x, y }, leash: 3.5, learned: {},
    crit: B.critChance + (extra.crit || 0), lifesteal: extra.lifesteal || 0,
    ...extra,
  };
}
