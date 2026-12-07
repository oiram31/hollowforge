# Décisions prises sans consigne explicite

- Le service worker liste ses fichiers via `node tools/sw-list.js` (réécrit la liste entre deux marqueurs) ; un test vérifie qu'aucun fichier de `src/` ne manque.
- Icônes PWA dessinées par code (anneau cyan + cœur braise) et encodées en PNG sans dépendance.
- Sauvegarde exportée en Base64 du JSON (texte copiable). Migration v1→v2 : `gold` à plat devient `res.gold`.
- Le Cœur occupe 2×2 au bas de la grille ; un couloir de départ relie l'Entrée au Cœur.
