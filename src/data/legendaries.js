// 20 légendaires : un effet fixe (mod) qui change la façon de jouer. ancestral = version du palier 20+ (effet ×1,5).
export const LEGENDARIES = [
  { id: 'reaper', name: 'Faux de la Moisson', base: 'axe', desc: 'Achever un héros remplit ta jauge d\'Emprise.', mod: { resetGaugeOnFinish: true } },
  { id: 'pyrespikes', name: 'Semelles du Bûcher', base: 'gloves', desc: 'Tes Pieux enflamment les héros.', mod: { spikesBurn: true } },
  { id: 'weaver', name: 'Cape de la Tisseuse', base: 'leather', desc: 'Ton esquive laisse une toile.', mod: { dodgeWeb: true } },
  { id: 'tireless', name: 'Cœur infatigable', base: 'orb', desc: 'La jauge ne se vide pas tant que tu frappes.', mod: { noDrainWhileStriking: true } },
  { id: 'soulfeast', name: 'Calice des Âmes', base: 'charm', desc: '+15 % de chance d\'âme pure.', mod: { soulChance: 0.15 } },
  { id: 'bloodking', name: 'Couronne du Roi-Sang', base: 'helmet', desc: 'Le corps possédé vole 15 % des dégâts.', mod: { possessedLifesteal: 0.15 } },
  { id: 'ironheart', name: 'Clé du Cœur de Fer', base: 'skull', desc: 'Le Cœur résiste 2 s de plus.', mod: { heartBonus: 2 } },
  { id: 'tyrant', name: 'Masse du Tyran', base: 'mace', desc: 'Le corps possédé frappe deux fois plus fort.', mod: { possessedDmg: 2 } },
  { id: 'graveborn', name: 'Cor des Tombes', base: 'amulet', desc: 'Appel de la horde invoque 2 squelettes de plus.', mod: { hordeExtra: 2 } },
  { id: 'crowned', name: 'Anneau du Seigneur', base: 'ring', desc: 'Sorts du Seigneur −40 % de coût.', mod: { spellCostDown: 0.4 } },
  { id: 'stormcaller', name: 'Baguette de l\'Orage noir', base: 'wand', desc: 'Éclair d\'ombre inflige le double.', mod: { spellDmg: 1 } },
  { id: 'gravewarden', name: 'Linceul du Gardien', base: 'robe', desc: 'Tes monstres ont +25 % de PV.', mod: { monsterHp: 0.25 } },
  { id: 'butcher', name: 'Couperet du Boucher', base: 'sword', desc: 'Tes monstres font +20 % de dégâts.', mod: { monsterDmg: 0.2 } },
  { id: 'clockwork', name: 'Engrenage éternel', base: 'orb', desc: 'Pièges −20 % de recharge.', mod: { trapCdDown: 0.2 } },
  { id: 'trigger', name: 'Gâchette du Bourreau', base: 'dagger', desc: 'Pièges actifs −50 % de recharge.', mod: { activeCdDown: 0.5 } },
  { id: 'hoarder', name: 'Bourse sans fond', base: 'ring', desc: '+30 % d\'or.', mod: { goldFind: 0.3 } },
  { id: 'ossified', name: 'Os du Premier Mort', base: 'skull', desc: '+30 % de débris.', mod: { boneFind: 0.3 } },
  { id: 'warden', name: 'Lance du Geôlier', base: 'spear', desc: 'Tes monstres poursuivent 2 cases plus loin.', mod: { leash: 2 } },
  { id: 'swarm', name: 'Ruche d\'os', base: 'staff', desc: '+1 monstre par repaire.', mod: { lairExtra: 1 } },
  { id: 'abyssal', name: 'Lame de l\'Abîme', base: 'hammer', desc: 'Tes champions font +30 % de dégâts.', mod: { championDmg: 0.3 } },
];

// 6 ensembles de 4 pièces : un par guilde + celui du Seigneur.
export const SETS = [
  { id: 'dawn', name: 'Vestiges de l\'Aube', guild: 'dawn', bases: ['hammer', 'plate', 'amulet', 'orb'], two: { stat: 'hp', v: 0.15 }, four: { mod: { championHp: 0.25 } }, desc4: 'Champions +25 % PV' },
  { id: 'grey', name: 'Larcins de la Main Grise', guild: 'grey', bases: ['dagger', 'leather', 'ring', 'skull'], two: { stat: 'crit', v: 0.08 }, four: { mod: { goldFind: 0.4 } }, desc4: '+40 % d\'or' },
  { id: 'scarlet', name: 'Braises écarlates', guild: 'scarlet', bases: ['staff', 'robe', 'charm', 'orb'], two: { stat: 'cdr', v: 0.1 }, four: { mod: { trap_flame: 0.5 } }, desc4: 'Gueules de feu +50 %' },
  { id: 'hounds', name: 'Crocs des Chiens de Garde', guild: 'hounds', bases: ['spear', 'shield', 'amulet', 'skull'], two: { stat: 'armor', v: 25 }, four: { mod: { monsterHp: 0.2 } }, desc4: 'Monstres +20 % PV' },
  { id: 'arrows', name: 'Plumes d\'Argent', guild: 'arrows', bases: ['bow', 'leather', 'ring', 'orb'], two: { stat: 'speed', v: 0.1 }, four: { mod: { trap_arrow: 0.5 } }, desc4: 'Meurtrières +50 %' },
  { id: 'lord', name: 'Régalia du Seigneur', guild: null, bases: ['sword', 'helmet', 'charm', 'skull'], two: { stat: 'dmg', v: 0.15 }, four: { mod: { gaugeDrainDown: 0.3 } }, desc4: 'Jauge −30 % de consommation' },
];
