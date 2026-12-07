# Hollowforge

Tu es le seigneur d'un donjon. Tu creuses des couloirs, poses pièges, repaires de monstres et salles. Des héros viennent piller ; pendant le raid tu **possèdes** tes monstres et tu te bats en direct. Les héros que tu achèves toi-même te donnent une **âme pure** : à la Forge, tu les ressuscites comme **champions** à ton service.

Le jeu est une page web (HTML + JavaScript, sans installation). Il marche sur téléphone (portrait, tactile) et sur PC (clavier + souris), et fonctionne **hors ligne** une fois ouvert une première fois.

## Jouer sur ton PC

Il faut [Node.js](https://nodejs.org) (version 18 ou plus). Dans un terminal, depuis ce dossier :

```
node tools/serve.js
```

Puis ouvre **http://localhost:8080** dans ton navigateur.

Commandes PC : ZQSD ou WASD ou flèches pour bouger, **J** attaque (maintenir), **K** et **L** compétences, **Espace** esquive, **Tab** change de corps. Souris pour la préparation.

## Mettre le jeu en ligne (GitHub Pages)

1. Crée un compte sur https://github.com puis un dépôt nommé `hollowforge`.
2. Envoie tout ce dossier dans le dépôt (bouton « Add file → Upload files », ou `git push`). Le fichier vide `.nojekyll` doit être envoyé aussi.
3. Dans le dépôt : **Settings → Pages → Build and deployment → Deploy from a branch → main / (root)** puis **Save**.
4. Après une ou deux minutes, le jeu est à l'adresse `https://ton-pseudo.github.io/hollowforge/`.
5. Ouvre cette adresse sur ton téléphone, puis menu du navigateur → **« Ajouter à l'écran d'accueil »**. Le jeu s'ouvre alors comme une application, même sans réseau.

## Mettre à jour

Envoie les nouveaux fichiers sur GitHub. À la prochaine ouverture, le jeu affiche **« Nouvelle version — toucher pour mettre à jour »**.

## Ajouter des images

Le jeu est entièrement jouable avec des formes provisoires. Pour de vraies images :

1. Génère les planches avec une IA d'images en suivant `docs/IMAGES.md` (10 prompts, fond magenta).
2. Dépose-les dans `assets/sheets/` avec les noms exacts (`heroes.png`, `monsters.png`…).
3. Vérifie le découpage : lance `node tools/serve.js` et ouvre http://localhost:8080/tools/sprites.html.
4. Envoie sur GitHub.

## Sauvegarde

La partie est sauvegardée automatiquement sur l'appareil (après chaque raid, chaque achat, et quand tu quittes). **Options → Exporter** donne un texte à copier (garde-le dans tes notes) ; **Options → Importer** le recolle sur un autre appareil.

## Pour les curieux

- `node tests/run.js` : lance tous les tests automatiques.
- `node tools/sim.js` : simule des parties complètes et écrit `docs/BALANCE.md`.
- `node tools/make-icons.js` : recrée des icônes provisoires (attention, ça remplace l'icône actuelle tirée de ton image) ; `node tools/sw-list.js` : met à jour la liste des fichiers hors ligne après un ajout de fichier dans `src/`.
- `PROGRESS.md` : avancement ; `DECISIONS.md` : choix faits pendant la construction.
