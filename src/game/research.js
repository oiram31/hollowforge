// Grimoire : achat de nœuds et calcul des mods.
import { RESEARCH } from '../data/research.js';

export const nodeDef = (id) => RESEARCH.find((n) => n.id === id);

export function canResearch(state, id) {
  const n = nodeDef(id);
  if (state.research[id]) return 'Déjà appris.';
  if (n.requires && !state.research[n.requires]) return 'Apprends d\'abord le nœud précédent.';
  if (state.maxZone < n.zone) return `Se déverrouille en zone ${n.zone}.`;
  if (state.res.research < n.cost) return 'Pas assez de Savoir.';
  if (state.res.essence < n.essence) return 'Pas assez d\'Essence.';
  return null;
}

export function buyResearch(state, id) {
  const err = canResearch(state, id);
  if (err) return err;
  const n = nodeDef(id);
  state.res.research -= n.cost; state.res.essence -= n.essence;
  state.research[id] = true;
  return null;
}

export const researchMods = (state) => Object.keys(state.research).map((id) => { const n = nodeDef(id); return { [n.mod]: n.v }; });
