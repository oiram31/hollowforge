// Combat : formule de dégâts, états, compétences, déplacements.
import { BALANCE as B } from '../data/balance.js';
import { SUMMONS } from '../data/heroes.js';
import { makeUnit } from './entities.js';
import { isWalkable } from './grid.js';
import { computeFlow, nextStep } from './pathfinding.js';

export function mitigate(raw, armor, res = 0) {
  return raw * (B.armorK / (B.armorK + Math.max(0, armor))) * (1 - Math.min(B.resCap, res));
}

const DOTS = { burn: 'fire', poison: 'poison', bleed: null };

export function applyStatus(u, status, dur, power = 0) {
  if (!status || u.hp <= 0) return;
  if (status === 'fear' && u.st.blessed) return;
  if (u.immune?.includes(status)) return;
  const cur = u.st[status];
  u.st[status] = { t: Math.max(cur?.t || 0, dur), power: Math.max(cur?.power || 0, power) };
}

export function heal(w, u, amount) {
  if (u.hp <= 0) return;
  u.hp = Math.min(u.maxHp, u.hp + amount);
  w.fx.push({ k: 'heal', x: u.x, y: u.y, v: Math.round(amount), t: 0.8 });
}

// opts: { element, trap, status, dur, pure }
export function damage(w, src, tgt, raw, opts = {}) {
  if (tgt.hp <= 0 || tgt.invuln > 0) return 0;
  let dmg = raw;
  let crit = false;
  if (src && !opts.trap && w.rng.next() < src.crit) { dmg *= B.critMult; crit = true; }
  if (src?.def.bonusVs?.includes(tgt.def.id)) dmg *= 1.6;
  if (src && w.possessedId === src.id) dmg *= w.mods.possessedDmg || B.possessedBonus;
  if (opts.trap) dmg *= 1 - (tgt.learned[opts.trap] || 0);
  dmg = opts.pure ? dmg : mitigate(dmg, tgt.armor * (tgt.st.armorBreak ? 0.5 : 1), opts.element ? tgt.res[opts.element] : 0);
  if (tgt.st.shield) dmg *= 1 - tgt.st.shield.power;
  if (tgt.id === w.possessedId) dmg *= B.possessedDefense; // le joueur encaisse moins
  tgt.hp -= dmg;
  if (!opts.silent) tgt.flash = 0.12, w.fx.push({ k: 'dmg', x: tgt.x, y: tgt.y - 0.3, v: Math.round(dmg), crit, team: tgt.team, t: 0.7 });
  if (tgt.team === 1) {
    w.malice = Math.min(B.maliceMax, w.malice + dmg * B.malicePerDamage * (1 + (w.mods.maliceGain || 0)) * (w.curses?.lowMalice ? 0.5 : 1) / w.tier);
    if (opts.trap) { w.stats.trapDamage[opts.trap] = (w.stats.trapDamage[opts.trap] || 0) + dmg; }
  }
  const ls = (src?.lifesteal || 0) + (src && src.id === w.possessedId ? w.mods.possessedLifesteal || 0 : 0);
  if (ls && !opts.silent) heal(w, src, dmg * ls);
  if (opts.status) applyStatus(tgt, opts.status, opts.dur || 2, opts.dotPower ?? (src ? src.dmg * 0.25 : raw * 0.25));
  if (tgt.hp <= 0) w.onDeath(tgt, src, opts);
  return dmg;
}

export function tickStatus(w, u, dt) {
  for (const k in u.st) {
    const s = u.st[k];
    s.t -= dt;
    if (k in DOTS && u.hp > 0) damage(w, s.src || null, u, s.power * dt, { element: DOTS[k], pure: k === 'bleed', silent: true });
    if (s.t <= 0) delete u.st[k];
  }
  // remove the noisy dot numbers: merge into one fx per second would be nicer; keep simple
}

export const speedOf = (u) => u.speed * (u.st.slow ? 0.5 : 1) * (u.st.haste ? 1.4 : 1) * (u.terrainSlow || 1);
export const canAct = (u) => !u.st.stun && u.hp > 0;

export function moveToward(w, u, tx, ty, dt, mult = 1) {
  if (u.st.root || u.st.stun) return;
  const dx = tx - u.x, dy = ty - u.y, l = Math.hypot(dx, dy);
  if (l < 0.02) return;
  const s = Math.min(l, speedOf(u) * dt * mult);
  stepBy(w, u, (dx / l) * s, (dy / l) * s);
}

