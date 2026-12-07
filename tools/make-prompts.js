// Génère docs/IMAGES.md (prompts pixel art) : node tools/make-prompts.js
import fs from 'node:fs';
import { SHEETS } from '../src/data/sprites.js';

const DESC = {
  hero_warrior: 'a heroic human warrior with a big shield and a sword, red and steel armor',
  hero_archer: 'a heroic archer woman with a longbow, green and gold clothes',
  hero_cleric: 'a heroic cleric with a white robe and a glowing mace',
  hero_rogue: 'a heroic rogue with a dark green hood and two daggers',
  hero_mage: 'a heroic mage with a blue robe, a staff and a floating fire orb',
  hero_paladin: 'a heroic paladin in shining golden armor with a hammer',
  hero_trapbreaker: 'a heroic dwarf trapbreaker with a tool belt, a wrench and a lantern',
  hero_ranger: 'a heroic ranger with a fur cloak and a spear',
  monster_skeleton: 'a skeleton warrior with a rusty sword',
  monster_ghoul: 'a hunched grey-green ghoul with long claws',
  monster_spider: 'a giant dark purple cave spider',
  monster_imp: 'a small red winged imp holding a fireball',
  monster_gargoyle: 'a grey stone gargoyle with wings',
  monster_wraith: 'a floating hooded wraith with glowing cyan eyes',
  monster_bonegolem: 'a big hulking golem made of bones',
  monster_cultist: 'a cultist in a dark red hooded robe',
  monster_wyrmling: 'a young orange fire dragon walking on four legs',
  monster_horror: 'a purple tentacle horror with many eyes',
  boss_aldric: 'an old paladin knight in heavy white and gold armor with a great hammer',
  boss_mara: 'a master thief woman with a red scarf and many blades',
  boss_ysolde: 'a ranger woman with an antler crown and a spectral cyan wolf beside her',
  boss_corvin: 'an archmage in deep blue robes with a floating ice crystal crown',
  boss_brann: 'a dwarf king with big mechanical gauntlets and a belt of bombs',
  boss_seraphine: 'a winged holy warrior woman with a shining sword',
  boss_avenger: 'a vengeful knight carrying a torn banner',
  boss_dawncaptain: 'a captain in sunrise-orange armor with a war horn',
};
const BASE = (px) => `2D pixel art, stylized dark fantasy, 16-bit SNES era style, top-down RPG game, crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, each frame about ${px}x${px} pixels scaled up`;
const BG = 'solid flat pure magenta background (#FF00FF) everywhere, wide empty magenta space between frames, every frame centered in its cell, no ground, no shadow on the background, no text, no numbers, no frame borders';

function charPrompt(name) {
  const champ = name.startsWith('champion_');
  const who = champ ? DESC['hero_' + name.slice(9)].replace('a heroic ', 'an undead ') + ', resurrected as an undead champion with pale grey-blue skin, glowing cyan eyes, torn dark gear and small cyan soul flames' : DESC[name];
  const big = name.startsWith('boss_') ? 48 : 32;
  return `${BASE(big)}. Character sprite sheet for ONE single character: ${who}. Grid of 4 columns and 4 rows (16 frames), same character and same size in every frame. Row 1: 4-frame walking animation facing down toward the viewer. Row 2: 4-frame walking animation seen from the back, walking up. Row 3: 4-frame walking animation seen from the side, facing right. Row 4: 4-frame attack animation seen from the side, facing right. ${BG}.`;
}

