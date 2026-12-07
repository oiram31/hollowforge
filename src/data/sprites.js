// Planches d'images (assets/sheets/). Ordre des dessins = ordre de lecture (lignes, puis gauche → droite).
// Personnages : une planche par personnage, 4 colonnes (images) × 4 lignes :
// marche vers le bas, marche vers le haut (de dos), marche de côté (vers la droite, retournée pour la gauche), attaque de côté.
const ROWS = ['down', 'up', 'side', 'attack'];
const anim = (base) => ({ file: base + '.png', cols: 4, rows: 4, names: ROWS.flatMap((r) => [0, 1, 2, 3].map((f) => `${base}_${r}_${f}`)), size: 1 });
const HERO = ['warrior', 'archer', 'cleric', 'rogue', 'mage', 'paladin', 'trapbreaker', 'ranger'];
const MON = ['skeleton', 'ghoul', 'spider', 'imp', 'gargoyle', 'wraith', 'bonegolem', 'cultist', 'wyrmling', 'horror'];
const BOSS = ['aldric', 'mara', 'ysolde', 'corvin', 'brann', 'seraphine', 'avenger', 'dawncaptain'];
export const SHEETS = [
  ...HERO.map((c) => anim('hero_' + c)),
  ...HERO.map((c) => anim('champion_' + c)), // facultatif : sans elle, le champion utilise la planche du héros
  ...MON.map((m) => anim('monster_' + m)),
  ...BOSS.map((b) => anim('boss_' + b)),
  { file: 'traps.png', cols: 4, rows: 3, names: ['spikes', 'pendulum', 'pit', 'flame', 'gas', 'frost', 'crusher', 'arrow', 'soulbind', 'mirrorfog', 'magma', 'abyss'].map((t) => 'trap_' + t), size: 0.9 },
  { file: 'rooms.png', cols: 4, rows: 2, names: ['heart', 'ossuary', 'crypt', 'altar', 'treasury', 'lair_pit', 'library', 'shrine'].map((r) => 'room_' + r), size: 2 },
  { file: 'tiles.png', cols: 6, rows: 5, names: ['floor', 'rock', 'wall', 'special', 'entrance'].flatMap((t) => [1, 2, 3, 4, 5, 6].map((z) => `tile_${t}_${z}`)), size: 1 },
  { file: 'items.png', cols: 5, rows: 4, names: ['sword', 'axe', 'bow', 'staff', 'dagger', 'mace', 'spear', 'shield', 'wand', 'hammer', 'plate', 'leather', 'robe', 'helmet', 'gloves', 'amulet', 'ring', 'charm', 'skull', 'orb'].map((i) => 'item_' + i), size: 0.8 },
  { file: 'icons.png', cols: 5, rows: 3, names: ['gold', 'bones', 'soul', 'essence', 'shards', 'research', 'abyss', 'renown', 'possess', 'malice', 'slash', 'fireball', 'shield', 'dodge', 'lightning'].map((i) => 'icon_' + i), size: 0.5 },
  { file: 'fx.png', cols: 4, rows: 2, names: ['arrow', 'fireball', 'ice', 'poison', 'soul', 'slash', 'holy', 'shadow'].map((f) => 'fx_' + f), size: 0.5 },
];
