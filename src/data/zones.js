// 6 zones. Raids d'histoire : 12 par zone ; index 4 et 8 = raids de guilde, 11 = boss.
export const ZONES = [
  { id: 1, name: 'La Crypte oubliée', income: 0.7, terrain: null, w: 11, h: 19, classes: ['warrior', 'archer', 'cleric', 'paladin'],
    boss: { id: 'aldric', name: 'Sire Aldric, le Premier Paladin', cls: 'paladin', hp: 14, dmg: 2.2, attacks: ['slam', 'smite', 'consecrate'] } },
  { id: 2, name: 'Les Mines englouties', income: 0.2625, terrain: 'water', w: 11, h: 19, classes: ['warrior', 'archer', 'cleric', 'paladin', 'rogue', 'trapbreaker'],
    boss: { id: 'mara', name: 'Mara la Rapace', cls: 'rogue', hp: 15, dmg: 2.4, attacks: ['blades', 'dash', 'smoke'] } },
  { id: 3, name: 'La Forêt pétrifiée', income: 0.4375, terrain: 'roots', w: 11, h: 19, classes: ['warrior', 'archer', 'cleric', 'paladin', 'rogue', 'trapbreaker', 'ranger'],
    boss: { id: 'ysolde', name: 'Le Veilleur Ysolde', cls: 'ranger', hp: 16, dmg: 2.4, attacks: ['pack', 'volley', 'slam'] } },
  { id: 4, name: 'La Citadelle de givre', income: 0.2625, terrain: 'ice', w: 11, h: 19, classes: ['warrior', 'archer', 'cleric', 'paladin', 'rogue', 'trapbreaker', 'ranger', 'mage'],
    boss: { id: 'corvin', name: 'L\'Archimage Corvin', cls: 'mage', hp: 16, dmg: 2.6, attacks: ['frostnova', 'meteor', 'blink'] } },
  { id: 5, name: 'L\'Abîme de braise', income: 0.4375, terrain: 'lava', w: 11, h: 19, classes: ['warrior', 'archer', 'cleric', 'paladin', 'rogue', 'trapbreaker', 'ranger', 'mage'],
    boss: { id: 'brann', name: 'Brann Briseforge, le Démineur-roi', cls: 'trapbreaker', hp: 18, dmg: 2.6, attacks: ['bombs', 'disarmall', 'slam'] } },
  { id: 6, name: 'Le Cœur du Monde', income: 0.375, terrain: 'crystal', w: 13, h: 21, entrances: 2, classes: ['warrior', 'archer', 'cleric', 'paladin', 'rogue', 'trapbreaker', 'ranger', 'mage'],
    boss: { id: 'seraphine', name: 'Séraphine, l\'Élue', cls: 'paladin', hp: 22, dmg: 3, attacks: ['radiance', 'slam', 'meteor'], company: { id: 'dawncaptain', name: 'Capitaine de l\'Aurore', cls: 'warrior', hp: 8, dmg: 2 } } },
];

export const STORY_RAIDS = 12;
export const GUILD_RAIDS = [4, 8];
export const BOSS_RAID = 11;

export const zoneLevel = (zone, raidIndex) => 1 + 10 * (zone - 1) + Math.floor(raidIndex * 0.85);
