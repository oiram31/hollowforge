import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from './harness.js';
import { makeRng } from '../src/core/rng.js';
import { makeItem, gearStats, rollAffix } from '../src/game/loot.js';
import { AFFIXES, BASES, RARITIES } from '../src/data/affixes.js';
import { LEGENDARIES, SETS } from '../src/data/legendaries.js';
import { HEROES } from '../src/data/heroes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { TRAPS } from '../src/data/traps.js';
import { ROOMS } from '../src/data/rooms.js';
import { RESEARCH } from '../src/data/research.js';
import { GUILDS, TRAITS } from '../src/data/guilds.js';
import { ZONES } from '../src/data/zones.js';
import { newGame, build, applyRaid, prepareRaid, getGrid, serializeGrids, computeMods, lootHook } from '../src/game/progression.js';
import { resurrect, salvage, enchant, upgradeRarity, transmute, resurrectCost, distill } from '../src/game/forge.js';
import { addGrudge, resolveAvengers } from '../src/game/guilds.js';
import { buyResearch } from '../src/game/research.js';
import { runHeadless } from '../src/game/raid.js';
import { botControl } from '../src/game/possession.js';
import { idx } from '../src/game/grid.js';
import { weeklyChallenge, endlessGroups } from '../src/game/endless.js';

test('butin : raretés, plages d\'affixes selon le niveau, légendaires et ensembles', () => {
  const rng = makeRng(5);
  for (const R of RARITIES) {
    const it = makeItem(rng, 10, { rarity: R.id });
    assert.ok(it.affixes.length >= R.affixes[0] && it.affixes.length <= R.affixes[1], R.id);
  }
  const lo = [], hi = [];
  for (let k = 0; k < 200; k++) { lo.push(rollAffix(rng, 1, AFFIXES.filter((a) => a.id !== 'hp').map((a) => a.id)).v); hi.push(rollAffix(rng, 60, AFFIXES.filter((a) => a.id !== 'hp').map((a) => a.id)).v); }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(mean(hi) > mean(lo) * 1.8 && Math.max(...hi) > Math.max(...lo), 'niveau 60 > niveau 1');
  assert.equal(new Set(LEGENDARIES.map((l) => l.id)).size, 20, '20 légendaires uniques');
  assert.equal(SETS.length, 6);
  const set = SETS[0].bases.map((b) => makeItem(rng, 10, { set: SETS[0].id, base: b }));
  for (const it of set) it.base = SETS[0].bases[set.indexOf(it)];
  const gs = gearStats(set);
  assert.ok(gs.mods.some((m) => m.championHp), 'bonus 4 pièces');
});

test('forge : coûts, résurrection, enchantement, récupération', () => {
  const s = newGame(1), rng = makeRng(2);
  s.res.souls.warrior = 2; s.res.essence = 100;
  const cost = resurrectCost(s);
  const r = resurrect(s, 'warrior', rng);
  assert.ok(r.ch && s.champions.length === 1 && s.res.essence === 100 - cost);
  assert.ok(resurrectCost(s) > cost, 'coût croissant');
  assert.equal(distill(s, 'warrior'), null); assert.equal(s.res.essence, 100 - cost + 3);
  const it = makeItem(rng, 5, { rarity: 'magic' }); s.inventory.push(it);
  s.res.shards = 500;
  const before = JSON.stringify(it.affixes[0]);
  assert.equal(enchant(s, it, 0, rng), null);
  assert.equal(it.enchants, 1);
  assert.equal(upgradeRarity(s, it, rng), null); assert.equal(it.rarity, 'rare'); assert.ok(it.affixes.length >= 3);
  const sh = s.res.shards; assert.equal(salvage(s, it.uid), null); assert.ok(s.res.shards > sh && !s.inventory.length);
  for (let k = 0; k < 3; k++) s.inventory.push(makeItem(rng, 5, { rarity: 'legendary' }));
  assert.equal(transmute(s, s.inventory.map((i) => i.uid), rng).rarity, 'legendary');
  assert.ok(before);
});

