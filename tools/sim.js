// Simulation d'économie : node tools/sim.js  (écrit docs/BALANCE.md, code de sortie 1 si un critère échoue)
// Utilise les vraies données (src/data) et les vraies règles (src/game) : construction, prix, butin, Forge, recherche,
// guildes, bilan de raid. Seul le combat est remplacé par un modèle abstrait, calibré sur de vrais raids sans affichage.
import fs from 'node:fs';
import { BALANCE as B } from '../src/data/balance.js';
import { HEROES } from '../src/data/heroes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { TRAPS } from '../src/data/traps.js';
import { ZONES, STORY_RAIDS } from '../src/data/zones.js';
import { RESEARCH } from '../src/data/research.js';
import { makeRng } from '../src/core/rng.js';
import { newGame, zoneState, getGrid, build, prepareRaid, applyRaid, lootHook, computeMods, championStats, isUnlocked, priceIn, empriseMax, raidKinds } from '../src/game/progression.js';
import { empriseUsed } from '../src/game/rooms.js';
import { heroPath } from '../src/game/pathfinding.js';
import { idx, fillRock, digCost } from '../src/game/grid.js';
import { resurrect, distill, cryptSize, resurrectCost, learnTalent, TALENTS, talentCost, equip, salvage, upgradeTrap, trapUpCost, upgradeRank, rankUpCost, upgradeHeart, heartUpCost, upgradeRarity, upgradeRarityCost } from '../src/game/forge.js';
import { buyResearch, canResearch } from '../src/game/research.js';
import { itemScore } from '../src/game/loot.js';
import { spendMark, MARK_STATS } from '../src/game/endless.js';
import { runHeadless } from '../src/game/raid.js';
import { botControl } from '../src/game/possession.js';

const RAID_MIN = 5.5;
const PROFILES = { moyen: { eff: 1, mistakes: 0.15 }, rapide: { eff: 1.2, mistakes: 0 }, lent: { eff: 0.8, mistakes: 0.35 } };
const RUNS = Number(process.env.RUNS) || 20;
const K = 2.2; // pente du modèle de victoire
let BIAS = Number(process.env.BIAS) || 0.25; // ln(D/H) nécessaire pour 50 % de victoire (recalibré)

// ---------- puissance ----------
const unitPow = (d) => Math.sqrt(d.hp * d.dmg / d.atkCd);
export function heroPower(h) {
  const d = HEROES.find((x) => x.id === h.cls);
  let p = unitPow(d) * B.heroGrowth ** (h.level - 1);
  if (h.boss) p *= Math.sqrt(h.boss.hp * h.boss.dmg) * 0.8;
  else if (h.elite) p *= Math.sqrt(2.5 * 1.5);
  else if (h.avenger) p *= Math.sqrt(3 * 1.6);
  if (d.id === 'cleric') p *= 1.25;
  return p;
}
export function dungeonPower(state, z, eff = 1) {
  const g = getGrid(state, z), zs = zoneState(state, z), m = computeMods(state);
  const tier = B.heroGrowth ** (10 * ((z === 'endless' ? 6 : z) - 1));
  const path = heroPath(g).length;
  let traps = 0;
  for (const t of Object.values(g.traps)) {
    const d = TRAPS.find((x) => x.id === t.id);
    const lvl = zs.trapLevels[t.id] || 1;
    const adapt = zs.adapt[t.id] || 0;
    traps += (d.dmg + (d.status ? 8 : 0)) / Math.max(1, d.cd) * B.trapLevelGrowth ** (lvl - 1) * m.trapDmg * (m['trap_' + t.id] || 1) / m.trapCd * (1 - adapt * 0.6) * (d.active ? 0.8 : 1);
  }
  let mons = 0;
  for (const l of Object.values(g.lairs)) {
    const d = MONSTERS.find((x) => x.id === l.id);
    mons += (d.lairCount + (m.lairExtra || 0)) * unitPow(d) * B.monsterRankGrowth ** ((zs.monsterRanks[l.id] || 1) - 1) * Math.sqrt(m.monsterHp * m.monsterDmg);
  }
  let champs = 0, best = 0;
  const g2 = getGrid(state, z); const nCh = Math.min(B.champsBase + B.champsPerCrypt * g2.rooms.filter((r) => r.id === 'crypt').length, 6);
  for (const c of state.champions.filter((x) => !x.broken && !x.captured).sort((a, b) => b.level - a.level).slice(0, nCh)) {
    const st = championStats(c);
    const p = unitPow(HEROES.find((x) => x.id === c.cls)) * B.heroGrowth ** (c.level - 1) * Math.sqrt((1 + st.hp) * (1 + st.dmg) * m.championHp * m.championDmg) * (1 + st.armor / 200);
    champs += p; best = Math.max(best, p);
  }
  const exposure = Math.sqrt(path / 17);
  const possess = best * (m.possessedDmg - 1) * 0.6 * eff;
  return { D: (traps * 2.2 * tier * exposure + mons * 0.9 * tier + champs + possess) * (1 + 0.04 * (zs.heartLevel - 1)), path };
}
const winChance = (D, H, eff) => 1 / (1 + Math.exp(-K * (Math.log((D * eff) / H) - BIAS)));

