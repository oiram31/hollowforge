// Forge : objets (récupérer, enchanter, améliorer, transmuter), résurrection, talents, améliorations du donjon.
import { BALANCE as B } from '../data/balance.js';
import { TRAPS } from '../data/traps.js';
import { MONSTERS } from '../data/monsters.js';
import { HEROES } from '../data/heroes.js';
import { RARITIES } from '../data/affixes.js';
import { makeItem, rollAffix } from './loot.js';
import { addGrudge, heroName } from './guilds.js';

const zm = (zs) => B.heroGrowth ** (10 * ((zs?.z === 'endless' ? 6 : zs?.z || 1) - 1));

const RANK = ['common', 'magic', 'rare', 'legendary', 'set', 'cursed'];
const take = (state, uid) => { const k = state.inventory.findIndex((i) => i.uid === uid); return k < 0 ? null : state.inventory.splice(k, 1)[0]; };
const m = (state, k) => state.mods?.[k] || 0;

export function salvage(state, uid) {
  const it = take(state, uid);
  if (!it) return 'Objet introuvable.';
  state.res.shards += Math.round(B.salvageShards[it.rarity] * (1 + it.ilvl * 0.05) * (1 + m(state, 'shardBonus')));
  return null;
}

export function salvageBelow(state, rarity) {
  const lim = RANK.indexOf(rarity);
  const list = state.inventory.filter((i) => RANK.indexOf(i.rarity) <= lim && i.rarity !== 'set' && i.rarity !== 'legendary');
  for (const i of list) salvage(state, i.uid);
  return list.length;
}

export const enchantCost = (it) => Math.round((5 + it.ilvl) * 1.5 ** (it.enchants || 0) * (1 - m({ mods: {} }, 'x')));
export function enchant(state, it, k, rng) {
  const cost = Math.round(enchantCost(it) * (1 - (state.mods?.enchantDown || 0)));
  if (!it.affixes[k]) return 'Choisis un affixe.';
  if (state.res.shards < cost) return 'Pas assez d\'Éclats.';
  if (state.res.essence < 1) return 'Il faut 1 Essence.';
  state.res.shards -= cost; state.res.essence -= 1;
  it.affixes[k] = rollAffix(rng, it.ilvl, it.affixes.map((a) => a.id));
  it.enchants = (it.enchants || 0) + 1;
  return null;
}

export const upgradeRarityCost = (it) => 20 + it.ilvl * 2;
export function upgradeRarity(state, it, rng) {
  if (it.rarity !== 'magic' && it.rarity !== 'common') return 'Seuls les objets communs ou magiques peuvent monter en rareté.';
  const cost = upgradeRarityCost(it);
  if (state.res.shards < cost) return 'Pas assez d\'Éclats.';
  state.res.shards -= cost;
  it.rarity = it.rarity === 'common' ? 'magic' : 'rare';
  const R = RARITIES.find((r) => r.id === it.rarity);
  while (it.affixes.length < R.affixes[0]) it.affixes.push(rollAffix(rng, it.ilvl, it.affixes.map((a) => a.id)));
  return null;
}

export function transmute(state, uids, rng) {
  const items = uids.map((u) => state.inventory.find((i) => i.uid === u));
  if (items.length !== 3 || items.some((i) => !i || i.rarity !== 'legendary')) return 'Il faut 3 légendaires.';
  const ilvl = Math.max(...items.map((i) => i.ilvl));
  uids.forEach((u) => take(state, u));
  const it = makeItem(rng, ilvl, { rarity: 'legendary', ancestral: items.some((i) => i.ancestral) });
  state.inventory.push(it);
  return it;
}

export function distill(state, cls) {
  if (!(state.res.souls[cls] > 0)) return 'Aucune âme de cette classe.';
  state.res.souls[cls]--;
  state.res.essence += B.essencePerSoul + (state.mods?.essenceBonus || 0);
  return null;
}

export const cryptSize = (state) => Math.min(B.cryptMax, B.cryptBase + (state.mods?.cryptSize || 0));
export const resurrectCost = (state) => Math.round(B.resurrectEssence * (1 + state.champions.length * 0.35) * (1 - (state.mods?.resurrectDown || 0)));