// Ligne droite praticable ? (trois lignes parallèles pour tenir compte de la largeur du personnage)
function clearLine(g, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.2), px = -(y1 - y0) / (d || 1) * 0.2, py = (x1 - x0) / (d || 1) * 0.2;
  for (let k = 0; k <= n; k++) for (const o of [-1, 0, 1]) {
    const x = x0 + (x1 - x0) * k / n + px * o, y = y0 + (y1 - y0) * k / n + py * o;
    if (!isWalkable(g, Math.floor(y) * g.w + Math.floor(x))) return false;
  }
  return true;
}

// Se déplacer vers une cible en suivant les couloirs (champ de distances vers la case cible, mis en cache).
export function pathToward(w, u, tx, ty, dt, mult = 1) {
  const g = w.g;
  if (u.def.phasing || clearLine(g, u.x, u.y, tx, ty)) return moveToward(w, u, tx, ty, dt, mult);
  const ci = Math.floor(u.y) * g.w + Math.floor(u.x), ti = Math.floor(ty) * g.w + Math.floor(tx);
  if (w.pcVer !== g.version) { w.pc = new Map(); w.pcVer = g.version; }
  let f = w.pc.get(ti);
  if (!f) { f = computeFlow(g, undefined, [ti]); w.pc.set(ti, f); }
  const j = f[ci] > 0 ? nextStep(g, ci, f) : -1;
  if (j < 0) return moveToward(w, u, tx, ty, dt, mult);
  moveToward(w, u, (j % g.w) + 0.5, Math.floor(j / g.w) + 0.5, dt, mult);
}

export function stepBy(w, u, mx, my) {
  if (mx || my) { const l = Math.hypot(mx, my); u.faceX = mx / l; u.faceY = my / l; }
  const g = w.g;
  const ok = (x, y) => {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= g.w || cy >= g.h) return false;
    const i = cy * g.w + cx;
    if (u.def.phasing) return g.cells[i] !== 'wall';
    return isWalkable(g, i);
  };
  const r = 0.22;
  const nx = u.x + mx, ny = u.y + my;
  if (ok(nx + Math.sign(mx) * r, u.y)) u.x = nx;
  if (ok(u.x, ny + Math.sign(my) * r)) u.y = ny;
}

export const enemiesOf = (w, u) => w.units.filter((o) => o.team !== u.team && o.hp > 0 && !o.gone);
export const alliesOf = (w, u) => w.units.filter((o) => o.team === u.team && o.hp > 0 && !o.gone);

export function nearest(list, x, y, maxD = Infinity) {
  let best = null, bd = maxD * maxD;
  for (const o of list) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < bd) { bd = d; best = o; } }
  return best;
}

export function basicAttack(w, u, tgt) {
  u.atkT = u.atkCd * (u.st.haste ? 0.7 : 1); u.swing = 0.2;
  u.faceX = tgt.x - u.x; u.faceY = tgt.y - u.y;
  if (u.def.ranged) {
    shoot(w, u, tgt, u.dmg, { element: u.def.projStatus === 'burn' ? 'fire' : null });
  } else {
    damage(w, u, tgt, u.dmg, u.def.onHit ? { status: u.def.onHit.status, dur: u.def.onHit.dur } : {});
  }
}

export function shoot(w, u, tgt, dmg, opts = {}) {
  const dx = tgt.x - u.x, dy = tgt.y - u.y, l = Math.hypot(dx, dy) || 1;
  w.projs.push({ x: u.x, y: u.y, vx: (dx / l) * 9, vy: (dy / l) * 9, ttl: 1.2, dmg, team: u.team, src: u, hit: new Set(), ...opts });
}

export function tickProjectiles(w, dt) {
  for (const p of w.projs) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.ttl -= dt;
    for (const o of w.units) {
      if (o.team === p.team || o.hp <= 0 || o.gone || p.hit.has(o.id)) continue;
      if ((o.x - p.x) ** 2 + (o.y - p.y) ** 2 < (o.r + 0.1) ** 2) {
        damage(w, p.src, o, p.dmg, p);
        p.hit.add(o.id);
        if (!p.pierce) { p.ttl = 0; break; }
      }
    }
  }
  w.projs = w.projs.filter((p) => p.ttl > 0);
}