// ---------- bot : construction ----------
const FUTURE_FILL = new Set();
function bulgePlan(g) {
  // bosses en U alternées de chaque côté du couloir central : +2 cases de chemin par étape
  const cx = g.entrances[0] % g.w, steps = [];
  if (g.entrances.length > 1) return steps;
  for (let band = 0; band < 4; band++) {
    const y0 = 2 + 3 * band, s = band % 2 ? -1 : 1;
    for (let k = 1; k <= 4; k++) {
      const x = cx + s * k;
      if (x < 1 || x > g.w - 2) break;
      steps.push({ dig: [[x, y0], [x, y0 + 1], [x, y0 + 2]], fill: [cx + s * (k - 1), y0 + 1] });
    }
    for (let k = 0; k < 4; k++) FUTURE_FILL.add(`${cx + s * k},${y0 + 1}`);
  }
  return steps;
}

function freePathCell(g, wantWall) {
  const path = heroPath(g);
  const cand = [];
  for (const i of path.slice(2, -2)) {
    const x = i % g.w, y = Math.floor(i / g.w);
    if (wantWall) {
      for (const [dx, dy] of [[1, 0], [-1, 0]]) { const j = idx(g, x + dx, y + dy); if (g.cells[j] === 'rock' && !g.traps[j] && !FUTURE_FILL.has(`${x + dx},${y}`)) cand.push(j); }
    } else if (!g.traps[i] && !g.lairs[i] && !FUTURE_FILL.has(`${x},${y}`) && ['floor', 'ice', 'water'].includes(g.cells[i])) cand.push(i);
  }
  return cand.length ? cand[Math.floor(cand.length / 2 + (cand.length * 0.37 * (Object.keys(g.traps).length % 3)) ) % cand.length] : -1;
}

