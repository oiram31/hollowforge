// Possession : jauge d'Emprise, contrôle du corps possédé, bot de test.
import { BALANCE as B } from '../data/balance.js';
import { stepBy, speedOf, useSkill, basicAttack, enemiesOf, nearest, canAct } from './combat.js';

export const possessed = (w) => w.units.find((u) => u.id === w.possessedId && u.hp > 0 && !u.gone) || null;

export function possess(w, id) {
  const u = w.units.find((o) => o.id === id);
  if (!u || u.team !== 0 || u.hp <= 0 || u.broken) return 'Ce corps ne peut pas être possédé.';
  if (w.swapCd > 0) return 'Changement de corps en recharge.';
  if (w.gauge < 10) return 'Jauge d\'Emprise trop basse.';
  w.possessedId = id; w.swapCd = B.swapCooldown * (w.mods.swapMult || 1);
  w.fx.push({ k: 'ring', x: u.x, y: u.y, r: 1, color: '#3cdce6', t: 0.5 });
  return null;
}

export const release = (w) => { w.possessedId = null; };

export function tickPossession(w, dt) {
  w.swapCd = Math.max(0, w.swapCd - dt);
  const u = possessed(w);
  if (!u) { w.possessedId = null; w.gauge = Math.min(B.gaugeMax, w.gauge + B.gaugeRegen * dt); return; }
  const striking = w.mods.noDrainWhileStriking && u.swing > 0;
  if (!striking) w.gauge -= B.gaugeDrain * (w.mods.gaugeDrain || 1) * (w.curses?.shortPossess ? 3 : 1) * dt;
  if (w.gauge <= 0) { w.gauge = 0; release(w); }
}

// ctl = { mx, my, attack, skill1, skill2, dodge }
export function controlPossessed(w, ctl, dt) {
  const u = possessed(w);
  if (!u || !canAct(u)) return;
  u.dodgeT = Math.max(0, (u.dodgeT || 0) - dt);
  if (ctl.dodge && u.dodgeT <= 0) {
    const l = Math.hypot(ctl.mx, ctl.my);
    const dx = l ? ctl.mx / l : u.faceX, dy = l ? ctl.my / l : u.faceY;
    for (let k = 0; k < 8; k++) stepBy(w, u, dx * B.dodgeDist / 8, dy * B.dodgeDist / 8);
    u.dodgeT = B.dodgeCooldown; u.invuln = 0.5;
    if (w.mods.dodgeWeb) w.zones.push({ k: 'web', x: u.x, y: u.y, r: 1.2, t: 3, team: 0 });
  }
  if (!u.st.root) stepBy(w, u, ctl.mx * speedOf(u) * dt, ctl.my * speedOf(u) * dt);
  const foes = enemiesOf(w, u);
  const tgt = nearest(foes, u.x, u.y, Math.max(u.range, 2) + 2.5);
  if (ctl.skill1) useSkill(w, u, u.skills[0], tgt);
  if (ctl.skill2) useSkill(w, u, u.skills[1], tgt);
  if (ctl.attack && tgt && u.atkT <= 0 && Math.hypot(tgt.x - u.x, tgt.y - u.y) <= u.range + tgt.r + 0.2) basicAttack(w, u, tgt);
}

// Bot moyen : va vers le héros le plus proche, frappe, compétences dès que prêtes.
export function botControl(w, skill = 1) {
  const u = possessed(w);
  const ctl = { mx: 0, my: 0, attack: true, skill1: false, skill2: false, dodge: false };
  if (!u) return ctl;
  const tgt = nearest(enemiesOf(w, u), u.x, u.y);
  if (!tgt) return ctl;
  const d = Math.hypot(tgt.x - u.x, tgt.y - u.y);
  if (d > u.range * 0.9 + tgt.r) { ctl.mx = (tgt.x - u.x) / d; ctl.my = (tgt.y - u.y) / d; }
  ctl.skill1 = w.rng.next() < 0.04 * skill; ctl.skill2 = w.rng.next() < 0.04 * skill;
  ctl.dodge = u.hp < u.maxHp * 0.3 && w.rng.next() < 0.02 * skill;
  return ctl;
}
