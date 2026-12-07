// Butin à la Diablo : génération, statistiques, comparaison.
import { AFFIXES, BASES, RARITIES, CURSES_ITEM, SLOTS } from '../data/affixes.js';
import { LEGENDARIES, SETS } from '../data/legendaries.js';
import { BALANCE as B } from '../data/balance.js';

let uidN = 0;
export const newUid = (rng) => 'i' + Date.now().toString(36).slice(-4) + (uidN++).toString(36) + Math.floor(rng.next() * 1e6).toString(36);

export const rarityOf = (id) => RARITIES.find((r) => r.id === id);
export const baseOf = (id) => BASES.find((b) => b.id === id);

export function rollRarity(rng, magicFind = 0, ilvl = 1) {
  const W = { ...B.rarityWeights };
  W.magic *= 1 + magicFind; W.rare *= 1 + magicFind * 1.5; W.legendary *= (1 + magicFind * 2) * (ilvl < 5 ? 0.3 : 1); W.set *= 1 + magicFind;
  const total = Object.values(W).reduce((a, b) => a + b, 0);
  let r = rng.next() * total;
  for (const [k, v] of Object.entries(W)) { r -= v; if (r <= 0) return k; }
  return 'common';
}

export function rollAffix(rng, ilvl, exclude = []) {
  const pool = AFFIXES.filter((a) => !exclude.includes(a.id));
  const a = rng.pick(pool);
  const v = (a.min + rng.next() * (a.max - a.min)) * (1 + ilvl * a.scale);
  return { id: a.id, v: Math.round(v * 1000) / 1000 };
}

// opts: { rarity, magicFind, legendary, set, ancestral, base }
export function makeItem(rng, ilvl, opts = {}) {
  const rarity = opts.rarity || (opts.legendary ? 'legendary' : opts.set ? 'set' : rollRarity(rng, opts.magicFind || 0, ilvl));
  const it = { uid: newUid(rng), rarity, ilvl, affixes: [] };
  if (rarity === 'legendary') {
    const L = opts.legendary ? LEGENDARIES.find((l) => l.id === opts.legendary) : rng.pick(LEGENDARIES);
    it.legendary = L.id; it.base = L.base; it.name = L.name; it.ancestral = !!opts.ancestral;
  } else if (rarity === 'set') {
    const S = opts.set ? SETS.find((s) => s.id === opts.set) : rng.pick(SETS);
    it.set = S.id; it.base = rng.pick(S.bases);
  } else it.base = opts.base || rng.pick(BASES).id;
  const R = rarityOf(rarity);
  const n = rng.int(R.affixes[0], R.affixes[1]);
  for (let k = 0; k < n; k++) it.affixes.push(rollAffix(rng, ilvl, it.affixes.map((a) => a.id)));
  if (rarity === 'cursed') { const c = rng.pick(CURSES_ITEM); it.curse = c.id; it.affixes.forEach((a) => { a.v = Math.round(a.v * 1.5 * 1000) / 1000; }); }
  it.slot = baseOf(it.base).slot;
  if (!it.name) it.name = itemName(it);
  return it;
}

export function itemName(it) {
  const b = baseOf(it.base).name;
  if (it.set) return `${b} — ${SETS.find((s) => s.id === it.set).name}`;
  if (it.rarity === 'common') return b;
  if (it.rarity === 'cursed') return `${b} maudit`;
  if (it.rarity === 'magic') return `${b} enchanté`;
  return `${b} ${['du Fiel', 'des Ombres', 'de Cendre', 'du Tombeau', 'de la Nuit'][it.uid.length % 5]}`;
}

const pct = (v) => Math.round(v * 100) + ' %';
export function affixText(a) {
  const d = AFFIXES.find((x) => x.id === a.id);
  return d.name.replace('{p}', pct(a.v)).replace('{v}', Math.round(a.v * 10) / 10);
}
export function itemLines(it) {
  const lines = [];
  const imp = baseOf(it.base).implicit;
  const IMP = { dmg: 'dégâts', hp: 'PV', crit: 'critique', cdr: 'recharge des compétences', atkspd: "vitesse d'attaque", res_shadow: "résistance à l'ombre" };
  lines.push((imp[0] === 'armor' ? `+${Math.round(imp[1] * (1 + it.ilvl * 0.08))} armure` : `+${pct(imp[1])} ${IMP[imp[0]] || imp[0]}`));
  for (const a of it.affixes) lines.push(affixText(a));
  if (it.legendary) { const L = LEGENDARIES.find((l) => l.id === it.legendary); lines.push('★ ' + L.desc + (it.ancestral ? ' (ancestral ×1,5)' : '')); }
  if (it.curse) { const c = CURSES_ITEM.find((x) => x.id === it.curse); lines.push('✖ ' + c.name.replace('{p}', pct(Math.abs(c.v))).replace('{v}', Math.abs(c.v))); }
  return lines;
}

// Statistiques d'un ensemble d'objets équipés (+ mods de donjon)
export function gearStats(items) {
  const st = { hp: 0, dmg: 0, armor: 0, crit: 0, lifesteal: 0, cdr: 0, speed: 0, atkspd: 0, res: {} };
  const mods = [];
  const add = (stat, v) => {
    if (stat.startsWith('res_')) st.res[stat.slice(4)] = (st.res[stat.slice(4)] || 0) + v;
    else st[stat] = (st[stat] || 0) + v;
  };
  const setCount = {};
  for (const it of items) {
    if (!it) continue;
    const imp = baseOf(it.base).implicit;
    add(imp[0], imp[0] === 'armor' ? imp[1] * (1 + it.ilvl * 0.08) : imp[1]);
    for (const a of it.affixes) { const d = AFFIXES.find((x) => x.id === a.id); if (d.stat) add(d.stat, a.v); else mods.push({ [d.mod]: a.v }); }
    if (it.legendary) { const L = LEGENDARIES.find((l) => l.id === it.legendary); mods.push(scaleMod(L.mod, it.ancestral ? 1.5 : 1)); }
    if (it.curse) { const c = CURSES_ITEM.find((x) => x.id === it.curse); if (c.stat) add(c.stat, c.v); else mods.push({ [c.mod]: c.v }); }
    if (it.set) setCount[it.set] = (setCount[it.set] || 0) + 1;
  }
  for (const [id, n] of Object.entries(setCount)) {
    const S = SETS.find((s) => s.id === id);
    if (n >= 2) add(S.two.stat, S.two.v);
    if (n >= 4) mods.push(S.four.mod);
  }
  st.res = Object.fromEntries(Object.entries(st.res).map(([k, v]) => [k, Math.min(0.75, v)]));
  return { stats: st, mods };
}
const scaleMod = (m, k) => Object.fromEntries(Object.entries(m).map(([a, v]) => [a, typeof v === 'number' ? v * k : v]));

// Puissance approximative d'un objet (tri, comparaison vert/rouge, bot)
export function itemScore(it) {
  if (!it) return 0;
  const { stats, mods } = gearStats([it]);
  let s = stats.hp + stats.dmg * 1.3 + stats.armor / 100 + stats.crit * 1.5 + stats.lifesteal + stats.cdr + stats.speed * 0.5 + stats.atkspd + Object.values(stats.res).reduce((a, b) => a + b, 0) * 0.3;
  for (const m of mods) for (const v of Object.values(m)) s += typeof v === 'number' ? Math.abs(v) : 0.3;
  return s;
}

export { SLOTS };
