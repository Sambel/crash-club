# Pixel Club — guide pour les agents

## Avant de modifier

- Lire [README.md](README.md) et [docs/DEVELOPPEMENT.md](docs/DEVELOPPEMENT.md) pour identifier le jeu et ses dépendances. Vérifier `git status --short` et conserver les travaux en cours.
- Pour la création d’un jeu ou un changement de sensations, lire la [direction artistique](docs/DIRECTION-ARTISTIQUE.md) et les [prompts de référence](docs/PROMPTS.md). La référence initiale est [Sprite Stacking](https://sprite-stacking.dev/). Adapter les effets à l’émotion visée, par exemple la cascade hollywoodienne de Crash Club ou la liberté de Sky Bandits.
- Le code source se trouve à la racine. Les fichiers HTML de jeu servent de modèles. Éditer les sources JS, HTML ou Python, puis régénérer les sorties. Une retouche directe de `index.html` disparaît au prochain build.
- Conserver les liens publics avec fragments, en particulier `#heat` et `#sky`. L’accueil active par défaut la première entrée de `games` dans `arcade.js`.

## Contraintes du projet

- Préserver le fichier autonome, les contrôles clavier et tactiles, l’interface en français et la lisibilité du pixel art. Vérifier les jeux qui utilisent un module modifié en commun.
- Respecter les dépendances ordonnées dans `build.py`. Garder les marqueurs `<!-- BUILD_CSP -->` et `/*BANK*/{}`. La politique de sécurité est calculée après intégration des ressources. Examiner tout écart de hash à la source.
- Pour les avions, modifier `aircraft.js`. Pour les véhicules, commencer par `cars.js`. Les fichiers de `vendor/ply2d/` sont une copie versionnée du moteur. Voir [leur guide](vendor/ply2d/README.md) pour une mise à jour.
- Conserver les crédits, les licences, la compatibilité des records locaux et le déclenchement audio par geste utilisateur. Les morceaux personnels sélectionnés dans HEAT restent dans le navigateur.
- Pour un changement de pilotage, actualiser les indications visibles en jeu, la pause, les tests et le README.

## Vérifier et livrer

1. Depuis la racine, lancer `python3 build.py` puis `python3 tests/check.py`. Pour Pocket GP autonome, exécuter aussi `python3 build-pocket.py`.
2. Pour les tests navigateur, installer les dépendances de test avec `npm ci --ignore-scripts` puis exécuter `npm test` avec Chrome installé. Pour les changements visuels ou de physique, jouer la séquence concernée et vérifier également un écran tactile étroit.
3. Examiner `git diff --stat` et `git diff --check`. Inclure `index.html` quand l’assemblage change. Les copies hors ligne, captures vidéo, WAV, secrets et caches restent locaux.
4. Signaler les tests réellement effectués et les limites matérielles. Un push sur `main` modifie le site public. Suivre la demande de l’utilisateur pour la publication.
