// Héros : génération des groupes et IA par liste de priorités.
import { HEROES } from '../data/heroes.js';
import { ZONES, zoneLevel, BOSS_RAID } from '../data/zones.js';
import { BALANCE as B } from '../data/balance.js';
import { nextStep } from './pathfinding.js';
import { moveToward, pathToward, useSkill, basicAttack, enemiesOf, alliesOf, nearest, canAct } from './combat.js';

export const heroDef = (id) => HEROES.find((h) => h.id === id);

// Retourne une liste de groupes ; chaque héros = { cls, level, guild, boss?, traits? }.
export function makeGroups(rng, zone, raidIndex, { renown = 0, adapt = {}, levelBonus = 0, story = true } = {}) {
  const z = ZONES[zone - 1];
  const base = zoneLevel(zone, raidIndex) + Math.floor(renown * B.renownLevelBonus) + levelBonus;
  // nombre total de héros lissé : ×heroCountGrowth par raid, réparti en groupes de 4 au plus
  const total = Math.round(B.heroCountBase * B.heroCountGrowth ** raidIndex) + (rng.chance(renown * B.renownCountBonus) ? 1 : 0);
  const nGroups = Math.ceil(total / 4);
  const maxAdapt = Math.max(0, ...Object.values(adapt));
  const groups = [];
  for (let g = 0; g < nGroups; g++) {
    const grp = [];
    const size = Math.floor(total / nGroups) + (g < total % nGroups ? 1 : 0);
    for (let k = 0; k < size; k++) {
      let cls = rng.pick(z.classes);
      if (z.classes.includes('trapbreaker') && rng.chance(maxAdapt * 1.2)) cls = 'trapbreaker';
      grp.push({ cls, level: Math.max(1, base + rng.int(-1, 1)), guild: heroDef(cls).guild });
    }
    groups.push(grp);
  }
  if (story && raidIndex === BOSS_RAID) {
    const b = z.boss;
    const last = [{ cls: b.cls, level: base + 2, guild: heroDef(b.cls).guild, boss: b }];
    if (b.company) for (let k = 0; k < 3; k++) last.push({ cls: rng.pick(['warrior', 'cleric', 'archer']), level: base + 1, guild: 'dawn', elite: true, tint: '#ffd24a' });
    if (b.company) last.push({ cls: b.company.cls, level: base + 2, guild: 'dawn', boss: b.company });
    groups.push(last);
  }
  return groups;
}

function flowTarget(w, u) {
  const g = w.g, cx = Math.floor(u.x), cy = Math.floor(u.y);
  const i = cy * g.w + cx;
  const j = g.flow[i] >= 0 ? nextStep(g, i) : -1;
  if (j < 0) return { x: g.heart.x + 1, y: g.heart.y + 1 };
  return { x: (j % g.w) + 0.5, y: Math.floor(j / g.w) + 0.5 };
}

function fleeTarget(w, u) {
  // walk up the flow field toward the entrance
  const g = w.g, cx = Math.floor(u.x), cy = Math.floor(u.y), i = cy * g.w + cx;
  let best = i, bd = g.flow[i];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const j = (cy + dy) * g.w + cx + dx;
    if (g.flow[j] > bd) { bd = g.flow[j]; best = j; }
  }
  return { x: (best % g.w) + 0.5, y: Math.floor(best / g.w) + 0.5 };
}

export function fight(w, u, tgt, dt) {
  const d = Math.hypot(tgt.x - u.x, tgt.y - u.y);
  for (const s of u.skills) if (s.t <= 0 && s.type !== 'heal' && s.type !== 'disarm' && d < Math.max(u.range, 2.5) + 0.5 && w.rng.next() < 0.05) useSkill(w, u, s, tgt);
  if (d > u.range + tgt.r) pathToward(w, u, tgt.x, tgt.y, dt);
  else if (u.atkT <= 0) basicAttack(w, u, tgt);
}

export function heroThink(w, u, dt) {
  if (!canAct(u)) return;
  if (u.boss) w.bossThink(u, dt);
  const foes = enemiesOf(w, u);
  if (u.st.fear) { const f = u.st.fear.from || u; moveToward(w, u, u.x * 2 - f.x, u.y * 2 - f.y, dt); return; }
  if (u.st.confuse) { u.wander = u.wander || w.rng.next() * 6.28; u.wander += dt * 3; moveToward(w, u, u.x + Math.cos(u.wander), u.y + Math.sin(u.wander), dt, 0.7); return; }
  // 1. soigner
  const heal = u.skills.find((s) => s.type === 'heal' && s.t <= 0);
  if (heal && alliesOf(w, u).some((a) => a.hp < a.maxHp * 0.4 && Math.hypot(a.x - u.x, a.y - u.y) < heal.radius) && useSkill(w, u, heal, null)) return;
  // 2. fuir si seul et < 20 %
  const allies = alliesOf(w, u).filter((a) => a !== u && Math.hypot(a.x - u.x, a.y - u.y) < 4);
  if (u.hp < u.maxHp * 0.2 && !allies.length && !u.boss) {
    u.fleeing = true;
    const t = fleeTarget(w, u); moveToward(w, u, t.x, t.y, dt);
    if (w.g.entrances.includes(Math.floor(u.y) * w.g.w + Math.floor(u.x))) w.escape(u);
    return;
  }
  // 3. provoqué
  if (u.st.taunted && u.st.taunted.by.hp > 0) return fight(w, u, u.st.taunted.by, dt);
  // 4. corps possédé à portée (ou toujours, pour le trait « vise le possédé »)
  const pos = w.units.find((o) => o.id === w.possessedId && o.hp > 0);
  if (pos && Math.hypot(pos.x - u.x, pos.y - u.y) < (u.traits?.includes('hunter') ? 8 : 3.5) && (w.focus < B.possessedFocusMax || u.traits?.includes('hunter'))) { w.focus++; return fight(w, u, pos, dt); }
  // 5. monstre à portée
  const near = nearest(foes, u.x, u.y, u.def.ranged ? 4 : 2.6);
  if (near) return fight(w, u, near, dt);
  // 6. désamorcer
  const dis = u.skills.find((s) => s.type === 'disarm' && s.t <= 0);
  if (dis && useSkill(w, u, dis, null)) return;
  // 7. piller (voleurs)
  if (u.def.pillager) {
    const room = w.pillageTarget(u);
    if (room) { if (room.arrived) w.pillage(u, room.room); else pathToward(w, u, room.x, room.y, dt); return; }
  }
  // 8. suivre le champ de flux
  const t = flowTarget(w, u);
  moveToward(w, u, t.x, t.y, dt);
}
