// Monde d'un raid : création, pas de simulation (60 Hz), fin de raid. Aucun DOM.
import { BALANCE as B } from '../data/balance.js';
import { SUMMONS } from '../data/heroes.js';
import { ZONES } from '../data/zones.js';
import { makeRng } from '../core/rng.js';
import { makeUnit } from './entities.js';
import { refresh, roomCells, isWalkable } from './grid.js';
import { computeFlow, nextStep } from './pathfinding.js';
import { tickStatus, tickProjectiles, damage, enemiesOf, applyStatus } from './combat.js';
import { heroThink, heroDef } from './heroes.js';
import { monsterThink, monsterDef } from './monsters.js';
import { tickTraps, trapDef, soulbindNear } from './traps.js';
import { tickPossession, controlPossessed, possess, release } from './possession.js';
import { tickWalls } from './lordspells.js';

const cellCenter = (g, i) => ({ x: (i % g.w) + 0.5, y: Math.floor(i / g.w) + 0.5 });
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function adjacentWalkable(g, cells) {
  const out = [];
  for (const i of cells) for (const [dx, dy] of DIRS) {
    const j = i + dx + dy * g.w;
    if (isWalkable(g, j) && !out.includes(j)) out.push(j);
  }
  return out;
}

// opts: { grid, groups, zone, seed, trapLevels, monsterRanks, champions, mods, level, heartLevel, startId, curses, tier }
export function createRaid(opts) {
  const g = opts.grid;
  g.tempBlocks = []; refresh(g);
  const zone = opts.zone || 1;
  const tier = opts.tier ?? B.heroGrowth ** (10 * (zone - 1));
  const w = {
    g, zone, tier, rng: makeRng(opts.seed || 1), t: 0, units: [], projs: [], zones: [], fx: [], walls: [],
    mods: { ...(opts.mods || {}) }, curses: opts.curses || {}, level: opts.level || 1,
    possessedId: null, gauge: B.gaugeMax, malice: 0, swapCd: 0,
    waves: opts.groups, waveIdx: 0, waveT: 0, result: null, heartSec: B.heartSeconds + 0.3 * ((opts.heartLevel || 1) - 1) + (opts.mods?.heartBonus || 0),
    heartProgress: 0, pillaged: new Set(),
    stats: { kills: 0, finished: 0, fled: 0, souls: {}, uniqueSouls: [], bones: 0, gold: 0, loot: [], trapDamage: {}, heartTouched: false, champXp: {}, brokenChampions: [], heroesSeen: [], lordXp: 0, avengersBeaten: [], freed: [] },
  };
  w.addUnit = (u) => { w.units.push(u); return u; };
  // pièges
  w.traps = Object.entries(g.traps).map(([i, t]) => {
    const c = cellCenter(g, +i);
    return { def: trapDef(t.id), i: +i, x: c.x, y: c.y, lvl: opts.trapLevels?.[t.id] || 1, t: 0, off: 0, boost: 1 };
  });
  if (w.curses.trapsWeak) for (const t of w.traps) t.boost = 0.7;
  // salles pillables : champ de flux par salle
  w.rooms = g.rooms.map((r) => {
    const cells = roomCells(g, r);
    const adj = adjacentWalkable(g, cells);
    return { ...r, flow: computeFlow(g, undefined, adj), adj };
  });
  // repaires
  const pitBonus = (i) => g.rooms.filter((r) => r.id === 'lair_pit').some((r) => roomCells(g, r).some((c) => Math.abs((c % g.w) - (i % g.w)) <= 1 && Math.abs(Math.floor(c / g.w) - Math.floor(i / g.w)) <= 1)) ? 1 : 0;
  for (const [i, l] of Object.entries(g.lairs)) {
    const def = monsterDef(l.id), c = cellCenter(g, +i);
    const rank = opts.monsterRanks?.[l.id] || 1;
    const n = def.lairCount + pitBonus(+i) + (w.mods.lairExtra || 0);
    for (let k = 0; k < n; k++) {
      const m = makeUnit(def, { team: 0, level: rank, kind: 'monster', growth: B.monsterRankGrowth, x: c.x + (k - (n - 1) / 2) * 0.35, y: c.y,
        hpMult: tier * (w.mods.monsterHp || 1), dmgMult: tier * (w.mods.monsterDmg || 1) });
      m.home = { x: c.x, y: c.y }; m.leash = 3.5 + (w.mods.leash || 0);
      w.addUnit(m);
    }
  }
  // champions : près des cryptes, sinon près du Cœur
  const crypts = w.rooms.filter((r) => r.id === 'crypt');
  const spots = crypts.length ? crypts.flatMap((r) => r.adj) : adjacentWalkable(g, [g.heart.y * g.w + g.heart.x]);
  (opts.champions || []).forEach((ch, k) => {
    const c = cellCenter(g, spots[k % spots.length] ?? g.entrances[0]);
    const def = heroDef(ch.cls);
    const st = ch.stats || {};
    const u = makeUnit(def, { team: 0, level: ch.level, kind: 'champion', x: c.x, y: c.y, hpMult: (1 + (st.hp || 0)) * (w.mods.championHp || 1), dmgMult: (1 + (st.dmg || 0)) * (w.mods.championDmg || 1),
      extra: { armor: st.armor || 0, res: st.res, crit: st.crit || 0, lifesteal: st.lifesteal || 0, uid: ch.uid, name: ch.name, legend: ch.legend, cdMult: 1 - (st.cdr || 0), dungeon: st.dungeon || {} } });
    u.leash = 5; u.speed *= 1 + (st.speed || 0);
    w.addUnit(u);
  });
  // corps de départ
  const start = w.units.find((u) => u.uid && u.uid === opts.startId) || w.units.find((u) => u.def.id === opts.startId) || w.units.find((u) => u.kind === 'champion') || w.units[0];
  if (start) w.possessedId = start.id;
  // dungeon affixes from champions (trap bonus near champion etc.) are applied in tickTraps via t.boost
  w.onDeath = (u, src, o) => onDeath(w, u, src, o);
  w.escape = (u) => { u.gone = true; w.stats.fled++; };
  w.pillageTarget = (u) => pillageTarget(w, u);
  w.pillage = (u, room) => { w.pillaged.add(room.id + room.x + ',' + room.y); w.stats.pillaged = (w.stats.pillaged || 0) + 1; w.fx.push({ k: 'ring', x: u.x, y: u.y, r: 1, color: '#ffd84a', t: 0.5 }); };
  w.bossThink = (u, dt) => bossThink(w, u, dt);
  spawnWave(w);
  return w;
}

