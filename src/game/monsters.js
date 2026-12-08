// IA des monstres et champions non possédés : laisse autour du repaire.
import { MONSTERS } from '../data/monsters.js';
import { moveToward, pathToward, useSkill, enemiesOf, alliesOf, nearest, canAct } from './combat.js';
import { fight } from './heroes.js';

export const monsterDef = (id) => MONSTERS.find((m) => m.id === id);

export function monsterThink(w, u, dt) {
  if (!canAct(u)) return;
  if (u.st.fear) { const f = u.st.fear.from || u; moveToward(w, u, u.x * 2 - f.x, u.y * 2 - f.y, dt); return; }
  const heal = u.skills.find((s) => s.type === 'heal' && s.t <= 0);
  if (heal && alliesOf(w, u).some((a) => a.hp < a.maxHp * 0.6 && Math.hypot(a.x - u.x, a.y - u.y) < heal.radius) && useSkill(w, u, heal, null)) return;
  const tgt = nearest(enemiesOf(w, u).filter((h) => Math.hypot(h.x - u.home.x, h.y - u.home.y) < u.leash + 1.5), u.x, u.y, 5);
  if (tgt) return fight(w, u, tgt, dt);
  if (Math.hypot(u.home.x - u.x, u.home.y - u.y) > 0.6) pathToward(w, u, u.home.x, u.home.y, dt, 0.8);
}