// unique = âme unique (boss ou Vengeur) ; sinon âme de classe
export function resurrect(state, cls, rng, unique = null) {
  if (state.champions.length >= cryptSize(state)) return 'La crypte est pleine.';
  const cost = resurrectCost(state);
  if (state.res.essence < cost) return 'Pas assez d\'Essence.';
  if (unique) { const k = state.res.uniqueSouls.indexOf(unique); if (k < 0) return 'Âme introuvable.'; state.res.uniqueSouls.splice(k, 1); cls = unique.cls; }
  else if (!(state.res.souls[cls] > 0)) return 'Il faut une âme pure de cette classe.';
  else state.res.souls[cls]--;
  state.res.essence -= cost;
  const def = HEROES.find((h) => h.id === cls);
  const level = unique?.level || Math.max(1, (state.lastHeroLevel?.[cls] || 1));
  const ch = {
    uid: 'c' + Math.floor(rng.next() * 1e9).toString(36), cls, name: unique?.name || heroName(rng), guild: unique?.guild || def.guild, level, xp: 0,
    items: { weapon: null, armor: null, talisman: null, relic: null }, talents: [], broken: 0, captured: null,
    legend: unique ? { id: unique.id, traits: unique.traits || [] } : null,
  };
  state.champions.push(ch);
  const av = addGrudge(state, ch.guild, rng, unique ? 30 : undefined);
  return { ch, avenger: av };
}

export const TALENTS = [
  { id: 'vigor', name: 'Vigueur sombre', desc: '+20 % PV', stat: 'hp', v: 0.2 },
  { id: 'fury', name: 'Fureur du tombeau', desc: '+20 % dégâts', stat: 'dmg', v: 0.2 },
  { id: 'mastery', name: 'Maîtrise noire', desc: '−20 % recharge des compétences', stat: 'cdr', v: 0.2 },
];
export const talentCost = (ch) => ({ soul: 1 + ch.talents.length, essence: 8 * (1 + ch.talents.length) });
export function learnTalent(state, ch, id) {
  if (ch.talents.includes(id)) return 'Déjà appris.';
  const c = talentCost(ch);
  if ((state.res.souls[ch.cls] || 0) < c.soul) return `Il faut ${c.soul} âme(s) de cette classe.`;
  if (state.res.essence < c.essence) return 'Pas assez d\'Essence.';
  state.res.souls[ch.cls] -= c.soul; state.res.essence -= c.essence;
  ch.talents.push(id);
  return null;
}

export function equip(state, ch, uid) {
  const it = take(state, uid);
  if (!it) return 'Objet introuvable.';
  if (ch.items[it.slot]) state.inventory.push(ch.items[it.slot]);
  ch.items[it.slot] = it;
  return null;
}
export function unequip(state, ch, slot) {
  if (!ch.items[slot]) return null;
  if (state.inventory.length >= invSize(state)) return 'Inventaire plein.';
  state.inventory.push(ch.items[slot]); ch.items[slot] = null; return null;
}
export const invSize = (state) => B.inventorySize + (state.mods?.invSize || 0);

// Améliorations du donjon (par zone)
export const trapUpCost = (id, lvl, zs) => Math.round(zm(zs) * TRAPS.find((t) => t.id === id).cost * 0.6 * B.upgradeCostGrowth ** lvl);
export const rankUpCost = (id, rank, zs) => Math.round(zm(zs) * MONSTERS.find((x) => x.id === id).lairCost * 0.6 * B.upgradeCostGrowth ** rank);
export const heartUpCost = (lvl, zs) => Math.round(zm(zs) * 150 * B.upgradeCostGrowth ** lvl);

export function upgradeTrap(state, zs, id) {
  const lvl = zs.trapLevels[id] || 1;
  if (lvl >= 5) return 'Niveau maximum.';
  const c = trapUpCost(id, lvl, zs);
  if (state.res.bones < c) return 'Pas assez de débris.';
  state.res.bones -= c; zs.trapLevels[id] = lvl + 1; return null;
}
export function upgradeRank(state, zs, id) {
  const r = zs.monsterRanks[id] || 1;
  if (r >= 10) return 'Rang maximum.';
  const c = rankUpCost(id, r, zs);
  if (state.res.gold < c) return 'Pas assez d\'or.';
  state.res.gold -= c; zs.monsterRanks[id] = r + 1; return null;
}
export function upgradeHeart(state, zs) {
  if (zs.heartLevel >= 10) return 'Niveau maximum.';
  const c = heartUpCost(zs.heartLevel, zs);
  if (state.res.bones < c) return 'Pas assez de débris.';
  state.res.bones -= c; zs.heartLevel++; return null;
}
