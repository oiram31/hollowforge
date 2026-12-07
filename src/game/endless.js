// Après-jeu : Siège éternel (paliers, Malédictions, Marques de l'abîme) et défi de la semaine.
import { BALANCE as B } from '../data/balance.js';
import { CURSES } from '../data/curses.js';
import { makeRng } from '../core/rng.js';
import { makeGroups } from './heroes.js';
import { referenceDungeon } from './zones.js';
import { idx, refresh } from './grid.js';

export const MARK_STATS = [
  { id: 'trapDmg', name: 'Pièges', cap: 1.5 }, { id: 'monsterHp', name: 'Monstres', cap: 1.5 },
  { id: 'championDmg', name: 'Champions', cap: 1.5 }, { id: 'gaugeDrainDown', name: 'Emprise', cap: 0.5 },
];
// rendements décroissants
export const markBonus = (stat, pts) => MARK_STATS.find((s) => s.id === stat).cap * (1 - 0.985 ** pts);
export const markMods = (state) => Object.entries(state.endless.marks).map(([k, p]) => ({ [k]: markBonus(k, p) }));

export function spendMark(state, stat) {
  if (state.res.abyss < 1) return 'Aucune Marque de l\'abîme.';
  state.res.abyss--; state.endless.marks[stat] = (state.endless.marks[stat] || 0) + 1; return null;
}

export function tierCurses(tier) {
  const rng = makeRng(tier * 7919);
  const n = tier < 5 ? 2 : tier < 20 ? 3 : 4;
  const out = [];
  while (out.length < n) { const c = rng.pick(CURSES); if (!out.includes(c)) out.push(c); }
  return out;
}

export const tierLevelBonus = (tier) => Math.round(tier * Math.log(B.endlessGrowth) / Math.log(B.heroGrowth));

export function endlessGroups(tier, seed) {
  const rng = makeRng(seed);
  const curses = tierCurses(tier);
  const groups = makeGroups(rng, 6, Math.min(10, 6 + Math.floor(tier / 4)), { levelBonus: 10 + tierLevelBonus(tier), story: false });
  if (curses.some((c) => c.effect.extraGroup)) groups.push(makeGroups(rng, 6, 6, { levelBonus: 10 + tierLevelBonus(tier), story: false })[0]);
  const effect = Object.assign({}, ...curses.map((c) => c.effect));
  return { groups, curses, effect };
}

export const weekNumber = (now = Date.now()) => Math.floor((now / 86400000 + 3) / 7);

// Donjon + héros identiques pour tous la même semaine.
export function weeklyChallenge(week = weekNumber()) {
  const rng = makeRng(week * 104729);
  const g = referenceDungeon(6);
  const pool = ['spikes', 'pendulum', 'flame', 'frost', 'arrow', 'crusher'];
  for (let k = 0; k < 6; k++) {
    const x = rng.int(1, g.w - 2), y = rng.int(3, g.h - 5), i = idx(g, x, y);
    if (g.cells[i] === 'floor' && !g.traps[i] && !g.lairs[i]) g.traps[i] = { id: rng.pick(pool.filter((p) => !['flame', 'arrow'].includes(p))) };
  }
  refresh(g);
  const groups = makeGroups(rng, 6, 8, { story: false });
  return { grid: g, groups, seed: week, trapLevels: Object.fromEntries(pool.map((p) => [p, 3])), monsterRanks: { skeleton: 5, ghoul: 5, spider: 5 } };
}

export const weeklyScore = (w) => w.stats.kills * 100 + w.stats.finished * 50 + (w.result === 'win' ? 1000 : 0) - Math.round(w.t);