function spend(state, z, rng, prof) {
  const zs = zoneState(state, z), g = getGrid(state, z);
  const tryBuy = (list, res) => {
    // liste de { cost, gain, act } ; achète le meilleur rapport tant que possible
    for (let guard = 0; guard < 40; guard++) {
      const ok = list().filter((c) => c.cost <= state.res[res] && c.gain > 0);
      if (!ok.length) return;
      ok.sort((a, b) => b.gain / b.cost - a.gain / a.cost);
      const pick = rng.chance(prof.mistakes) ? ok[rng.int(0, ok.length - 1)] : ok[0];
      if (pick.act() !== null && pick.act !== undefined) return;
    }
  };
  const base = () => dungeonPower(state, z).D;
  // or : nouveaux pièges, repaires, rangs, creusage
  if (!zs.plan) zs.plan = 0;
  const plan = bulgePlan(g);
  tryBuy(() => {
    const out = [], D0 = base();
    const used = empriseUsed(g), max = empriseMax(state, z);
    for (const t of TRAPS.filter((x) => isUnlocked(state, 'trap', x.id) && !x.soulbind)) {
      if (used + t.emprise > max) continue;
      const cell = freePathCell(g, t.place === 'wall');
      if (cell < 0) continue;
      const lvl = zs.trapLevels[t.id] || 1;
      out.push({ cost: priceIn(z, t.cost), gain: (t.dmg + (t.status ? 8 : 0)) / Math.max(1, t.cd) * B.trapLevelGrowth ** (lvl - 1) * 2 / t.emprise, act: () => build(state, z, 'trap', t.id, cell % g.w, Math.floor(cell / g.w)) });
    }
    if (used + 4 <= max) for (const mo of MONSTERS.filter((x) => isUnlocked(state, 'monster', x.id))) {
      const cell = freePathCell(g, false);
      if (cell < 0) continue;
      out.push({ cost: priceIn(z, mo.lairCost), gain: mo.lairCount * unitPow(mo) * 0.4 / 4, act: () => build(state, z, 'lair', mo.id, cell % g.w, Math.floor(cell / g.w)) });
    }
    for (const id of new Set(Object.values(g.lairs).map((l) => l.id))) {
      const r = zs.monsterRanks[id] || 1;
      if (r < 10) { const n = Object.values(g.lairs).filter((l) => l.id === id).length; const mo = MONSTERS.find((x) => x.id === id); out.push({ cost: rankUpCost(id, r, zs), gain: n * mo.lairCount * unitPow(mo) * 0.13 * 0.4, act: () => upgradeRank(state, zs, id) }); }
    }
    if (zs.plan < plan.length) {
      const st = plan[zs.plan];
      const c = st.dig.reduce((a, _, k) => a + priceIn(z, digCost({ dug: g.dug + k }, B.digBase, B.digGrowth)), 0);
      out.push({ cost: c, gain: D0 > 0 ? 3 : 0, act: () => {
        for (const [x, y] of st.dig) if (g.cells[idx(g, x, y)] !== 'floor') { const e = build(state, z, 'dig', null, x, y); if (e && !e.includes('rien')) return e; }
        const [fx, fy] = st.fill; const i = idx(g, fx, fy);
        delete g.traps[i]; delete g.lairs[i];
        fillRock(g, fx, fy); zs.plan++; return null;
      } });
    }
    return out;
  }, 'gold');
  // débris : niveaux de pièges, Cœur
  tryBuy(() => {
    const out = [];
    const counts = {};
    for (const t of Object.values(g.traps)) counts[t.id] = (counts[t.id] || 0) + 1;
    for (const [id, n] of Object.entries(counts)) {
      const l = zs.trapLevels[id] || 1, d = TRAPS.find((x) => x.id === id);
      if (l < 5) out.push({ cost: trapUpCost(id, l, zs), gain: n * (d.dmg / Math.max(1, d.cd)) * B.trapLevelGrowth ** (l - 1) * 0.35 * 2, act: () => upgradeTrap(state, zs, id) });
    }
    if (zs.heartLevel < 10) out.push({ cost: heartUpCost(zs.heartLevel, zs), gain: 6, act: () => upgradeHeart(state, zs) });
    return out;
  }, 'bones');
  // Savoir : nœud le moins cher disponible
  for (let guard = 0; guard < 10; guard++) {
    const avail = RESEARCH.filter((n) => !canResearch(state, n.id)).sort((a, b) => a.cost - b.cost);
    if (!avail.length) break;
    buyResearch(state, avail[0].id);
  }
  // âmes : résurrection, talents, distillation
  for (let guard = 0; guard < 20; guard++) {
    if (state.res.uniqueSouls.length && state.champions.length < cryptSize(state) && state.res.essence >= resurrectCost(state)) { resurrect(state, null, rng, state.res.uniqueSouls[0]); continue; }
    const cls = Object.keys(state.res.souls).find((c) => state.res.souls[c] > 0);
    if (!cls) break;
    if (state.champions.length < cryptSize(state) && state.res.essence >= resurrectCost(state)) { resurrect(state, cls, rng); continue; }
    const ch = state.champions.find((c) => c.cls === cls && c.talents.length < 3);
    if (ch && state.res.essence >= talentCost(ch).essence && state.res.souls[cls] >= talentCost(ch).soul) { learnTalent(state, ch, TALENTS.find((t) => !ch.talents.includes(t.id)).id); continue; }
    if (state.res.souls[cls] > 2 || state.champions.length >= cryptSize(state)) { distill(state, cls); continue; }
    break;
  }
  // remplacer le champion le plus faible si la crypte est pleine (le nouveau a le niveau des héros actuels)
  // objets : équiper le meilleur, récupérer le reste, améliorer la rareté
  for (const ch of state.champions) for (const slot of ['weapon', 'armor', 'talisman', 'relic']) {
    const best = state.inventory.filter((i) => i.slot === slot).sort((a, b) => itemScore(b) - itemScore(a))[0];
    if (best && itemScore(best) > itemScore(ch.items[slot])) equip(state, ch, best.uid);
  }
  for (const it of state.inventory.slice()) if (it.rarity !== 'legendary' || state.inventory.length > 40) salvage(state, it.uid);
  for (const ch of state.champions) for (const it of Object.values(ch.items)) if (it && ['common', 'magic'].includes(it.rarity) && state.res.shards >= upgradeRarityCost(it)) upgradeRarity(state, it, rng);
  // marques
  while (state.res.abyss > 0) spendMark(state, MARK_STATS[state.endless.best % MARK_STATS.length].id);
  computeMods(state);
}

