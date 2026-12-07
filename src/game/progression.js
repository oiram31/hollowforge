// État de partie : nouvelle partie, déblocages, construction, mods, préparation et bilan des raids.
import { BALANCE as B } from '../data/balance.js';
import { TRAPS } from '../data/traps.js';
import { MONSTERS } from '../data/monsters.js';
import { ROOMS } from '../data/rooms.js';
import { HEROES } from '../data/heroes.js';
import { ZONES, STORY_RAIDS, GUILD_RAIDS, BOSS_RAID, zoneLevel } from '../data/zones.js';
import { makeRng } from '../core/rng.js';
import { refresh, idx, dig, digCost, wouldBlock, roomCells, fillRock } from './grid.js';
import { zoneGrid } from './zones.js';
import { makeGroups } from './heroes.js';
import { empriseUsed, shrineBonus, canPlaceTrap, canPlaceLair, placeRoom, roomIncome, roomDef } from './rooms.js';
import { makeItem, gearStats } from './loot.js';
import { researchMods } from './research.js';
import { newGuilds, decayGrudges, avengerGroup, resolveAvengers } from './guilds.js';
import { TALENTS, invSize } from './forge.js';
import { endlessGroups, weeklyChallenge, markMods, weeklyScore } from './endless.js';

// ---------- nouvelle partie ----------
export function newGame(seed = (Date.now() % 1e9) | 0) {
  const state = {
    version: 2, seed, raidCount: 0, playMinutes: 0,
    res: { gold: 400, bones: 80, essence: 15, shards: 0, research: 0, abyss: 0, souls: {}, uniqueSouls: [] },
    lord: { level: 1, xp: 0 }, zone: 1, maxZone: 1, zones: {}, champions: [], inventory: [], research: {},
    guilds: newGuilds(), avengers: [], codex: { heroes: {}, monsters: {}, traps: {}, legendaries: {}, avengers: {} },
    endless: { unlocked: false, tier: 1, best: 0, marks: {}, weeklyBest: {} },
    options: { music: 0.5, sfx: 0.7, vibrate: true, uiScale: 1, textSpeed: 1 }, tutorial: 0, startBody: null, lastHeroLevel: {},
  };
  zoneState(state, 1);
  // donjon de départ : un repaire de squelettes et des pieux
  const g = getGrid(state, 1);
  g.lairs[idx(g, 5, 8)] = { id: 'skeleton' };
  g.traps[idx(g, 5, 5)] = { id: 'spikes' };
  refresh(g);
  computeMods(state);
  return state;
}

export function zoneState(state, z) {
  if (!state.zones[z]) state.zones[z] = { z, grid: null, trapLevels: {}, monsterRanks: {}, heartLevel: 1, story: 0, stars: [], renown: 0, adapt: {}, freeStreak: 0, bossBeaten: false, roots: {} };
  return state.zones[z];
}

// Les prix du donjon suivent la puissance des héros de la zone (sinon tout devient gratuit en zone 5).
export const zoneCostMult = (z) => B.heroGrowth ** (10 * ((z === 'endless' ? 6 : z) - 1));
export const priceIn = (z, base) => Math.round(base * zoneCostMult(z));

// ---------- grilles (vivantes en mémoire, sérialisées dans la sauvegarde) ----------
const live = new WeakMap();
export function getGrid(state, z) {
  const zs = zoneState(state, z);
  let cache = live.get(zs);
  if (cache) return cache;
  let g;
  if (zs.grid) {
    g = zoneGrid(z === 'endless' ? 6 : z);
    Object.assign(g, { cells: zs.grid.cells.slice(), traps: { ...zs.grid.traps }, lairs: { ...zs.grid.lairs }, rooms: zs.grid.rooms.map((r) => ({ ...r })), dug: zs.grid.dug, hidden: zs.grid.hidden || {} });
    refresh(g);
  } else g = zoneGrid(z === 'endless' ? 6 : z, state.seed + (z === 'endless' ? 99 : z));
  live.set(zs, g);
  return g;
}
export function serializeGrids(state) {
  for (const [z, zs] of Object.entries(state.zones)) {
    const g = live.get(zs);
    if (g) zs.grid = { cells: g.cells.slice(), traps: { ...g.traps }, lairs: { ...g.lairs }, rooms: g.rooms.map((r) => ({ ...r })), dug: g.dug, hidden: g.hidden || {} };
  }
  return state;
}

