# Planches d'images en pixel art 2D (facultatives)

Le jeu se joue sans images. Chaque planche ajoutée dans `assets/sheets/` remplace les formes provisoires correspondantes. Le jeu affiche les pixels nets (sans flou) quand il agrandit les images.

## Conseils

- Garde exactement le nom de fichier indiqué et l'ordre des dessins.
- Fond **magenta uni (#FF00FF)** partout. Si deux dessins se touchent ou si le fond n'est pas uni, régénère.
- Une planche peut être ajoutée à tout moment.
- Vérification : `node tools/serve.js`, puis http://localhost:8080/tools/sprites.html.

## Prompts (chacun est complet : copie-colle le bloc entier)

### 1. heroes.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, top-down RPG view, each sprite about 32x32 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 4 columns and 2 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no ground, no shadow on the background, no text, no frame. Row 1: warrior with big shield and sword, archer woman with longbow, cleric with white robe and glowing mace, rogue with hood and two daggers. Row 2: mage with staff and floating fire orb, paladin in golden armor with hammer, dwarf trapbreaker with tools and lantern, ranger with fur cloak and spear. Heroic adventurers in warm bright colors (red, gold, white, blue), full body, facing down.
```

### 2. champions.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, top-down RPG view, each sprite about 32x32 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 4 columns and 2 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no ground, no shadow on the background, no text, no frame. Row 1: undead warrior with big shield and sword, undead archer woman with longbow, undead cleric with torn robe and mace, undead rogue with hood and two daggers. Row 2: undead mage with staff and floating orb, undead paladin in dark armor with hammer, undead dwarf trapbreaker with tools and lantern, undead ranger with fur cloak and spear. Pale grey-blue skin, glowing cyan eyes, torn dark gear, small cyan soul flames, full body, facing down.
```

### 3. monsters.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, top-down RPG view, each sprite about 32x32 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 5 columns and 2 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no ground, no shadow on the background, no text, no frame. Row 1: skeleton warrior, hunched ghoul with long claws, giant cave spider, small winged imp holding a fireball, stone gargoyle. Row 2: floating hooded wraith, big bone golem, cultist in dark red robe, young fire dragon, tentacle horror with many eyes. Dungeon monsters in cold dark colors with cyan and green glows, full body, facing down.
```

### 4. bosses.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, top-down RPG view, each sprite about 48x48 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 4 columns and 2 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no ground, no shadow on the background, no text, no frame. Row 1: old paladin knight in white and gold heavy armor with great hammer, master thief woman with red scarf and many blades, ranger woman with antler crown and ghost wolves, archmage in blue robes with floating ice crystal crown. Row 2: dwarf king with mechanical gauntlets and bomb belt, winged holy warrior woman with shining sword, vengeful knight with torn banner, captain in sunrise-orange armor with war horn. Legendary boss heroes, bigger and more detailed, bright holy colors, each one distinctive, full body, facing down.
```

### 5. traps.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, straight top-down view, each sprite about 32x32 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 4 columns and 3 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no shadow on the background, no text, no frame. Row 1: floor spikes, swinging pendulum blade, open pit trap, fire-breathing dragon head in a wall. Row 2: poison gas vent, glowing blue frost rune on a floor tile, heavy stone crusher block, arrow slit in a stone wall. Row 3: totem with glowing cyan chains, brazier with purple mist, cracked floor with glowing magma, giant eye set in stone. Dungeon traps, each drawn on a small square of dark stone.
```

### 6. rooms.png
```
2D pixel art sprite sheet, stylized dark fantasy, 16-bit SNES era style, straight top-down view, each sprite about 64x64 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 4 columns and 2 rows, each sprite fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no shadow on the background, no text, no frame. Row 1: glowing crimson crystal heart on a dark altar, pile of bones and skulls, crypt with stone coffins, altar with cyan flame. Row 2: treasure room with gold coins and chest, monster pit with iron bars and glowing eyes, library with floating books, obelisk with purple runes. Dungeon rooms seen from above, each on a square stone floor.
```

### 7. tiles.png
```
2D pixel art tileset, stylized dark fantasy, 16-bit SNES era style, straight top-down view, every tile exactly 32x32 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no perspective, limited color palette, simple pixel shading, arranged in a clean grid of 6 columns and 5 rows, each tile fully separated from the others by wide empty space, solid flat pure magenta background (#FF00FF) between the tiles, no text, no frame. Columns from left to right: grey crypt stone, brown mine rock with wooden beams, grey-green stone with roots, icy blue stone, black basalt with orange cracks, dark purple crystal. Rows from top to bottom: row 1 floor tile, row 2 rough rock wall to dig, row 3 solid indestructible wall, row 4 special ground (column 1 cracked floor, column 2 shallow water, column 3 roots, column 4 ice, column 5 lava, column 6 crystal floor), row 5 entrance gate. Square seamless tiles, all the same size.
```

### 8. items.png
```
2D pixel art icon sheet, stylized dark fantasy, 16-bit SNES era style, each icon about 24x24 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, no realistic rendering, dark 1-pixel outlines, limited color palette, simple pixel shading, arranged in a clean grid of 5 columns and 4 rows, each icon fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no text, no frame. Row 1: sword, axe, bow, staff, dagger. Row 2: mace, spear, shield, wand, hammer. Row 3: plate armor, leather armor, robe, helmet, gloves. Row 4: amulet, ring, small charm, skull relic, glowing orb relic. Inventory items, each object alone, in neutral grey steel and brown leather.
```

### 9. icons.png
```
2D pixel art icon sheet, stylized dark fantasy, 16-bit SNES era style, each icon about 16x16 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, dark 1-pixel outlines, limited color palette, arranged in a clean grid of 5 columns and 3 rows, each icon fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no text, no frame. Row 1: gold coins, pile of bones, glowing cyan soul, purple potion flask, blue crystal shards. Row 2: open spellbook, purple rune, golden crown, glowing eye, red flame. Row 3: sword slash, fireball, shield, wind swirl, purple lightning bolt. Simple bold game interface icons, readable at small size.
```

### 10. fx.png
```
2D pixel art effects sheet, stylized dark fantasy, 16-bit SNES era style, each effect about 16x16 pixels scaled up with crisp hard pixel edges, no anti-aliasing, no blur, no 3D, limited color palette, arranged in a clean grid of 4 columns and 2 rows, each effect fully separated from the others by wide empty space, centered in its cell, all the same scale, solid flat pure magenta background (#FF00FF) everywhere, no text, no frame. Row 1: arrow, fireball, ice shard, green poison cloud. Row 2: cyan soul wisp, white slash arc, golden light burst, purple shadow bolt. Bright glowing magic effects, each one a single compact shape.
```
