# Décisions prises sans consigne explicite

- Le service worker liste ses fichiers via `node tools/sw-list.js` (réécrit la liste entre deux marqueurs) ; un test vérifie qu'aucun fichier de `src/` ne manque.
- Icônes PWA dessinées par code (anneau cyan + cœur braise) et encodées en PNG sans dépendance.
- Sauvegarde exportée en Base64 du JSON (texte copiable). Migration v1→v2 : `gold` à plat devient `res.gold`.
- Le Cœur occupe 2×2 au bas de la grille ; un couloir de départ relie l'Entrée au Cœur.
- Étapes 3 à 7 développées ensemble (tout le contenu dépend du même moteur) ; un commit commun.
- Chaque zone a son propre donjon : niveaux de pièges, rangs de monstres et niveau du Cœur sont **par zone**. Pour que le donjon d'une nouvelle zone reste à la hauteur de ses héros, ses pièges et monstres reçoivent un multiplicateur de palier `1,11^(10×(zone−1))`. Les champions, eux, gardent leur propre niveau (celui du héros ressuscité, puis l'XP).
- Compétences des personnages décrites par des types génériques (strike, bolt, aoe, heal, buff, summon, dash, web, shield, taunt, fear, disarm) interprétés par un seul code.
- Le Cœur est perdu quand un même héros reste 3 s dessus (+0,3 s par niveau du Cœur).
- Les pièges muraux (Gueule de feu, Meurtrière, Totem, Œil) touchent dans un rayon autour de leur case de roche ; l'Œil de l'abîme frappe en ligne (même ligne ou colonne).
- Un Vengeur en attente rejoint automatiquement le raid suivant comme dernier groupe. S'il survit (raid perdu ou fuite), il capture un champion de sa guilde.
- Les mods d'objets (affixes de donjon, légendaires, ensembles) s'appliquent dès que l'objet est porté par un champion disponible.
- Chaque niveau du Seigneur donne automatiquement +1 % dégâts des pièges et PV des monstres (points de Domination passifs).
- Raids d'histoire : or/débris réduits (×0,6) mais objet garanti, Savoir des étoiles ; raids libres : ressources pleines, −10 % par répétition (min 60 %).
- Le tutoriel met le raid en pause tant qu'une bulle est affichée.
- En local (localhost), le service worker prend toujours les fichiers du réseau en premier pour voir les modifications.