// ---------- déblocages ----------
// Chaque élément de la zone N se débloque au fil des raids d'histoire de la zone N.
export const UNLOCKS = (() => {
  const items = [
    ...TRAPS.map((t) => ({ kind: 'trap', id: t.id, name: t.name, zone: t.unlock })),
    ...MONSTERS.map((m) => ({ kind: 'monster', id: m.id, name: m.name, zone: m.unlock })),
    ...ROOMS.filter((r) => r.id !== 'heart').map((r) => ({ kind: 'room', id: r.id, name: r.name, zone: r.unlock })),
  ];
  for (let z = 1; z <= 6; z++) {
    const list = items.filter((i) => i.zone === z);
    list.forEach((it, k) => { it.raid = Math.min(10, 1 + Math.floor((k * 10) / Math.max(1, list.length))); });
  }
  return items;
})();

export const isUnlocked = (state, kind, id) => {
  const u = UNLOCKS.find((x) => x.kind === kind && x.id === id);
  if (!u || u.zone === 0) return true;
  if (state.maxZone > u.zone) return true;
  return state.maxZone === u.zone && zoneState(state, u.zone).story > u.raid;
};

// ---------- mods (recherche + objets + Seigneur + Marques) ----------
const MULT = ['trapDmg', 'monsterHp', 'monsterDmg', 'championHp', 'championDmg', 'roomYield', 'spellDmg'];
const DOWN = { trapCdDown: 'trapCd', activeCdDown: 'activeCd', gaugeDrainDown: 'gaugeDrain', spellCostDown: 'spellCost', swapDown: 'swapMult' };
export function computeMods(state) {
  const list = [...researchMods(state), ...markMods(state)];
  for (const ch of state.champions) if (!ch.broken && !ch.captured) list.push(...gearStats(Object.values(ch.items)).mods);
  const sum = {};
  for (const m of list) for (const [k, v] of Object.entries(m)) sum[k] = typeof v === 'number' ? (sum[k] || 0) + v : v;
  const lordBonus = (state.lord.level - 1) * 0.01;
  const mods = { ...sum };
  for (const k of MULT) mods[k] = 1 + (sum[k] || 0) + (k === 'trapDmg' || k === 'monsterHp' ? lordBonus : 0);
  for (const k of Object.keys(sum)) if (k.startsWith('trap_')) mods[k] = 1 + sum[k];
  for (const [k, out] of Object.entries(DOWN)) mods[out] = Math.max(0.35, 1 - (sum[k] || 0));
  mods.possessedDmg = B.possessedBonus * (1 + (sum.possessedDmg || 0));
  state.mods = mods;
  return mods;
}

export const empriseMax = (state, z) => B.empriseBase + B.empirePerHeartLevel * (zoneState(state, z).heartLevel - 1) + (state.mods?.empriseBonus || 0) + shrineBonus(getGrid(state, z));