// Use a skill. `tgt` may be null for self skills. Returns true if used.
export function useSkill(w, u, s, tgt) {
  if (s.t > 0 || !canAct(u)) return false;
  const P = (s.power || 1) * u.dmg;
  const foes = () => enemiesOf(w, u);
  const inR = (list, x, y, r) => list.filter((o) => (o.x - x) ** 2 + (o.y - y) ** 2 <= r * r);
  switch (s.type) {
    case 'strike':
      if (!tgt || Math.hypot(tgt.x - u.x, tgt.y - u.y) > u.range + 0.6) return false;
      { const d = damage(w, u, tgt, P, { status: s.status, dur: s.dur }); if (s.lifesteal) heal(w, u, d * s.lifesteal); }
      break;
    case 'bolt':
      if (!tgt) return false;
      shoot(w, u, tgt, P, { pierce: s.pierce, status: s.status, dur: s.dur, big: true });
      break;
    case 'aoe': {
      const c = s.at === 'target' && tgt ? tgt : u;
      if (s.at === 'target' && (!tgt || Math.hypot(tgt.x - u.x, tgt.y - u.y) > Math.max(u.range, 2) + 1)) return false;
      for (const o of inR(foes(), c.x, c.y, s.radius)) damage(w, u, o, P, { status: s.status, dur: s.dur, element: s.status === 'burn' ? 'fire' : null });
      w.fx.push({ k: 'ring', x: c.x, y: c.y, r: s.radius, color: s.status === 'burn' ? '#ff8a2a' : '#fff', t: 0.35 });
      break;
    }
    case 'heal': {
      const hurt = inR(alliesOf(w, u), u.x, u.y, s.radius).filter((o) => o.hp < o.maxHp * 0.8);
      if (!hurt.length) return false;
      for (const o of hurt) heal(w, o, u.dmg * s.power * 1.5);
      w.fx.push({ k: 'ring', x: u.x, y: u.y, r: s.radius, color: '#7fd34a', t: 0.4 });
      break;
    }
    case 'buff':
      for (const o of inR(alliesOf(w, u), u.x, u.y, s.radius || 0.1)) {
        if (s.status === 'blessed') delete o.st.fear;
        if (s.status === 'dispel') w.zones = w.zones.filter((z) => z.k !== 'web');
        else applyStatus(o, s.status, s.dur);
      }
      if (!s.radius) applyStatus(u, s.status, s.dur);
      break;
    case 'summon': {
      const def = SUMMONS.find((d) => d.id === s.unit);
      for (let k = 0; k < s.count; k++) {
        const m = makeUnit(def, { team: u.team, level: u.level, kind: 'summon', x: u.x + (w.rng.next() - 0.5) * 0.6, y: u.y + (w.rng.next() - 0.5) * 0.6 });
        m.leash = 99; w.addUnit(m);
      }
      break;
    }
    case 'dash': {
      const dx = (tgt ? tgt.x - u.x : u.faceX), dy = (tgt ? tgt.y - u.y : u.faceY), l = Math.hypot(dx, dy) || 1;
      const d = Math.min(s.dist, tgt ? l - 0.5 : s.dist);
      for (let k = 0; k < 8; k++) stepBy(w, u, (dx / l) * d / 8, (dy / l) * d / 8);
      if (s.power && tgt && Math.hypot(tgt.x - u.x, tgt.y - u.y) < u.range + 0.6) damage(w, u, tgt, P);
      break;
    }
    case 'web':
      if (!tgt) return false;
      w.zones.push({ k: 'web', x: tgt.x, y: tgt.y, r: s.radius, t: s.dur + 2, team: u.team });
      break;
    case 'shield': applyStatus(u, 'shield', s.dur, s.power); break;
    case 'taunt':
      for (const o of inR(foes(), u.x, u.y, s.radius)) { o.st.taunted = { t: s.dur, by: u }; }
      break;
    case 'fear':
      for (const o of inR(foes(), u.x, u.y, s.radius)) { applyStatus(o, 'fear', s.dur); if (o.st.fear) o.st.fear.from = u; }
      w.fx.push({ k: 'ring', x: u.x, y: u.y, r: s.radius, color: '#a66cff', t: 0.4 });
      break;
    case 'disarm': {
      let any = false;
      for (const t of w.traps) if ((t.x - u.x) ** 2 + (t.y - u.y) ** 2 <= s.radius ** 2 && t.off <= 0) { t.off = s.dur; any = true; }
      if (!any) return false;
      w.fx.push({ k: 'ring', x: u.x, y: u.y, r: s.radius, color: '#c97a3a', t: 0.4 });
      break;
    }
    default: return false;
  }
  s.t = s.cd * (u.cdMult || 1);
  u.swing = 0.25;
  return true;
}