// ---------- raid abstrait ----------
function abstractRaid(state, z, spec, prof, rng, real = false) {
  const { opts, meta } = prepareRaid(state, z, spec, rng.int(1, 1e9));
  const H = opts.groups.flat().reduce((a, h) => a + heroPower(h), 0);
  const { D } = dungeonPower(state, z, prof.eff);
  const p = winChance(D, H, prof.eff);
  let w;
  if (real) {
    w = runHeadless(opts, { bot: (ww) => { if (!ww.onHeroDeath) ww.onHeroDeath = lootHook(state, meta); return botControl(ww, prof.eff); } });
  } else {
    const win = rng.next() < p;
    w = fakeWorld(state, opts, meta, win, prof, rng);
  }
  const sum = applyRaid(state, meta, w);
  return { sum, p, win: w.result === 'win', meta, H, D };
}

function fakeWorld(state, opts, meta, win, prof, rng) {
  const heroes = opts.groups.flat();
  const killFrac = win ? 1 : rng.range(0.3, 0.8);
  const w = { result: win ? 'win' : 'lose', g: opts.grid, rng, pillaged: new Set(), units: [], t: 150, stats: { kills: 0, finished: 0, fled: 0, souls: {}, uniqueSouls: [], bones: 0, gold: 0, loot: [], trapDamage: {}, heartTouched: !win || rng.chance(0.3), champXp: {}, brokenChampions: [], heroesSeen: [], lordXp: 0, avengersBeaten: [] } };
  const champs = opts.champions;
  const hook = lootHook(state, meta);
  for (const h of heroes) {
    w.stats.heroesSeen.push(h.cls);
    w.units.push({ team: 1, def: { id: h.cls }, level: h.level, avenger: h.avenger, gone: false });
    if (rng.next() > killFrac) continue;
    w.stats.kills++;
    const finished = rng.chance(0.28 * prof.eff + (state.mods.soulChance || 0));
    if (finished) { w.stats.finished++; if (h.avenger) w.stats.uniqueSouls.push({ id: 'avenger', name: h.name, cls: h.cls, level: h.level, guild: h.guild }); else if (!h.boss) w.stats.souls[h.cls] = (w.stats.souls[h.cls] || 0) + 1; }
    else w.stats.bones += Math.round(B.bonesPerTrapKill * B.heroGrowth ** (h.level - 1));
    if (h.avenger) w.stats.avengersBeaten.push({ id: h.avenger, finished });
    w.stats.gold += Math.round(B.goldPerHero * B.heroGrowth ** (h.level - 1));
    w.stats.lordXp += B.lordXpPerKill * (1 + h.level * 0.1);
    if (champs.length) { const c = champs[rng.int(0, champs.length - 1)]; w.stats.champXp[c.uid] = (w.stats.champXp[c.uid] || 0) + B.championXpPerKill * B.heroGrowth ** (h.level - 1) * 0.5; }
    hook(w, { level: h.level, boss: h.boss, avenger: h.avenger }, finished);
  }
  for (const t of Object.values(opts.grid.traps)) w.stats.trapDamage[t.id] = (w.stats.trapDamage[t.id] || 0) + 100;
  if (!win && champs.length && rng.chance(0.3)) w.stats.brokenChampions.push(champs[0].uid);
  return w;
}