// ---------- construction ----------
const TRAP = (id) => TRAPS.find((t) => t.id === id);
export const lairEmprise = 4;
export function build(state, z, kind, id, x, y) {
  const g = getGrid(state, z), zs = zoneState(state, z);
  if (kind === 'fill') {
    const c = priceIn(z, 5);
    if (state.res.gold < c) return 'Pas assez d\'or.';
    const err = fillRock(g, x, y); if (err) return err;
    state.res.gold -= c; return null;
  }
  if (kind === 'dig') {
    const c = priceIn(z, digCost(g, B.digBase, B.digGrowth));
    if (state.res.gold < c) return 'Pas assez d\'or.';
    const wasRoots = g.cells[idx(g, x, y)] === 'roots';
    const err = dig(g, x, y); if (err) return err;
    if (wasRoots) zs.roots[idx(g, x, y)] = 2;
    state.res.gold -= c; return null;
  }
  if (!isUnlocked(state, kind === 'lair' ? 'monster' : kind, id)) return 'Pas encore débloqué.';
  const used = empriseUsed(g), max = empriseMax(state, z);
  if (kind === 'trap') {
    const d = TRAP(id), em = d.emprise * (state.curses?.doubleEmprise ? 2 : 1);
    const err = canPlaceTrap(g, id, x, y); if (err) return err;
    if (used + em > max) return 'Emprise insuffisante.';
    const price = priceIn(z, d.cost);
    if (state.res.gold < price) return 'Pas assez d\'or.';
    state.res.gold -= price; g.traps[idx(g, x, y)] = { id }; refresh(g); return null;
  }
  if (kind === 'lair') {
    const d = MONSTERS.find((m) => m.id === id);
    const err = canPlaceLair(g, id, x, y); if (err) return err;
    if (used + lairEmprise > max) return 'Emprise insuffisante.';
    const price = priceIn(z, d.lairCost);
    if (state.res.gold < price) return 'Pas assez d\'or.';
    state.res.gold -= price; g.lairs[idx(g, x, y)] = { id }; refresh(g); return null;
  }
  if (kind === 'room') {
    const d = roomDef(id);
    if (used + d.emprise > max) return 'Emprise insuffisante.';
    const price = priceIn(z, d.cost);
    if (state.res.gold < price) return 'Pas assez d\'or.';
    const err = placeRoom(g, id, x, y); if (err) return err;
    state.res.gold -= price; return null;
  }
  return 'Action inconnue.';
}

// Vendre : rend 50 % du prix.
export function sell(state, z, x, y) {
  const g = getGrid(state, z), i = idx(g, x, y);
  if (g.traps[i]) { state.res.gold += Math.round(priceIn(z, TRAP(g.traps[i].id).cost) / 2); delete g.traps[i]; refresh(g); return null; }
  if (g.lairs[i]) { state.res.gold += Math.round(priceIn(z, MONSTERS.find((m) => m.id === g.lairs[i].id).lairCost) / 2); delete g.lairs[i]; refresh(g); return null; }
  const r = g.rooms.find((o) => roomCells(g, o).includes(i));
  if (r) { state.res.gold += Math.round(priceIn(z, roomDef(r.id).cost) / 2); g.rooms = g.rooms.filter((o) => o !== r); refresh(g); return null; }
  return 'Rien à vendre ici.';
}

// ---------- champions ----------
export function championStats(ch) {
  const { stats } = gearStats(Object.values(ch.items));
  for (const t of ch.talents) { const T = TALENTS.find((x) => x.id === t); stats[T.stat] += T.v; }
  return stats;
}
export const availableChampions = (state) => state.champions.filter((c) => !c.broken && !c.captured);

// ---------- raids ----------
// XP de champion : suit la même courbe que la puissance des héros (le champion converge vers leur niveau)
export const championXpNeeded = (lvl) => Math.round(B.championXpNeed * B.heroGrowth ** (lvl - 1));
export const lordXpNeeded = (lvl) => Math.round(100 * B.lordXpGrowth ** (lvl - 1));

export function raidKinds(state, z) {
  const zs = zoneState(state, z);
  const out = [];
  if (zs.story < STORY_RAIDS) out.push({ kind: zs.story === BOSS_RAID ? 'boss' : GUILD_RAIDS.includes(zs.story) ? 'guild' : 'story', index: zs.story });
  if (zs.story > 0) out.push({ kind: 'free', index: Math.max(0, zs.story - 1) });
  for (const av of state.avengers) if (av.captive) out.push({ kind: 'retake', avenger: av.id });
  return out;
}

export function freeMult(zs) { return Math.max(B.freeRaidMin, 1 - B.freeRaidDecay * zs.freeStreak); }

