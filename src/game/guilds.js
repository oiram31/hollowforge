// Guildes : rancune, Vengeurs (Nemesis), capture et reprise.
import { GUILDS, TRAITS, FIRST_NAMES, EPITHETS } from '../data/guilds.js';
import { BALANCE as B } from '../data/balance.js';

export const guildDef = (id) => GUILDS.find((g) => g.id === id);
export const newGuilds = () => Object.fromEntries(GUILDS.map((g) => [g.id, { grudge: 0, tier: 0 }]));
export const heroName = (rng) => `${rng.pick(FIRST_NAMES)} ${rng.pick(EPITHETS)}`;

// Appelé à chaque résurrection. Retourne un Vengeur créé si un seuil est franchi.
export function addGrudge(state, guild, rng, amount = B.grudgePerResurrect) {
  const g = state.guilds[guild];
  if (!g) return null;
  g.grudge = Math.min(100, g.grudge + amount);
  const th = B.avengerThresholds[g.tier];
  if (th !== undefined && g.grudge >= th) { g.tier++; return spawnAvenger(state, guild, rng); }
  return null;
}

export function spawnAvenger(state, guild, rng, traitCount = 2) {
  const gd = guildDef(guild);
  const traits = [];
  while (traits.length < traitCount) { const t = rng.pick(TRAITS).id; if (!traits.includes(t)) traits.push(t); }
  const av = { id: 'av' + Math.floor(rng.next() * 1e9).toString(36), guild, cls: rng.pick(gd.classes), name: heroName(rng), traits, defeats: 0, captive: null, pending: true, levelBonus: 3 };
  state.avengers.push(av);
  return av;
}

export function decayGrudges(state) {
  for (const g of Object.values(state.guilds)) g.grudge = Math.max(0, g.grudge - B.grudgeDecayPerRaid);
}

// Groupe ajouté à un raid pour un Vengeur.
export function avengerGroup(av, baseLevel) {
  return [{ cls: av.cls, level: baseLevel + av.levelBonus + av.defeats, guild: av.guild, traits: av.traits, avenger: av.id, name: av.name }];
}

// Résolution de fin de raid pour les Vengeurs présents.
export function resolveAvengers(state, w, involved, rng, msgs) {
  for (const av of involved) {
    const beaten = w.stats.avengersBeaten.find((b) => b.id === av.id);
    if (beaten) {
      av.pending = false;
      if (beaten.finished) {
        state.avengers = state.avengers.filter((a) => a !== av);
        msgs.push(`${av.name} est tombé pour de bon. Son âme est à toi.`);
        if (av.captive) { const c = state.champions.find((x) => x.uid === av.captive); if (c) c.captured = null; msgs.push('Ton champion captif est libéré.'); }
      } else {
        av.defeats++;
        const t = rng.pick(TRAITS).id; if (!av.traits.includes(t)) av.traits.push(t);
        msgs.push(`${av.name} a fui en jurant vengeance… il reviendra avec un nouveau trait.`);
        av.pending = true;
        if (av.captive && w.result === 'win') { const c = state.champions.find((x) => x.uid === av.captive); if (c) c.captured = null; av.captive = null; msgs.push('Ton champion captif est repris !'); }
      }
    } else if (w.result === 'lose' || w.units.some((u) => u.avenger === av.id && u.gone)) {
      // le Vengeur a atteint la crypte : il libère un champion de sa guilde
      const victim = state.champions.find((c) => c.guild === av.guild && !c.captured);
      if (victim && !av.captive) { victim.captured = av.id; av.captive = victim.uid; msgs.push(`${av.name} a libéré ${victim.name} ! Lance un raid de reprise.`); }
      av.pending = true;
    }
  }
}