function spawnWave(w) {
  const grp = w.waves[w.waveIdx++];
  if (!grp) return;
  const g = w.g;
  grp.forEach((h, k) => {
    const e = g.entrances[k % g.entrances.length];
    const c = cellCenter(g, e + g.w);
    const def = heroDef(h.cls);
    const boss = h.boss;
    const u = makeUnit(def, { team: 1, level: h.level, kind: 'hero', x: c.x + ((k % 3) - 1) * 0.3, y: c.y - 0.3 + Math.floor(k / 3) * 0.2,
      hpMult: (boss ? boss.hp : h.elite ? 2.5 : h.avenger ? 3 : 1) * (w.mods.heroHp || 1) * (w.curses.heroHp || 1), dmgMult: (boss ? boss.dmg : h.elite ? 1.5 : h.avenger ? 1.6 : 1) * (w.curses.heroDmg || 1),
      extra: { boss, guild: h.guild, traits: h.traits || [], avenger: h.avenger, name: h.name, tint: h.tint, elite: h.elite, gear: h.gear || [], phase: 0, bossT: 3 } });
    for (const [trap, v] of Object.entries(h.learned || {})) u.learned[trap] = v;
    if (w.curses.heroSpeed) u.speed *= w.curses.heroSpeed;
    applyTraits(u);
    w.addUnit(u);
    w.stats.heroesSeen.push(h.cls);
  });
  w.waveT = 0;
}