// ---------- une partie complète ----------
function playthrough(seed, prof, calib = null) {
  const rng = makeRng(seed);
  const state = newGame(seed);
  const log = { zones: {}, raids: 0, losses: 0, freeStreakMax: 0, unlockTimes: [0], stock: [], endless: { start: 0, tierTimes: {} }, pw: {} };
  let minutes = 0, streak = 0, zoneStart = 0;
  const unlock = () => log.unlockTimes.push(minutes);
  const seenCls = new Set(), keys = new Set();
  const resKeys = ['gold', 'bones', 'essence', 'shards', 'research'];
  while (state.maxZone <= 6) {
    const z = state.maxZone, zs = zoneState(state, z);
    if (zs.bossBeaten) break;
    spend(state, z, rng, prof);
    const story = raidKinds(state, z)[0];
    const { opts } = prepareRaid(state, z, story, 1);
    for (const av of state.avengers) if (!av.captive) av.pending = av.pending; // prepareRaid consomme le Vengeur : restauré ci-dessous
    const H = opts.groups.flat().reduce((a, h) => a + heroPower(h), 0);
    const { D } = dungeonPower(state, z, prof.eff);
    const p = winChance(D, H, prof.eff);
    for (const av of state.avengers) if (opts.groups.flat().some((h) => h.avenger === av.id)) av.pending = true;
    const doStory = p >= 0.6 || streak >= 12;
    if (process.env.TRACE && seed === 1 && prof === PROFILES.moyen) console.log('z' + z, 'i' + zs.story, 'p=' + p.toFixed(2), 'D=' + Math.round(D), 'H=' + Math.round(H), 'ch=' + state.champions.map((c) => c.level).join(','), 'gold=' + Math.round(state.res.gold), 'traps=' + Object.keys(getGrid(state, z).traps).length, 'lairs=' + Object.keys(getGrid(state, z).lairs).length, 'emp=' + empriseUsed(getGrid(state, z)) + '/' + empriseMax(state, z), JSON.stringify(zs.trapLevels), JSON.stringify(zs.monsterRanks));
    const spec = doStory ? story : raidKinds(state, z).find((k) => k.kind === 'free') || story;
    const real = calib && rng.chance(calib);
    const r = abstractRaid(state, z, spec, prof, rng, real);
    if (real) log.calib = [...(log.calib || []), { p: r.p, win: r.win }];
    minutes += RAID_MIN; log.raids++;
    if (!r.win) log.losses++;
    if (spec.kind === 'free') { streak++; log.freeStreakMax = Math.max(log.freeStreakMax, streak); log.zs = log.zs || {}; log.zs[z] = Math.max(log.zs[z] || 0, streak); } else streak = 0;
    if (r.sum.unlocks.length) unlock();
    for (const it of r.sum.loot) if (it.rarity === 'legendary' && ['guild', 'boss'].includes(spec.kind)) unlock();
    for (const c of state.champions) if (!seenCls.has(c.cls)) { seenCls.add(c.cls); unlock(); }
    for (const id of Object.keys(state.research)) if (!keys.has(id)) { keys.add(id); if (RESEARCH.find((n) => n.id === id).key) unlock(); }
    log.stock.push({ t: minutes, z, ...Object.fromEntries(resKeys.map((k) => [k, state.res[k]])), inc: Object.fromEntries(resKeys.map((k) => [k, r.sum[k] || 0])) });
    (log.pw[z] = log.pw[z] || []).push(Math.log(D / H));
    if (zs.bossBeaten) { log.zones[z] = (minutes - zoneStart) / 60; zoneStart = minutes; if (z === 6) break; }
    if (log.raids > 3000) break;
  }
  log.campaign = minutes / 60;
  // après-jeu : jusqu'au palier 60
  const eStart = minutes;
  let tierStart = minutes, stuckMax = 0;
  while (state.endless.unlocked && state.endless.tier <= 60 && minutes - eStart < 200 * 60) {
    spend(state, 'endless', rng, prof);
    const tier = state.endless.tier;
    abstractRaid(state, 'endless', { kind: 'endless' }, prof, rng);
    minutes += RAID_MIN;
    if (state.endless.tier > tier) { stuckMax = Math.max(stuckMax, minutes - tierStart); tierStart = minutes; }
  }
  stuckMax = Math.max(stuckMax, minutes - tierStart);
  log.endlessHours = (minutes - eStart) / 60; log.endlessTier = state.endless.tier - 1; log.endlessStuck = stuckMax / 60;
  log.state = state;
  return log;
}