// Retourne { opts (pour createRaid), meta }.
export function prepareRaid(state, z, spec, seed = state.seed + state.raidCount * 31 + 7) {
  computeMods(state);
  const rng = makeRng(seed);
  const zs = zoneState(state, z === 'endless' || z === 'weekly' ? 6 : z);
  let groups, curses = {}, meta = { zone: z, ...spec, avengers: [] }, grid, tier, trapLevels = zs.trapLevels, monsterRanks = zs.monsterRanks;
  if (z === 'weekly') {
    const wc = weeklyChallenge(spec.week);
    return { opts: { grid: wc.grid, groups: wc.groups, zone: 6, seed: wc.seed, trapLevels: wc.trapLevels, monsterRanks: wc.monsterRanks, mods: {}, level: 30 }, meta: { ...meta, week: spec.week || wc.seed } };
  }
  if (z === 'endless') {
    const e = endlessGroups(state.endless.tier, seed);
    groups = e.groups; curses = e.effect; meta.curses = e.curses.map((c) => c.name);
    grid = getGrid(state, 'endless'); tier = B.heroGrowth ** 50;
    const ez = zoneState(state, 'endless'); trapLevels = ez.trapLevels; monsterRanks = ez.monsterRanks;
  } else {
    grid = getGrid(state, z);
    const idxR = spec.kind === 'retake' ? Math.max(0, zs.story - 1) : spec.index;
    groups = makeGroups(rng, z, idxR, { renown: zs.renown, adapt: zs.adapt, story: spec.kind === 'boss' });
    if (spec.kind === 'guild') {
      // raid de guilde : tous les héros d'une même guilde
      const gid = rng.pick(['dawn', 'grey', 'scarlet', 'hounds', 'arrows'].filter((g) => ZONES[z - 1].classes.some((c) => HEROES.find((h) => h.id === c).guild === g)));
      const cls = ZONES[z - 1].classes.filter((c) => HEROES.find((h) => h.id === c).guild === gid);
      for (const grp of groups) for (const h of grp) { h.cls = rng.pick(cls); h.guild = gid; }
      meta.guild = gid;
    }
    // adaptation : résistance apprise
    for (const grp of groups) for (const h of grp) {
      h.learned = {};
      for (const [t, a] of Object.entries(zs.adapt)) if (rng.chance(Math.min(1, a * 2.5))) h.learned[t] = a * (1 - (state.mods.trapHidden || 0));
    }
    // Vengeurs en attente : ils rejoignent le raid (ou la reprise)
    const avs = spec.kind === 'retake' ? state.avengers.filter((a) => a.id === spec.avenger) : state.avengers.filter((a) => a.pending && !a.captive).slice(0, 1);
    for (const av of avs) { groups.push(avengerGroup(av, zoneLevel(z, idxR))); meta.avengers.push(av); av.pending = false; }
  }
  const crypts = grid.rooms.filter((r) => r.id === 'crypt').length;
  const champions = availableChampions(state).slice(0, Math.min(B.champsBase + B.champsPerCrypt * crypts, 6)).map((c) => ({ uid: c.uid, cls: c.cls, level: c.level, name: c.name, legend: c.legend, stats: championStats(c) }));
  const opts = { grid, groups, zone: z === 'endless' ? 6 : z, tier, seed, trapLevels, monsterRanks, champions, mods: { ...state.mods }, level: state.lord.level, heartLevel: zs.heartLevel, startId: state.startBody, curses };
  if (curses.fragileHeart) opts.heartLevel = -2;
  return { opts, meta };
}

// Hook de butin pendant le raid
export function lootHook(state, meta) {
  const zs = zoneState(state, typeof meta.zone === 'number' ? meta.zone : 6);
  return (w, u, finished) => {
    if (meta.zone === 'weekly') return;
    const p = finished ? B.dropChanceFinished : B.dropChance;
    if (w.rng.next() < p || u.boss || u.avenger) {
      const ancestral = meta.zone === 'endless' && state.endless.tier >= 20;
      const it = makeItem(w.rng, u.level, { magicFind: (state.mods.magicFind || 0) + zs.renown / 200, legendary: u.boss ? undefined : undefined, rarity: u.boss || u.avenger ? 'legendary' : undefined, ancestral: ancestral && w.rng.chance(0.2) });
      w.stats.loot.push(it);
    }
  };
}