function applyTraits(u) {
  for (const t of u.traits) {
    if (t === 'fireproof') u.res.fire = 0.75;
    if (t === 'frostproof') u.res.cold = 0.75;
    if (t === 'venomproof') u.res.poison = 0.75;
    if (t === 'shadowproof') u.res.shadow = 0.75;
    if (t === 'giant') { u.maxHp *= 1.4; u.hp = u.maxHp; u.r = 0.4; }
    if (t === 'swift') u.speed *= 1.3;
    if (t === 'brute') u.dmg *= 1.3;
    if (t === 'armored') u.armor += 40;
    if (t === 'fearless') u.immune = ['fear', ...(u.immune || [])];
    if (t === 'unstoppable') u.immune = ['stun', 'root', 'slow', ...(u.immune || [])];
    if (t === 'trapwise') for (const k of ['spikes', 'pendulum', 'pit', 'flame', 'gas', 'frost', 'crusher', 'arrow', 'magma', 'abyss']) u.learned[k] = Math.max(u.learned[k] || 0, 0.3);
  }
}

function onDeath(w, u, src, opts) {
  if (u.dead) return;
  u.dead = true;
  w.fx.push({ k: 'burst', x: u.x, y: u.y, color: u.team === 1 ? '#e5483b' : '#9aa7b8', n: 10, t: 0.6 });
  if (u.team === 1) {
    const st = w.stats;
    st.kills++;
    const byPlayer = src && src.id === w.possessedId;
    const altar = w.rooms.filter((r) => r.id === 'altar').length * 0.05 + (w.mods.soulChance || 0);
    const finished = byPlayer || (soulbindNear(w, u) && w.rng.next() < 0.5 + altar) || (altar > 0 && !byPlayer && w.rng.next() < altar * 0.5);
    if (finished) {
      st.finished++;
      if (u.boss) st.uniqueSouls.push({ id: u.boss.id, name: u.boss.name, cls: u.def.id, level: u.level });
      else if (u.avenger) st.uniqueSouls.push({ id: 'avenger', name: u.name, cls: u.def.id, level: u.level, traits: u.traits, guild: u.guild, avengerId: u.avenger });
      else st.souls[u.def.id] = (st.souls[u.def.id] || 0) + 1;
      w.fx.push({ k: 'soul', x: u.x, y: u.y, t: 1 });
    } else st.bones += Math.round(B.bonesPerTrapKill * B.heroGrowth ** (u.level - 1));
    if (u.avenger) st.avengersBeaten.push({ id: u.avenger, finished });
    st.gold += Math.round(B.goldPerHero * B.heroGrowth ** (u.level - 1));
    st.lordXp += B.lordXpPerKill * (1 + u.level * 0.1);
    if (src?.uid) st.champXp[src.uid] = (st.champXp[src.uid] || 0) + B.championXpPerKill * B.heroGrowth ** (u.level - 1);
    w.gauge = Math.min(B.gaugeMax, w.gauge + B.gaugeOnKill);
    if (w.mods.resetGaugeOnFinish && finished) w.gauge = B.gaugeMax;
    w.onHeroDeath?.(w, u, finished);
  } else {
    if (u.id === w.possessedId) release(w);
    if (u.kind === 'champion') st2(w).brokenChampions.push(u.uid);
  }
}
const st2 = (w) => w.stats;

function pillageTarget(w, u) {
  const g = w.g;
  const rooms = w.rooms.filter((r) => (r.id === 'treasury' || r.id === 'ossuary') && !w.pillaged.has(r.id + r.x + ',' + r.y));
  if (!rooms.length) return null;
  const i = Math.floor(u.y) * g.w + Math.floor(u.x);
  let best = null, bd = 1e9;
  for (const r of rooms) if (r.flow[i] >= 0 && r.flow[i] < bd) { bd = r.flow[i]; best = r; }
  if (!best) return null;
  if (bd === 0) return { arrived: true, room: best };
  const j = nextStep(g, i, best.flow);
  const c = cellCenter(g, j < 0 ? i : j);
  return { x: c.x, y: c.y, room: best };
}

