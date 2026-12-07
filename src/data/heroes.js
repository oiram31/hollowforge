// Classes de héros (et de champions). Compétences génériques interprétées par game/combat.js.
// skill types: strike, bolt, aoe, heal, buff, summon, dash, web, shield, taunt, fear, disarm
export const HEROES = [
  { id: 'warrior', name: 'Guerrier', letter: 'G', color: '#d84a3a', hp: 130, dmg: 10, armor: 35, speed: 1.6, range: 0.9, atkCd: 1.0, guild: 'hounds',
    skills: [{ id: 'taunt', name: 'Provocation', type: 'taunt', radius: 3, dur: 3, cd: 8 }, { id: 'shield', name: 'Bouclier', type: 'shield', power: 0.5, dur: 4, cd: 10 }] },
  { id: 'archer', name: 'Archère', letter: 'A', color: '#e6a33a', hp: 70, dmg: 12, armor: 5, speed: 1.8, range: 4, atkCd: 1.1, ranged: true, guild: 'arrows',
    skills: [{ id: 'pierce', name: 'Tir perçant', type: 'bolt', power: 2.2, pierce: true, cd: 6 }, { id: 'volley', name: 'Volée', type: 'aoe', power: 1.2, radius: 1.5, at: 'target', cd: 9 }] },
  { id: 'cleric', name: 'Clerc', letter: 'C', color: '#f2efe0', hp: 85, dmg: 6, armor: 15, speed: 1.6, range: 1, atkCd: 1.2, guild: 'dawn',
    skills: [{ id: 'heal', name: 'Soin de zone', type: 'heal', power: 3, radius: 3, cd: 7 }, { id: 'bless', name: 'Bénédiction', type: 'buff', status: 'blessed', dur: 6, radius: 3, cd: 12 }] },
  { id: 'rogue', name: 'Voleur', letter: 'V', color: '#5ab04a', hp: 70, dmg: 11, armor: 10, speed: 2.3, range: 0.9, atkCd: 0.8, guild: 'grey', avoidsFloorTraps: true, pillager: true,
    skills: [{ id: 'backstab', name: 'Coup bas', type: 'dash', power: 2.5, dist: 2.5, cd: 7 }, { id: 'bleed', name: 'Entaille', type: 'strike', power: 1.2, status: 'bleed', dur: 4, cd: 6 }] },
  { id: 'mage', name: 'Mage', letter: 'M', color: '#4a7aff', hp: 60, dmg: 9, armor: 0, speed: 1.6, range: 3.5, atkCd: 1.2, ranged: true, guild: 'scarlet',
    skills: [{ id: 'fireball', name: 'Boule de feu', type: 'aoe', power: 2.2, radius: 1.6, at: 'target', status: 'burn', dur: 3, cd: 6 }, { id: 'dispel', name: 'Dissipation', type: 'buff', status: 'dispel', radius: 3, cd: 10 }] },
  { id: 'paladin', name: 'Paladin', letter: 'P', color: '#ffd24a', hp: 120, dmg: 11, armor: 30, speed: 1.5, range: 0.9, atkCd: 1.1, guild: 'dawn', bonusVs: ['skeleton', 'ghoul', 'wraith', 'bonegolem'],
    skills: [{ id: 'smite', name: 'Châtiment', type: 'strike', power: 2.4, cd: 6 }, { id: 'aura', name: 'Aura sacrée', type: 'aoe', power: 1, radius: 2, at: 'self', cd: 9 }] },
  { id: 'trapbreaker', name: 'Démineur', letter: 'D', color: '#c97a3a', hp: 95, dmg: 8, armor: 25, speed: 1.4, range: 0.9, atkCd: 1.1, guild: 'grey',
    skills: [{ id: 'disarm', name: 'Désamorçage', type: 'disarm', radius: 2.5, dur: 10, cd: 8 }, { id: 'bomb', name: 'Bombe', type: 'aoe', power: 1.8, radius: 1.5, at: 'target', cd: 10 }] },
  { id: 'ranger', name: 'Rôdeur', letter: 'R', color: '#7ac0a0', hp: 85, dmg: 10, armor: 15, speed: 1.8, range: 3, atkCd: 1.1, ranged: true, guild: 'hounds',
    skills: [{ id: 'wolf', name: 'Loup compagnon', type: 'summon', unit: 'wolf', count: 1, cd: 20 }, { id: 'spear', name: 'Lancer de lance', type: 'bolt', power: 1.8, status: 'slow', dur: 2, cd: 6 }] },
];

// Unités invoquées (non jouables)
export const SUMMONS = [
  { id: 'wolf', name: 'Loup', letter: 'l', color: '#b0a080', hp: 45, dmg: 7, armor: 5, speed: 2.4, range: 0.8, atkCd: 0.8, skills: [] },
  { id: 'larva', name: 'Larve', letter: 'x', color: '#6a5a8a', hp: 25, dmg: 5, armor: 0, speed: 2, range: 0.7, atkCd: 0.9, skills: [] },
];
