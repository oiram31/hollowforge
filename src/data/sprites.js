// Planches d'images (assets/sheets/) : ordre des dessins = ordre de lecture (lignes, puis gauche → droite).
const cls = ['warrior', 'archer', 'cleric', 'rogue', 'mage', 'paladin', 'trapbreaker', 'ranger'];
export const SHEETS = [
  { file: 'heroes.png', cols: 4, rows: 2, names: cls.map((c) => 'hero_' + c), size: 1 },
  { file: 'champions.png', cols: 4, rows: 2, names: cls.map((c) => 'champion_' + c), size: 1 },
  { file: 'monsters.png', cols: 5, rows: 2, names: ['skeleton', 'ghoul', 'spider', 'imp', 'gargoyle', 'wraith', 'bonegolem', 'cultist', 'wyrmling', 'horror'].map((m) => 'monster_' + m), size: 1 },
  { file: 'bosses.png', cols: 4, rows: 2, names: ['aldric', 'mara', 'ysolde', 'corvin', 'brann', 'seraphine', 'avenger', 'dawncaptain'].map((b) => 'boss_' + b), size: 1.5 },
  { file: 'traps.png', cols: 4, rows: 3, names: ['spikes', 'pendulum', 'pit', 'flame', 'gas', 'frost', 'crusher', 'arrow', 'soulbind', 'mirrorfog', 'magma', 'abyss'].map((t) => 'trap_' + t), size: 0.9 },
  { file: 'rooms.png', cols: 4, rows: 2, names: ['heart', 'ossuary', 'crypt', 'altar', 'treasury', 'lair_pit', 'library', 'shrine'].map((r) => 'room_' + r), size: 2 },
  { file: 'tiles.png', cols: 6, rows: 5, names: ['floor', 'rock', 'wall', 'special', 'entrance'].flatMap((t) => [1, 2, 3, 4, 5, 6].map((z) => `tile_${t}_${z}`)), size: 1 },
  { file: 'items.png', cols: 5, rows: 4, names: ['sword', 'axe', 'bow', 'staff', 'dagger', 'mace', 'spear', 'shield', 'wand', 'hammer', 'plate', 'leather', 'robe', 'helmet', 'gloves', 'amulet', 'ring', 'charm', 'skull', 'orb'].map((i) => 'item_' + i), size: 0.8 },
  { file: 'icons.png', cols: 5, rows: 3, names: ['gold', 'bones', 'soul', 'essence', 'shards', 'research', 'abyss', 'renown', 'possess', 'malice', 'slash', 'fireball', 'shield', 'dodge', 'lightning'].map((i) => 'icon_' + i), size: 0.5 },
  { file: 'fx.png', cols: 4, rows: 2, names: ['arrow', 'fireball', 'ice', 'poison', 'soul', 'slash', 'holy', 'shadow'].map((f) => 'fx_' + f), size: 0.5 },
];