// Boss : attaques annoncées (zones rouges 0,8 s), 3 phases.
function bossThink(w, u, dt) {
  const ratio = u.hp / u.maxHp;
  const phase = ratio < 0.33 ? 2 : ratio < 0.66 ? 1 : 0;
  if (phase > u.phase) {
    u.phase = phase;
    const z = ZONES[w.zone - 1] || ZONES[0];
    for (let k = 0; k < 2; k++) {
      const a = makeUnit(heroDef(w.rng.pick(z.classes)), { team: 1, level: u.level - 2, kind: 'hero', x: u.x + (k ? 0.4 : -0.4), y: u.y, extra: { traits: [] } });
      w.addUnit(a);
    }
    w.fx.push({ k: 'text', x: u.x, y: u.y - 1, v: 'Phase ' + (phase + 1), t: 1.5 });
  }
  u.bossT -= dt;
  if (u.bossT > 0) return;
  u.bossT = 4.5 - phase * 1.1;
  const atk = w.rng.pick(u.boss.attacks || ['slam']);
  const foes = enemiesOf(w, u);
  const tgt = foes.find((f) => f.id === w.possessedId) || foes[0];
  const tele = (x, y, r, mult, extra = {}) => w.zones.push({ k: 'tele', x, y, r, t: 0.8, dmg: u.dmg * mult, src: u, team: 1, ...extra });
  if (atk === 'meteor' || atk === 'bombs' || atk === 'blades') for (let k = 0; k < 3; k++) tele((tgt || u).x + w.rng.range(-1.5, 1.5), (tgt || u).y + w.rng.range(-1.5, 1.5), 1, 1.5, { status: 'burn' });
  else if (atk === 'radiance' || atk === 'consecrate' || atk === 'frostnova' || atk === 'smoke') tele(u.x, u.y, 2.8, 1.6, { status: atk === 'frostnova' ? 'slow' : null });
  else if (atk === 'pack') for (let k = 0; k < 2; k++) w.addUnit(makeUnit(SUMMONS[0], { team: 1, level: u.level, kind: 'summon', x: u.x, y: u.y }));
  else if (atk === 'disarmall') for (const t of w.traps) if (Math.hypot(t.x - u.x, t.y - u.y) < 5) t.off = 6;
  else if (atk === 'blink' || atk === 'dash') { if (tgt) { u.x = tgt.x + 0.8; u.y = tgt.y; u.x = Math.min(Math.max(u.x, 1.2), w.g.w - 1.2); if (!isWalkable(w.g, Math.floor(u.y) * w.g.w + Math.floor(u.x))) { u.x = tgt.x; } } }
  else if (tgt) tele(tgt.x, tgt.y, 1.8, 2.2, { status: 'stun' });
}

function tickZones(w, dt) {
  for (const z of w.zones) {
    z.t -= dt;
    if (z.k === 'cloud') for (const u of w.units) if (u.team === 1 && u.hp > 0 && (u.x - z.x) ** 2 + (u.y - z.y) ** 2 < z.r * z.r) { damage(w, null, u, z.dps * dt, { trap: z.trap, element: 'poison', silent: true }); }
    if (z.k === 'web') for (const u of w.units) if (u.team !== z.team && u.hp > 0 && (u.x - z.x) ** 2 + (u.y - z.y) ** 2 < z.r * z.r) applyStatus(u, 'slow', 0.3);
    if (z.k === 'tele' && z.t <= 0) {
      for (const u of w.units) if (u.team !== z.team && u.hp > 0 && (u.x - z.x) ** 2 + (u.y - z.y) ** 2 < z.r * z.r) damage(w, z.src, u, z.dmg, { status: z.status, dur: 1.5 });
      w.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r, color: '#ff4030', t: 0.3 });
    }
  }
  w.zones = w.zones.filter((z) => z.t > 0);
}

function separate(w) {
  // spatial buckets by cell: push overlapping circles apart
  const g = w.g, buckets = new Map();
  for (const u of w.units) {
    if (u.hp <= 0 || u.gone) continue;
    const k = Math.floor(u.y) * g.w + Math.floor(u.x);
    (buckets.get(k) || buckets.set(k, []).get(k)).push(u);
  }
  for (const u of w.units) {
    if (u.hp <= 0 || u.gone) continue;
    const cx = Math.floor(u.x), cy = Math.floor(u.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      for (const o of buckets.get((cy + dy) * g.w + cx + dx) || []) {
        if (o.id <= u.id) continue;
        const ex = o.x - u.x, ey = o.y - u.y, d = Math.hypot(ex, ey), min = (u.r + o.r) * 0.8;
        if (d >= min || d === 0) continue;
        const push = (min - d) / 2 / d;
        const ok = (a, nx, ny) => a.def.phasing || isWalkable(g, Math.floor(ny) * g.w + Math.floor(nx));
        if (ok(u, u.x - ex * push, u.y - ey * push)) { u.x -= ex * push; u.y -= ey * push; }
        if (ok(o, o.x + ex * push, o.y + ey * push)) { o.x += ex * push; o.y += ey * push; }
      }
    }
  }
}

