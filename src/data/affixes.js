// Affixes : valeur = tirage(min,max) × (1 + niveau_objet × scale). `mod` = effet sur tout le donjon (affixes de donjon).
// Les stats de champion : hp/dmg/speed/cdr/lifesteal/crit en fraction, armor en points, res_* en fraction.
export const AFFIXES = [
  // offensifs
  { id: 'dmg', name: '+{p} dégâts', kind: 'off', stat: 'dmg', min: 0.05, max: 0.12, scale: 0.02 },
  { id: 'crit', name: '+{p} critique', kind: 'off', stat: 'crit', min: 0.02, max: 0.05, scale: 0.005 },
  { id: 'atkspd', name: '+{p} vitesse d\'attaque', kind: 'off', stat: 'atkspd', min: 0.04, max: 0.1, scale: 0.005 },
  { id: 'lifesteal', name: '{p} vol de vie', kind: 'off', stat: 'lifesteal', min: 0.02, max: 0.05, scale: 0.002 },
  { id: 'cdr', name: '−{p} recharge des compétences', kind: 'off', stat: 'cdr', min: 0.04, max: 0.08, scale: 0.002 },
  { id: 'firedmg', name: '+{p} dégâts (feu)', kind: 'off', stat: 'dmg', min: 0.06, max: 0.14, scale: 0.02 },
  { id: 'shadowdmg', name: '+{p} dégâts (ombre)', kind: 'off', stat: 'dmg', min: 0.06, max: 0.14, scale: 0.02 },
  { id: 'executioner', name: '+{p} chance d\'achever', kind: 'off', mod: 'soulChance', min: 0.02, max: 0.04, scale: 0.001 },
  // défensifs
  { id: 'hp', name: '+{p} PV', kind: 'def', stat: 'hp', min: 0.06, max: 0.14, scale: 0.02 },
  { id: 'armor', name: '+{v} armure', kind: 'def', stat: 'armor', min: 6, max: 14, scale: 0.08 },
  { id: 'res_fire', name: '+{p} résistance au feu', kind: 'def', stat: 'res_fire', min: 0.08, max: 0.18, scale: 0.002 },
  { id: 'res_cold', name: '+{p} résistance au froid', kind: 'def', stat: 'res_cold', min: 0.08, max: 0.18, scale: 0.002 },
  { id: 'res_poison', name: '+{p} résistance au poison', kind: 'def', stat: 'res_poison', min: 0.08, max: 0.18, scale: 0.002 },
  { id: 'res_shadow', name: '+{p} résistance à l\'ombre', kind: 'def', stat: 'res_shadow', min: 0.08, max: 0.18, scale: 0.002 },
  { id: 'regen', name: '+{p} PV max (régénération)', kind: 'def', stat: 'hp', min: 0.03, max: 0.07, scale: 0.01 },
  { id: 'thorns', name: '+{v} armure (épines)', kind: 'def', stat: 'armor', min: 4, max: 9, scale: 0.08 },
  // utilitaires
  { id: 'speed', name: '+{p} vitesse', kind: 'util', stat: 'speed', min: 0.04, max: 0.1, scale: 0.001 },
  { id: 'gauge', name: '−{p} consommation d\'Emprise', kind: 'util', mod: 'gaugeDrainDown', min: 0.04, max: 0.08, scale: 0.001 },
  { id: 'goldfind', name: '+{p} or trouvé', kind: 'util', mod: 'goldFind', min: 0.05, max: 0.12, scale: 0.002 },
  { id: 'bonefind', name: '+{p} débris trouvés', kind: 'util', mod: 'boneFind', min: 0.05, max: 0.12, scale: 0.002 },
  { id: 'magicfind', name: '+{p} rareté du butin', kind: 'util', mod: 'magicFind', min: 0.05, max: 0.12, scale: 0.002 },
  { id: 'xp', name: '+{p} expérience', kind: 'util', mod: 'xpBonus', min: 0.05, max: 0.1, scale: 0.002 },
  { id: 'malice', name: '+{p} Malveillance gagnée', kind: 'util', mod: 'maliceGain', min: 0.05, max: 0.12, scale: 0.002 },
  // donjon
  { id: 'trapnear', name: 'Pièges : +{p} dégâts', kind: 'dungeon', mod: 'trapDmg', min: 0.04, max: 0.1, scale: 0.002 },
  { id: 'spikes', name: 'Pieux : +{p} dégâts', kind: 'dungeon', mod: 'trap_spikes', min: 0.1, max: 0.2, scale: 0.003 },
  { id: 'flame', name: 'Gueules de feu : +{p} dégâts', kind: 'dungeon', mod: 'trap_flame', min: 0.1, max: 0.2, scale: 0.003 },
  { id: 'pendulum', name: 'Lames : +{p} dégâts', kind: 'dungeon', mod: 'trap_pendulum', min: 0.1, max: 0.2, scale: 0.003 },
  { id: 'arrowx', name: 'Meurtrières : +{p} dégâts', kind: 'dungeon', mod: 'trap_arrow', min: 0.1, max: 0.2, scale: 0.003 },
  { id: 'trapcd', name: 'Pièges : −{p} recharge', kind: 'dungeon', mod: 'trapCdDown', min: 0.03, max: 0.06, scale: 0.001 },
  { id: 'monhp', name: 'Monstres : +{p} PV', kind: 'dungeon', mod: 'monsterHp', min: 0.04, max: 0.1, scale: 0.002 },
  { id: 'mondmg', name: 'Monstres : +{p} dégâts', kind: 'dungeon', mod: 'monsterDmg', min: 0.04, max: 0.1, scale: 0.002 },
  { id: 'roomyield', name: 'Salles : +{p} production', kind: 'dungeon', mod: 'roomYield', min: 0.05, max: 0.1, scale: 0.002 },
  { id: 'spellcost', name: 'Sorts : −{p} coût', kind: 'dungeon', mod: 'spellCostDown', min: 0.04, max: 0.08, scale: 0.001 },
  { id: 'activecd', name: 'Pièges actifs : −{p} recharge', kind: 'dungeon', mod: 'activeCdDown', min: 0.05, max: 0.1, scale: 0.001 },
  { id: 'heart', name: 'Cœur : +{v} s de résistance', kind: 'dungeon', mod: 'heartBonus', min: 0.2, max: 0.5, scale: 0.002 },
];