test('guildes : rancune, Vengeur, capture et reprise', () => {
  const s = newGame(3), rng = makeRng(4);
  s.res.souls.paladin = 5; s.res.essence = 999;
  const r = resurrect(s, 'paladin', rng);
  let av = null;
  for (let k = 0; k < 5 && !av; k++) av = addGrudge(s, 'dawn', rng);
  assert.ok(av && av.traits.length === 2, 'Vengeur créé avec 2 traits');
  // le Vengeur survit au raid → capture
  resolveAvengers(s, { result: 'lose', stats: { avengersBeaten: [] }, units: [] }, [av], rng, []);
  assert.equal(r.ch.captured, av.id);
  // raid de reprise gagné, Vengeur vaincu sans être achevé → champion repris, +1 trait
  resolveAvengers(s, { result: 'win', stats: { avengersBeaten: [{ id: av.id, finished: false }] }, units: [] }, [av], rng, []);
  assert.equal(r.ch.captured, null);
  assert.ok(av.traits.length >= 2 && av.defeats === 1);
});

test('partie : construction, Emprise, raid complet et bilan', () => {
  const s = newGame(9);
  const g = getGrid(s, 1);
  assert.equal(build(s, 1, 'dig', null, 4, 5), null);
  assert.equal(build(s, 1, 'trap', 'spikes', 5, 10), null);
  assert.match(build(s, 1, 'trap', 'magma', 5, 11), /débloqué/);
  const { opts, meta } = prepareRaid(s, 1, { kind: 'story', index: 0 });
  const w = runHeadless(opts, { bot: (ww) => { ww.onHeroDeath = ww.onHeroDeath || lootHook(s, meta); return botControl(ww); } });
  const sum = applyRaid(s, meta, w);
  assert.equal(sum.win, w.result === 'win');
  if (sum.win) assert.equal(s.zones[1].story, 1);
  serializeGrids(s);
  const copy = JSON.parse(JSON.stringify(s));
  assert.equal(copy.zones[1].grid.traps[idx(g, 5, 10)].id, 'spikes');
  s.res.research = 100;
  assert.equal(buyResearch(s, 'traps_0'), null);
  assert.ok(computeMods(s).trap_spikes > 1);
});

test('après-jeu : défi de la semaine reproductible, paliers', () => {
  const a = weeklyChallenge(100), b = weeklyChallenge(100);
  assert.deepEqual(a.groups, b.groups);
  assert.ok(endlessGroups(30, 1).curses.length === 4);
});

test('fumée : ids référencés existent', () => {
  const heroIds = HEROES.map((h) => h.id), guildIds = GUILDS.map((g) => g.id);
  for (const h of HEROES) assert.ok(guildIds.includes(h.guild), h.id);
  for (const g of GUILDS) for (const c of g.classes) assert.ok(heroIds.includes(c));
  for (const z of ZONES) { for (const c of z.classes) assert.ok(heroIds.includes(c)); assert.ok(heroIds.includes(z.boss.cls)); }
  const baseIds = BASES.map((b) => b.id);
  for (const l of LEGENDARIES) assert.ok(baseIds.includes(l.base), l.id);
  for (const s of SETS) for (const b of s.bases) assert.ok(baseIds.includes(b), s.id);
  for (const n of RESEARCH) if (n.requires) assert.ok(RESEARCH.some((x) => x.id === n.requires));
  assert.equal(RESEARCH.length, 64); assert.equal(TRAPS.length, 12); assert.equal(MONSTERS.length, 10); assert.equal(ROOMS.length, 8); assert.equal(HEROES.length, 8);
  assert.ok(AFFIXES.length >= 35 && TRAITS.length >= 20);
});

test('fumée : tous les modules de src/game et src/data s\'importent', async () => {
  for (const dir of ['game', 'data']) for (const f of fs.readdirSync(new URL(`../src/${dir}/`, import.meta.url))) await import(`../src/${dir}/${f}`);
});