function terrain(w, u, dt) {
  const c = w.g.cells[Math.floor(u.y) * w.g.w + Math.floor(u.x)];
  u.terrainSlow = c === 'water' ? 0.6 : c === 'ice' && u.team === 1 ? 1.5 : 1;
  if (c === 'lava' && !u.def.phasing) damage(w, null, u, u.maxHp * 0.06 * dt, { element: 'fire', silent: true });
}

export function stepRaid(w, dt, ctl) {
  if (w.result) return;
  w.t += dt; w.waveT += dt; w.focus = 0;
  for (const u of w.units) { u.px = u.x; u.py = u.y; }
  tickPossession(w, dt);
  if (ctl) controlPossessed(w, ctl, dt);
  for (const u of w.units) {
    if (u.hp <= 0 || u.gone) continue;
    tickStatus(w, u, dt);
    if (u.hp <= 0) continue;
    u.atkT -= dt; u.flash -= dt; u.swing -= dt; u.invuln = (u.invuln || 0) - dt;
    for (const s of u.skills) s.t -= dt;
    terrain(w, u, dt);
    if (u.team === 1 && w.curses.heroRegen) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * w.curses.heroRegen * dt);
    if (u.temp !== undefined && (u.temp -= dt) <= 0) { u.gone = true; continue; }
    if (u.id === w.possessedId) continue;
    if (u.team === 1) heroThink(w, u, dt); else monsterThink(w, u, dt);
  }
  const me = w.units.find((o) => o.id === w.possessedId && o.hp > 0);
  if (me?.kind === 'champion' && w.rooms.some((r) => r.id === 'crypt' && Math.hypot(r.x + r.w / 2 - me.x, r.y + r.h / 2 - me.y) < 2.5)) me.hp = Math.min(me.maxHp, me.hp + me.maxHp * 0.03 * dt);
  tickTraps(w, dt);
  tickProjectiles(w, dt);
  tickZones(w, dt);
  tickWalls(w, dt);
  separate(w);
  // Cœur
  const g = w.g;
  let onHeart = 0;
  for (const u of w.units) {
    if (u.team !== 1 || u.hp <= 0 || u.gone) continue;
    const c = g.cells[Math.floor(u.y) * g.w + Math.floor(u.x)];
    if (c === 'heart') { u.heartT = (u.heartT || 0) + dt; w.stats.heartTouched = true; onHeart = Math.max(onHeart, u.heartT); } else u.heartT = 0;
  }
  w.heartProgress = onHeart / w.heartSec;
  if (onHeart >= w.heartSec) { w.result = 'lose'; return; }
  // vagues
  const alive = w.units.some((u) => u.team === 1 && u.hp > 0 && !u.gone);
  if (w.waveIdx < w.waves.length && (!alive || w.waveT > B.groupDelay)) spawnWave(w);
  else if (!alive && w.waveIdx >= w.waves.length) w.result = 'win';
  if (w.t > B.raidMaxSeconds) { for (const u of w.units) if (u.team === 1 && u.hp > 0 && !u.gone) w.escape(u); w.result = 'win'; }
  // nettoyage
  if (w.units.length > 120) w.units = w.units.filter((u) => (u.hp > 0 && !u.gone) || u.id === w.possessedId);
  for (const f of w.fx) f.t -= dt;
  if (w.fx.length > 60 || w.t % 1 < dt) w.fx = w.fx.filter((f) => f.t > 0);
}

export { possess };

// Raid complet sans affichage (tests et calibrage de la simulation).
export function runHeadless(opts, { bot = null, maxT = 400 } = {}) {
  const w = createRaid(opts);
  const dt = 1 / 30;
  while (!w.result && w.t < maxT) {
    let ctl = null;
    if (bot) {
      ctl = bot(w);
      if (!w.possessedId && w.gauge > 60) {
        const body = w.units.find((u) => u.team === 0 && u.hp > 0 && !u.gone && u.kind !== 'summon');
        if (body) possess(w, body.id);
      }
    }
    stepRaid(w, dt, ctl);
  }
  return w;
}