// Malus des objets maudits
export const CURSES_ITEM = [
  { id: 'frail', name: '−{p} PV', stat: 'hp', v: -0.15 },
  { id: 'slowcurse', name: '−{p} vitesse', stat: 'speed', v: -0.12 },
  { id: 'hungry', name: '+{p} consommation d\'Emprise', mod: 'gaugeDrainDown', v: -0.15 },
  { id: 'brittle', name: '−{v} armure', stat: 'armor', v: -25 },
];

// Bases d'objets (ordre = planche items.png)
export const BASES = [
  { id: 'sword', name: 'Épée', slot: 'weapon', implicit: ['dmg', 0.08] }, { id: 'axe', name: 'Hache', slot: 'weapon', implicit: ['dmg', 0.1] },
  { id: 'bow', name: 'Arc', slot: 'weapon', implicit: ['crit', 0.04] }, { id: 'staff', name: 'Bâton', slot: 'weapon', implicit: ['cdr', 0.06] },
  { id: 'dagger', name: 'Dague', slot: 'weapon', implicit: ['crit', 0.05] }, { id: 'mace', name: 'Masse', slot: 'weapon', implicit: ['dmg', 0.09] },
  { id: 'spear', name: 'Lance', slot: 'weapon', implicit: ['dmg', 0.08] }, { id: 'shield', name: 'Bouclier', slot: 'armor', implicit: ['armor', 12] },
  { id: 'wand', name: 'Baguette', slot: 'weapon', implicit: ['cdr', 0.05] }, { id: 'hammer', name: 'Marteau', slot: 'weapon', implicit: ['dmg', 0.11] },
  { id: 'plate', name: 'Armure de plates', slot: 'armor', implicit: ['armor', 18] }, { id: 'leather', name: 'Armure de cuir', slot: 'armor', implicit: ['armor', 10] },
  { id: 'robe', name: 'Robe', slot: 'armor', implicit: ['hp', 0.06] }, { id: 'helmet', name: 'Heaume', slot: 'armor', implicit: ['armor', 12] },
  { id: 'gloves', name: 'Gantelets', slot: 'armor', implicit: ['atkspd', 0.05] }, { id: 'amulet', name: 'Amulette', slot: 'talisman', implicit: ['hp', 0.05] },
  { id: 'ring', name: 'Anneau', slot: 'talisman', implicit: ['crit', 0.02] }, { id: 'charm', name: 'Talisman', slot: 'talisman', implicit: ['res_shadow', 0.1] },
  { id: 'skull', name: 'Crâne-relique', slot: 'relic', implicit: ['dmg', 0.04] }, { id: 'orb', name: 'Orbe-relique', slot: 'relic', implicit: ['hp', 0.04] },
];
export const SLOTS = ['weapon', 'armor', 'talisman', 'relic'];
export const SLOT_NAMES = { weapon: 'Arme', armor: 'Armure', talisman: 'Talisman', relic: 'Relique' };
export const RARITIES = [
  { id: 'common', name: 'Commun', color: '#bbbbbb', affixes: [0, 0] }, { id: 'magic', name: 'Magique', color: '#5a8cff', affixes: [1, 2] },
  { id: 'rare', name: 'Rare', color: '#ffd84a', affixes: [3, 4] }, { id: 'legendary', name: 'Légendaire', color: '#ff8a2a', affixes: [3, 3] },
  { id: 'set', name: 'Ensemble', color: '#4ad46a', affixes: [2, 2] }, { id: 'cursed', name: 'Maudit', color: '#b65cff', affixes: [3, 4] },
];