const STATIC = {
  'traps.png': 'Grid of 4 columns and 3 rows, straight top-down view, each trap on a small square of dark stone. Row 1: floor spikes, swinging pendulum blade, open pit trap, fire-breathing dragon head in a wall. Row 2: poison gas vent, glowing blue frost rune, heavy stone crusher block, arrow slit in a stone wall. Row 3: totem with glowing cyan chains, brazier with purple mist, cracked floor with glowing magma, giant eye set in stone',
  'rooms.png': 'Grid of 4 columns and 2 rows, straight top-down view, each room on a square stone floor. Row 1: glowing crimson crystal heart on a dark altar, pile of bones and skulls, crypt with stone coffins, altar with cyan flame. Row 2: treasure room with gold coins and chest, monster pit with iron bars and glowing eyes, library with floating books, obelisk with purple runes',
  'tiles.png': 'Tileset, straight top-down view, no perspective, every tile exactly the same square size, seamless. Grid of 6 columns and 5 rows. Columns from left to right: grey crypt stone, brown mine rock with wooden beams, grey-green stone with roots, icy blue stone, black basalt with orange cracks, dark purple crystal. Rows from top to bottom: floor tile, rough rock wall to dig, solid indestructible wall, special ground (cracked floor, shallow water, roots, ice, lava, crystal floor), entrance gate',
  'items.png': 'Inventory icons in neutral grey steel and brown leather, each object alone. Grid of 5 columns and 4 rows. Row 1: sword, axe, bow, staff, dagger. Row 2: mace, spear, shield, wand, hammer. Row 3: plate armor, leather armor, robe, helmet, gloves. Row 4: amulet, ring, small charm, skull relic, glowing orb relic',
  'icons.png': 'Simple bold interface icons readable at small size. Grid of 5 columns and 3 rows. Row 1: gold coins, pile of bones, glowing cyan soul, purple potion flask, blue crystal shards. Row 2: open spellbook, purple rune, golden crown, glowing eye, red flame. Row 3: sword slash, fireball, shield, wind swirl, purple lightning bolt',
  'fx.png': 'Bright glowing magic effects, each a single compact shape. Grid of 4 columns and 2 rows. Row 1: arrow, fireball, ice shard, green poison cloud. Row 2: cyan soul wisp, white slash arc, golden light burst, purple shadow bolt',
};
const SIZE = { 'traps.png': 32, 'rooms.png': 64, 'tiles.png': 32, 'items.png': 24, 'icons.png': 16, 'fx.png': 16 };

const out = ['# Planches d\'images en pixel art 2D (facultatives)', '',
  'Généré par `node tools/make-prompts.js`. Le jeu se joue sans images ; chaque planche déposée dans `assets/sheets/` (avec ce nom exact) remplace les formes provisoires.', '',
  '- **Personnages** : une planche par personnage, 4 × 4 images : marche vers le bas, marche de dos, marche de côté (vers la droite ; le jeu la retourne pour la gauche), attaque de côté.',
  '- Les planches `champion_*.png` sont facultatives : sans elles, un champion utilise la planche du héros de sa classe.',
  '- Fond magenta uni partout. Si deux images se touchent, régénère. Vérification : http://localhost:8080/tools/sprites.html', ''];
let n = 1;
for (const s of SHEETS) {
  const p = s.file in STATIC ? `${BASE(SIZE[s.file])}. ${STATIC[s.file]}. ${BG}.` : charPrompt(s.file.replace('.png', ''));
  out.push(`### ${n++}. ${s.file}`, '```', p, '```', '');
}
const PX = '2D pixel art, stylized dark fantasy, 16-bit SNES era style, crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, limited color palette, simple pixel shading';
export const UI = [
  ['ui_title.png', `${PX}. Vertical portrait game title screen background, 9:16 aspect ratio, a dark underground dungeon hall seen from the front, a glowing crimson crystal heart on an altar in the center, stone pillars, bones, purple and cyan soul fire torches, ember orange glow, deep night blue shadows, empty dark area in the upper third and in the lower half for the title and buttons, no characters, no text, no letters, no logo, no frame.`],
  ['ui_menu.png', `${PX}. Vertical portrait game menu background, 9:16 aspect ratio, dark dungeon stone wall texture with subtle cracks, faint cyan runes and a few distant ember orange torches, very dark and calm so that text stays readable on top, no characters, no objects in the middle, no text, no letters, no frame.`],
  ['ui_panel.png', `${PX}. A single square user interface panel filling the whole image, dark stone and black iron frame with ornate gothic corners and small rivets, thick decorated border on all four sides, the center is a plain flat very dark blue-grey area with no details, symmetric, seen straight on, no background around it, no text, no shadow.`],
  ['ui_button.png', `${PX}. A single wide rectangular user interface button filling the whole image, 3:1 aspect ratio, dark carved stone with a thin ember orange metal border and small corner ornaments, the center is a plain flat dark area with no details, symmetric, seen straight on, no background around it, no text, no shadow.`],
  ['ui_logo.png', `${PX}. Game logo with the single word HOLLOWFORGE in big bold carved stone and molten ember orange letters, glowing cyan soul cracks, a small anvil and skull ornament under the word, centered, wide horizontal composition, solid flat pure magenta background (#FF00FF) everywhere around the logo, no other text, no frame.`],
];
out.push('## Habillage du menu (facultatif)', '', 'Fonds plein écran (pas de magenta), cadres et bouton qui remplissent toute l\'image, logo sur fond magenta.', '');
for (const [f, p] of UI) out.push(`### ${n++}. ${f}`, '```', p, '```', '');
fs.writeFileSync(new URL('../docs/IMAGES.md', import.meta.url), out.join('\n'));
console.log(`${n - 1} prompts écrits dans docs/IMAGES.md`);