// Applique le résultat. Retourne le résumé du bilan.
export function applyRaid(state, meta, w) {
  const rng = makeRng(w.rng.state ^ 0x5bd1);
  const z = meta.zone, numericZ = typeof z === 'number' ? z : 6;
  const zs = zoneState(state, z === 'endless' ? 'endless' : numericZ);
  const zsMain = zoneState(state, numericZ);
  const st = w.stats, win = w.result === 'win';
  const sum = { win, gold: 0, bones: 0, research: 0, essence: 0, souls: {}, uniqueSouls: [], loot: [], msgs: [], stars: 0, unlocks: [], lordLevel: 0 };
  state.raidCount++;
  state.playMinutes += 5.5;
  if (z === 'weekly') {
    const score = weeklyScore(w);
    const best = state.endless.weeklyBest[meta.week] || 0;
    if (score > best) state.endless.weeklyBest[meta.week] = score;
    sum.msgs.push(`Score : ${score} (record : ${Math.max(score, best)})`);
    return sum;
  }
  const keep = win ? 1 : B.defeatLootKeep;
  // income : réglage par zone (données) qui fixe la durée de chaque zone
  const kindMult = (meta.kind === 'free' ? freeMult(zsMain) : meta.kind === 'endless' ? 1 : 0.8) * (z === 'endless' ? B.endlessIncome : ZONES[numericZ - 1].income);
  const g = w.g;
  const income = roomIncome(g, w.pillaged, state.mods);
  sum.gold = Math.round((st.gold * kindMult * (1 + (state.mods.goldFind || 0)) + income.gold) * keep);
  sum.bones = Math.round((st.bones * kindMult * (1 + (state.mods.boneFind || 0)) + income.bones) * keep);
  sum.research = Math.round(income.research * (1 + (state.mods.researchBonus || 0)) * keep);
  for (const [c, n] of Object.entries(st.souls)) sum.souls[c] = win ? n : Math.floor(n * keep);
  sum.uniqueSouls = st.uniqueSouls.slice();
  const lootCount = Math.ceil(st.loot.length * keep);
  sum.loot = st.loot.slice(0, lootCount);
  if (!win) { const lost = Math.round(state.res.gold * B.defeatGoldLoss); state.res.gold -= lost; sum.msgs.push(`Un héros a volé une relique du Cœur ! Tu perds ${lost} or.`); }
  // histoire
  if (win && ['story', 'guild', 'boss'].includes(meta.kind) && meta.index === zs.story) {
    const stars = 1 + (st.heartTouched ? 0 : 1) + (st.finished >= 1 + Math.floor(meta.index / 4) ? 1 : 0);
    const prev = zs.stars[meta.index] || 0;
    if (stars > prev) { sum.research += 3 * (stars - prev); zs.stars[meta.index] = stars; }
    sum.stars = stars;
    zs.story++;
    zs.freeStreak = 0;
    if (GUILD_RAIDS.includes(meta.index) || meta.kind === 'boss') sum.loot.push(makeItem(rng, zoneLevel(numericZ, meta.index) + 2, { rarity: 'legendary' }));
    else sum.loot.push(makeItem(rng, zoneLevel(numericZ, meta.index), { rarity: rng.chance(0.3) ? 'rare' : 'magic' }));
    for (const u of UNLOCKS) if (u.zone === numericZ && u.raid === meta.index + 1 - 0 && state.maxZone === numericZ) sum.unlocks.push(u.name);
    for (const u of UNLOCKS) if (u.zone === numericZ && u.raid === zs.story - 1 && state.maxZone === numericZ && !sum.unlocks.includes(u.name)) sum.unlocks.push(u.name);
    if (meta.kind === 'boss') {
      zs.bossBeaten = true;
      const boss = ZONES[numericZ - 1].boss;
      if (!sum.uniqueSouls.some((s) => s.id === boss.id)) sum.uniqueSouls.push({ id: boss.id, name: boss.name, cls: boss.cls, level: zoneLevel(numericZ, 11) + 2 });
      sum.essence += 20 * numericZ; sum.research += 15;
      if (numericZ < 6 && state.maxZone === numericZ) { state.maxZone++; zoneState(state, state.maxZone); sum.unlocks.push('Zone ' + state.maxZone + ' : ' + ZONES[state.maxZone - 1].name); }
      if (numericZ === 6) { state.endless.unlocked = true; zoneState(state, 'endless'); sum.unlocks.push('Le Siège éternel'); }
    }
  } else if (meta.kind === 'free') zs.freeStreak++;
  if (z === 'endless' && win) {
    sum.msgs.push(`Palier ${state.endless.tier} vaincu !`);
    state.res.abyss += B.abyssPerTier + Math.floor(state.endless.tier / 10);
    state.endless.best = Math.max(state.endless.best, state.endless.tier);
    state.endless.tier++;
  }
  // adaptation
  const totalTrap = Object.values(st.trapDamage).reduce((a, b) => a + b, 0) || 1;
  for (const t of new Set([...Object.keys(zsMain.adapt), ...Object.keys(st.trapDamage)])) {
    const share = (st.trapDamage[t] || 0) / totalTrap;
    zsMain.adapt[t] = Math.min(B.adaptMax, (zsMain.adapt[t] || 0) * B.adaptDecay + share * 0.12);
    if (zsMain.adapt[t] < 0.01) delete zsMain.adapt[t];
    else if (zsMain.adapt[t] > 0.15 && share > 0.4) sum.msgs.push(`Les héros apprennent à se méfier de tes ${TRAP(t).name}.`);
  }
  // renommée
  if (win) zsMain.renown = Math.min(100, zsMain.renown + B.renownPerWin * (meta.kind === 'free' ? 0.5 : 1) + st.fled);
  // champions : XP, brisés
  for (const ch of state.champions) {
    if (ch.broken > 0) ch.broken--;
    const xp = (st.champXp[ch.uid] || 0) * (1 + (state.mods.xpBonus || 0));
    ch.xp += xp;
    while (ch.xp >= championXpNeeded(ch.level)) { ch.xp -= championXpNeeded(ch.level); ch.level++; sum.msgs.push(`${ch.name} passe niveau ${ch.level}.`); }
    if (st.brokenChampions.includes(ch.uid)) { ch.broken = 1; sum.msgs.push(`${ch.name} est brisé pour 1 raid.`); }
  }
  // Seigneur
  state.lord.xp += Math.round((B.lordXpPerRaid + st.lordXp) * (win ? 1 : 0.5) * (1 + (state.mods.xpBonus || 0)));
  while (state.lord.level < B.lordMaxLevel && state.lord.xp >= lordXpNeeded(state.lord.level)) { state.lord.xp -= lordXpNeeded(state.lord.level); state.lord.level++; sum.lordLevel = state.lord.level; }
  // guildes
  resolveAvengers(state, w, meta.avengers || [], rng, sum.msgs);
  decayGrudges(state);
  // racines (zone 3) : repoussent après 2 raids
  for (const [i, n] of Object.entries(zsMain.roots)) {
    if (n - 1 > 0) { zsMain.roots[i] = n - 1; continue; }
    delete zsMain.roots[i];
    const gz = getGrid(state, numericZ);
    if (gz.cells[i] === 'floor' && !gz.traps[i] && !gz.lairs[i] && !wouldBlock(gz, [+i])) { gz.cells[i] = 'roots'; refresh(gz); sum.msgs.push('Des racines ont repoussé dans ton donjon.'); }
  }
  // codex & dernier niveau vu
  for (const c of st.heroesSeen) state.codex.heroes[c] = true;
  for (const u of w.units) if (u.team === 1) state.lastHeroLevel[u.def.id] = Math.max(state.lastHeroLevel[u.def.id] || 1, u.level);
  for (const it of sum.loot) if (it.legendary) state.codex.legendaries[it.legendary] = true;
  for (const av of meta.avengers || []) state.codex.avengers[av.id] = av.name;
  // crédit des ressources
  state.res.gold += sum.gold; state.res.bones += sum.bones; state.res.research += sum.research; state.res.essence += sum.essence;
  for (const [c, n] of Object.entries(sum.souls)) state.res.souls[c] = (state.res.souls[c] || 0) + n;
  state.res.uniqueSouls.push(...sum.uniqueSouls);
  const room = invSize(state) - state.inventory.length;
  const kept = sum.loot.slice(0, Math.max(0, room));
  state.inventory.push(...kept);
  if (kept.length < sum.loot.length) { const lost = sum.loot.length - kept.length; state.res.shards += lost * 3; sum.msgs.push(`Inventaire plein : ${lost} objet(s) récupéré(s) en Éclats.`); }
  computeMods(state);
  return sum;
}
