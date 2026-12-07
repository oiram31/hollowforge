# Avancement Hollowforge

- [x] 1. Squelette : arborescence, index.html, boucle 60 Hz, canvas, entrées tactiles/clavier, serveur local, lanceur de tests, PWA (manifest, sw, icônes générées).
- [x] 2. Grille 11×19, creusage à coût croissant, champ de flux BFS, refus de bloquer le dernier chemin, rendu provisoire mis en cache.
- [ ] 3. Entités, combat, raid jouable, possession, vue du Seigneur, bilan.
- [ ] 4. Toutes les données de contenu.
- [ ] 5. Butin, inventaire, Forge, champions.
- [ ] 6. Recherche, niveau du Seigneur, raids libres, adaptation, renommée.
- [ ] 7. Guildes, Vengeurs, capture et reprise.
- [x] 8. 6 zones (eau, racines qui repoussent après 2 raids, glace, lave, 2 entrées en zone 6), boss à 3 phases avec attaques annoncées (zones rouges 0,8 s), légendaire + âme unique garantis, carte des zones, tutoriel des 4 premiers raids.
- [x] 9. Siège éternel (paliers infinis, 2 à 4 Malédictions, légendaires ancestraux dès le palier 20), Marques de l'abîme à rendements décroissants, défi de la semaine à graine fixe avec score local.
- [ ] 10. EN COURS. tools/sim.js complet (bot, 3 profils × 20 parties, modèle abstrait calibré sur vrais raids, rapport docs/BALANCE.md, mode AUTOTUNE=1 de réglage automatique). État au dernier essai (RUNS=2) : campagne ≈ 14 h au lieu de 45-55 h, zones 2 à 3 h, série max de raids libres 12 (max 4), défaites 27 %, après-jeu 9 h au lieu de 50 h.
  Diagnostic : dans chaque zone le donjon plafonne vite (pièges niv. 5, rangs 10, Emprise) ; ensuite seuls les champions progressent. Pistes pour reprendre : (a) rendre l'Emprise et le niveau du Cœur plus progressifs et plus chers, (b) ajouter des paliers de pièges/rangs via la recherche, (c) relancer AUTOTUNE=1 ROUNDS=8 après (a)/(b), (d) Siège éternel : faire grandir le palier du donjon avec le palier.
- [x] 11. Découpeur de planches (fond magenta, zones connectées, fusion des miettes, tri en lignes, repli en grille, cache IndexedDB invalidé si la taille change), src/data/sprites.js, tools/sprites.html. Planches de test générées en mémoire dans tests/slicer.test.js (aucun fichier à supprimer).
- [x] 12. Sons Web Audio synthétisés (coups, pièges, sorts, butin par rareté, possession, alarme, musique en boucle plus intense en raid), effets (chiffres, anneaux, âmes), options (volumes, vibrations, taille, vitesse du texte), export/import, Codex.
- [ ] 13. Passage de qualité : tests OK (22/22), README et docs/IMAGES.md écrits, liste hors ligne vérifiée. Reste : finir le réglage de la simulation (étape 10), test navigateur Playwright.
