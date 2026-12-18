# Guide de développement

[Retour au README](../README.md) · [Sprites](../vendor/ply2d/README.md) · [Crédits](../CREDITS.md)

## Cycle de travail

Ouvre le dossier racine dans ton éditeur. Utilise Python 3.9 ou plus récent. La bibliothèque standard suffit pour les deux compilations. Les commandes ci-dessous partent de la racine.

```sh
python3 build.py
python3 tests/check.py
```

Ouvre `index.html` dans le navigateur, lance un jeu, puis garde cet onglet ouvert. Après chaque modification, relance la première commande et recharge l’onglet. Le fragment de l’adresse conserve le mode. Pour tester une URL HTTP en local, tu peux aussi exécuter `python3 -m http.server 8000 --bind 127.0.0.1` et ouvrir [le menu local](http://127.0.0.1:8000/). Ctrl+C arrête le serveur.

| Sortie | Usage |
| --- | --- |
| `index.html` | Fichier suivi par Git et publié par GitHub Pages. Il contient les sept jeux. |
| `Pixel-Club.html` | Copie identique générée localement pour le partage hors ligne. |
| `inline.html` | Variante locale à hauteur adaptée pour les aperçus. |
| `Pocket-GP.html` | Version indépendante générée par `python3 build-pocket.py`. Elle utilise le morceau Derniere-Sortie.mp3 à la racine. |

## Du menu à la partie

1. [build.py](../build.py) extrait l’en-tête de [shell.html](../shell.html) et assemble six modèles HTML. Le modèle `club` sert à Crash Club, HEAT et Salon GP.
2. [router.js](../router.js) sélectionne un modèle selon le fragment. Une route inconnue renvoie au menu. Le changement de fragment recharge le document, ce qui réinitialise la simulation et les écouteurs.
3. [arcade.js](../arcade.js) définit les cartouches dans `games`, dessine les jaquettes avec `paint` et choisit la destination dans `select`. Les dessins dépendent aussi de l’index de la cartouche. [arcade.html](../arcade.html) contient le balisage et le style du menu.
4. Le build intègre les polices et la banque MP3 dans le HTML, puis calcule les empreintes des scripts et des styles. Les scripts sont classiques et leur ordre est important. Les modèles HTML contiennent des fragments, parfois des marqueurs de découpage comme `<style>` et `<script src=`. Vérifie le résultat après les avoir déplacés.

## Où intervenir

| Sujet | Point de départ |
| --- | --- |
| Vol libre | [glide.js](../glide.js) gère les cellules de l’archipel, la vitesse, le roulis, le relief, les sillages et l’ambiance. [lagoon.js](../lagoon.js) génère les tuiles d’eau et les îles. |
| Mission aérienne | [sky.js](../sky.js) contient `fresh` pour le placement, `controls` pour les entrées, `step` pour la simulation à 90 Hz, `target` pour la visée et `camera` pour le cadrage. [sky.html](../sky.html) porte l’interface. |
| Football | [foot.js](../foot.js) contient l’IA, la balle et les actions. Tester aussi les commandes en défense. L’interface et les boutons tactiles sont dans [foot.html](../foot.html). |
| Voitures | [cars.js](../cars.js) construit les sprites. [physics.js](../physics.js) définit les véhicules, le moteur de conduite et les collisions. Les paramètres de conduite ont aussi des effets dans Salon GP. |
| Décors et dégâts | [city.js](../city.js) remplit les listes de bâtiments et d’objets. [damage.js](../damage.js) gère les effondrements et déformations. [pursuit.js](../pursuit.js) orchestre hélicoptère et barrages. [fx.js](../fx.js) crée les effets. |
| HEAT | [heat.js](../heat.js) définit les renforts dans `units`, les vagues et le drone. [crew.js](../crew.js) dessine les équipages et teste le survol. [play.js](../play.js) relie le magasin, les boutons et le rendu. HEAT réutilise le décor Times Square. |
| Courses | [salon.js](../salon.js) contient `SalonRace`, les sauts et les éliminations. [pocket.js](../pocket.js) et [pocket.html](../pocket.html) forment le jeu indépendant Pocket GP. |
| Robo Raid | [raid.js](../raid.js) contient les étages dans `LEVELS`, le lancer de rayons, l’IA et les armes. [robots.js](../robots.js) construit les modèles voxel avec Ply2D et la jaquette. Voir [la fiche du jeu](ROBO-RAID.md). |

Pour ajouter une carte de crash, synchronise `MAPS` dans city.js, `mapOrder` dans play.js et les fragments dans router.js. Contrôle les emplacements du tremplin, de la circulation et des collisions dans physics.js. Pour ajouter un jeu indépendant, prévois un modèle, son script, sa route, sa cartouche, sa jaquette et les entrées correspondantes dans build.py et les deux tests.

## Son et sauvegardes

[audio.js](../audio.js) décode la banque intégrée. Le navigateur active le son après une interaction. Sur mobile, vérifier aussi la reprise après mise en arrière-plan. Les records et les choix de carte ou de véhicule utilisent localStorage. [heat-radio.js](../heat-radio.js) peut conserver le fichier audio choisi par le joueur dans IndexedDB, base `crash-club-heat`. Le clone ne contient aucune sauvegarde personnelle.

Les MP3 sont fournis. Pour retravailler les compositions, utiliser un environnement Python avec NumPy et SciPy puis un encodeur MP3 comme FFmpeg. Exemple pour créer deux masters WAV et tester un nouvel encodage local.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy scipy
.venv/bin/python midnight.py midnight.wav
.venv/bin/python neon.py neon.wav
ffmpeg -i neon.wav -b:a 160k neon-test.mp3
```

Sous Windows, remplacer `.venv/bin/python` par `.venv\Scripts\python.exe`. Après écoute, remplacer le MP3 concerné dans `sounds/`, puis reconstruire. Le jeu Pocket GP intégré utilise `sounds/midnight.mp3` et son export indépendant utilise l’autre encodage à la racine.

## Tests

- `python3 tests/check.py` reconstruit dans un dossier temporaire, compare le résultat à index.html et vérifie les modèles, les empreintes CSP et les sorties locales. Il contrôle aussi que chaque étage de Robo Raid peut être terminé.
- Pour les tests de navigation, installer **Node.js 20+** et **Google Chrome**, puis exécuter `npm ci --ignore-scripts` et `npm test`. Le test ouvre le fichier local, lance les sept jeux, passe par les quatre cartes de crash, revient au menu et détecte les erreurs de console et requêtes HTTP inattendues. `tests/raid.cjs` vérifie ensuite le comportement de Robo Raid sur des étages d’essai : destruction d’un robot, caisse qui protège, baril, chaleur et surchauffe, enchaînement des étages et record, défaite, manette simulée et tactile à plusieurs doigts.
- Pour les sensations de jeu, tester manuellement sur ordinateur et tactile. Vérifier le son après le premier geste, la pause et la reprise, les commandes en portrait et paysage et le retour à l’arcade. Une manette physique demande un essai dédié.

Si une modification semble absente, vérifier le dossier courant, reconstruire et ouvrir le bon index. Si la console mentionne une empreinte invalide, reconstruire depuis les sources en UTF-8. Si le test navigateur ne trouve pas Chrome, vérifier son installation locale.

## Partager sa modification

Après avoir créé un fork sur GitHub, si tu as cloné le dépôt de Sambel, ajoute ta copie comme destination en remplaçant TON-PSEUDO.

```sh
git remote add perso https://github.com/TON-PSEUDO/crash-club.git
git switch -c essai-vol
# Modifier les sources puis reconstruire
python3 build.py
python3 tests/check.py
git add glide.js index.html
git diff --cached --stat
git commit -m "Ajuste le turbo du vol libre"
git push -u perso essai-vol
```

Si tu as directement cloné ton fork, utilise `origin` à la place de `perso` et saute la première commande. Sur GitHub, propose la branche à Sambel/crash-club via une pull request. Adapte les fichiers ajoutés à ton changement.

Le site actuel publie la racine de `main`. Garder `.nojekyll`, `index.html` et `og.jpg`. Le build Python doit être exécuté avant de publier. Pour une copie hébergée ailleurs, adapter les métadonnées de shell.html ainsi que les vérifications d’intégration de router.js et play.js. Pour vérifier une publication, ouvrir le lien avec `?v=COMMIT` avant le fragment, par exemple `?v=COMMIT#sky`.