// ---------- calibrage sur de vrais raids ----------
function calibrate() {
  const pts = [];
  for (let s = 1; s <= 3; s++) { const l = playthrough(1000 + s, PROFILES.moyen, 0.04); pts.push(...(l.calib || [])); }
  const pred = pts.reduce((a, b) => a + b.p, 0) / Math.max(1, pts.length), obs = pts.filter((x) => x.win).length / Math.max(1, pts.length);
  return { n: pts.length, pred, obs };
}

// ---------- rapport ----------
const stats = (a) => ({ mean: a.reduce((x, y) => x + y, 0) / a.length, min: Math.min(...a), max: Math.max(...a) });
const f1 = (x) => x.toFixed(1);
function main() {
  const t0 = Date.now();
  const calib = process.env.NOCALIB ? null : calibrate();
  const res = {};
  for (const [name, prof] of Object.entries(PROFILES)) res[name] = Array.from({ length: RUNS }, (_, k) => playthrough(1 + k * 7919, prof));
  const fails = [];
  const camp = Object.fromEntries(Object.entries(res).map(([n, l]) => [n, stats(l.map((x) => x.campaign))]));
  const avg = res.moyen;
  const zoneT = (z) => stats(avg.map((l) => l.zones[z] || 99));
  const RANGES = { 1: [4, 5], 2: [7, 9], 3: [7, 9], 4: [7, 9], 5: [7, 9], 6: [9, 11] };
  if (camp.moyen.mean < 45 || camp.moyen.mean > 55) fails.push(`campagne bot moyen ${f1(camp.moyen.mean)} h (45-55)`);
  if (camp.rapide.mean < 35) fails.push(`bot rapide ${f1(camp.rapide.mean)} h (< 35)`);
  if (camp.lent.mean > 75) fails.push(`bot lent ${f1(camp.lent.mean)} h (> 75)`);
  for (let z = 1; z <= 6; z++) { const m = zoneT(z).mean; if (m < RANGES[z][0] || m > RANGES[z][1]) fails.push(`zone ${z} : ${f1(m)} h (${RANGES[z].join('-')})`); }
  const streak = Math.max(...avg.map((l) => l.freeStreakMax));
  if (streak > 4) fails.push(`raids libres d'affilée : ${streak} (max 4)`);
  const gaps = avg.map((l) => Math.max(...l.unlockTimes.slice(1).map((t, k) => t - l.unlockTimes[k]), 0));
  const gap = Math.max(...gaps);
  if (gap > 45) fails.push(`déblocage le plus espacé : ${Math.round(gap)} min (max 45)`);
  const all = Object.values(res).flat();
  const lossRate = all.reduce((a, l) => a + l.losses, 0) / all.reduce((a, l) => a + l.raids, 0);
  if (lossRate < 0.08 || lossRate > 0.25) fails.push(`taux de défaite ${Math.round(lossRate * 100)} % (8-25)`);
  // stocks dormants : stock > 20 raids de revenu moyen pendant plus d'une zone (~90 raids)
  const hoard = [];
  for (const l of avg) for (const k of ['gold', 'bones', 'essence', 'shards', 'research']) {
    let run = 0;
    for (let i = 20; i < l.stock.length; i++) {
      const inc = l.stock.slice(i - 20, i).reduce((a, s) => a + s.inc[k], 0) / 20;
      run = inc > 0 && l.stock[i][k] > 20 * inc ? run + 1 : 0;
      if (run > 90) { hoard.push(k); break; }
    }
  }
  const hoardSet = [...new Set(hoard)];
  if (hoardSet.length) fails.push(`ressources dormantes : ${hoardSet.join(', ')}`);
  const eh = stats(avg.map((l) => l.endlessHours)), et = stats(avg.map((l) => l.endlessTier)), es = Math.max(...avg.map((l) => l.endlessStuck));
  if (et.min < 60) fails.push(`après-jeu : palier 60 non atteint (min ${et.min})`);
  if (eh.mean < 50) fails.push(`après-jeu : ${f1(eh.mean)} h pour le palier 60 (min 50)`);
  if (es > 3) fails.push(`après-jeu : bloqué ${f1(es)} h sur un palier (max 3)`);

  const md = [`# Rapport d'équilibrage (généré par \`node tools/sim.js\`)`, '', `${RUNS} parties par profil · raid = ${RAID_MIN} min · calcul en ${((Date.now() - t0) / 1000).toFixed(0)} s`, '',
    '## Critères', '', fails.length ? fails.map((f) => '- ❌ ' + f).join('\n') : '- ✅ Tous les critères passent.', '',
    '## Durée de campagne (heures)', '', '| Profil | moyenne | min | max |', '|---|---|---|---|', ...Object.entries(camp).map(([n, s]) => `| ${n} | ${f1(s.mean)} | ${f1(s.min)} | ${f1(s.max)} |`), '',
    '## Durée par zone (bot moyen, heures)', '', '| Zone | moyenne | min | max | cible |', '|---|---|---|---|---|', ...[1, 2, 3, 4, 5, 6].map((z) => { const s = zoneT(z); return `| ${z}. ${ZONES[z - 1].name} | ${f1(s.mean)} | ${f1(s.min)} | ${f1(s.max)} | ${RANGES[z].join('-')} |`; }), '',
    '## Rythme', '', `- Raids libres d'affilée (max, bot moyen) : ${streak}`, `- Plus long écart entre deux déblocages : ${Math.round(gap)} min`, `- Taux de défaite global : ${Math.round(lossRate * 100)} %`,
    `- Raids libres d'affilée par zone : ${[1, 2, 3, 4, 5, 6].map((z) => Math.max(...avg.map((l) => l.zs?.[z] || 0))).join(' / ')}`, `- Raids par partie (bot moyen) : ${Math.round(stats(avg.map((l) => l.raids)).mean)}`, '',
    '## Puissance du joueur / héros par zone (ln(D/H), moyenne)', '', ...[1, 2, 3, 4, 5, 6].map((z) => `- Zone ${z} : ${f1(stats(avg.map((l) => stats(l.pw[z] || [0]).mean)).mean)}`), '',
    '## Stocks de ressources (bot moyen, partie 1, à la fin de chaque zone)', '', '| Zone | or | débris | essence | éclats | savoir |', '|---|---|---|---|---|---|',
    ...[1, 2, 3, 4, 5, 6].map((z) => { const s = avg[0].stock.filter((x) => x.z === z).pop() || {}; return `| ${z} | ${Math.round(s.gold)} | ${Math.round(s.bones)} | ${Math.round(s.essence)} | ${Math.round(s.shards)} | ${Math.round(s.research)} |`; }), '',
    '## Après-jeu (Siège éternel)', '', `- Heures pour atteindre le palier 60 : ${f1(eh.mean)} (min ${f1(eh.min)}, max ${f1(eh.max)})`, `- Palier atteint : ${et.mean.toFixed(0)}`, `- Plus long blocage sur un palier : ${f1(es)} h`, '',
    '## Calibrage du modèle abstrait', '', calib ? `- ${calib.n} vrais raids (moteur de combat réel, bot de possession moyen)\n- Victoire prédite par le modèle : ${Math.round(calib.pred * 100)} % · observée : ${Math.round(calib.obs * 100)} % · écart : ${Math.round((calib.obs - calib.pred) * 100)} points` : '- (calibrage désactivé)', ''];
  fs.mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
  fs.writeFileSync(new URL('../docs/BALANCE.md', import.meta.url), md.join('\n'));
  console.log(md.slice(4, 40).join('\n'));
  process.exit(fails.length ? 1 : 0);
}
// ---------- réglage automatique : AUTOTUNE=1 node tools/sim.js ----------
// Descente coordonnée sur quelques réglages de données ; affiche les meilleures valeurs à reporter dans balance.js / zones.js.
const PARAMS = [
  ['heroCountBase', 2, 4, () => B.heroCountBase, (v) => { B.heroCountBase = v; }],
  ['heroCountGrowth', 1, 1.12, () => B.heroCountGrowth, (v) => { B.heroCountGrowth = v; }],
  ...[1, 2, 3, 4, 5, 6].map((z) => ['income' + z, 0.05, 1.5, () => ZONES[z - 1].income, (v) => { ZONES[z - 1].income = v; }]),
  ['endlessGrowth', 1.03, 1.2, () => B.endlessGrowth, (v) => { B.endlessGrowth = v; }],
  ['endlessIncome', 0.05, 1.5, () => B.endlessIncome, (v) => { B.endlessIncome = v; }],
];
function score(n = 2) {
  const ls = Array.from({ length: n }, (_, k) => playthrough(1 + k * 7919, PROFILES.moyen));
  const RANGES = { 1: 4.5, 2: 8, 3: 8, 4: 8, 5: 8, 6: 10 };
  let s = 0;
  for (let z = 1; z <= 6; z++) { const m = ls.reduce((a, l) => a + (l.zones[z] || 20), 0) / n; s += Math.abs(Math.log(m / RANGES[z])) * 3; }
  s += Math.max(0, Math.max(...ls.map((l) => l.freeStreakMax)) - 4) * 0.15;
  const loss = ls.reduce((a, l) => a + l.losses, 0) / ls.reduce((a, l) => a + l.raids, 0);
  s += Math.max(0, loss - 0.22) * 5 + Math.max(0, 0.1 - loss) * 5;
  const eh = ls.reduce((a, l) => a + l.endlessHours, 0) / n;
  s += Math.abs(Math.log(eh / 60)) * 2 + Math.max(...ls.map((l) => l.endlessStuck > 3 ? l.endlessStuck - 3 : 0));
  return s;
}
function autotune() {
  let best = score();
  console.log('départ', best.toFixed(3));
  for (let round = 0; round < Number(process.env.ROUNDS || 4); round++) {
    const step = 0.25 / (round + 1);
    for (const [name, lo, hi, get, set] of PARAMS) {
      for (const dir of [1, -1]) {
        const old = get();
        const nv = Math.min(hi, Math.max(lo, name.includes('Growth') ? 1 + (old - 1) * (1 + dir * step) : old * (1 + dir * step)));
        set(nv);
        const s = score();
        if (s < best) { best = s; console.log(round, name, nv.toFixed(4), '→', s.toFixed(3)); break; } else set(old);
      }
    }
  }
  console.log('MEILLEUR', best.toFixed(3), JSON.stringify(Object.fromEntries(PARAMS.map(([n, , , g]) => [n, +g().toFixed(4)]))));
}
if (process.env.AUTOTUNE) autotune(); else main();
