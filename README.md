# Pixel Club

Six jeux d’arcade en pixel art réunis dans un seul fichier HTML. Le dépôt s’appelle encore **crash-club**, du nom du premier jeu.

**[Jouer en ligne](https://sambel.github.io/crash-club/) · [Télécharger le projet complet en ZIP](https://github.com/Sambel/crash-club/archive/refs/heads/main.zip) · [Guide de développement](docs/DEVELOPPEMENT.md) · [Sprites et Ply2D](vendor/ply2d/README.md)**

## Les six jeux en images

Clique sur un titre pour jouer. Les captures montrent des parties en cours.

| [Crash Club](https://sambel.github.io/crash-club/#highway) | [Sky Bandits](https://sambel.github.io/crash-club/#sky) |
| :---: | :---: |
| ![Carambolage et explosions en chaîne sur l’autoroute, rang SSS](docs/images/crash-autoroute.jpg) | ![Un biplan rouge trace un sillage entre les îles du lagon](docs/images/sky-lagon.png) |
| **[HEAT](https://sambel.github.io/crash-club/#heat)** | **[Super Strike](https://sambel.github.io/crash-club/#foot)** |
| ![Le drone défend le fourgon en pleine poursuite sous les néons](docs/images/heat-drone.jpg) | ![Duel pour le ballon près de la surface devant les tribunes](docs/images/super-strike.png) |
| **[Salon GP](https://sambel.github.io/crash-club/#salon)** | **[Pocket GP](https://sambel.github.io/crash-club/#pocket)** |
| ![Une voiture éjecte un rival dans un virage au milieu des jouets](docs/images/salon-gp.png) | ![Les petites voitures attaquent le looping orange devant la manette](docs/images/pocket-gp.png) |

[Voir le menu de l’arcade](docs/arcade.png)

## Créer un jeu dans le même style

Pour **Crash Club**, on cherchait une cascade hollywoodienne. Pour **Sky Bandits**, la liberté de voler au ras de l’eau. Les deux utilisent des silhouettes miniatures inspirées de [Sprite Stacking](https://sprite-stacking.dev/), mais la caméra, le son et les réactions du décor changent avec la sensation recherchée.

1. Parcours la [bible de direction artistique](docs/DIRECTION-ARTISTIQUE.md) pour retrouver les palettes, les effets et les fonctions qui les produisent.
2. Pioche dans les [prompts d’origine et les briefs à copier](docs/PROMPTS.md), dont [une proposition de FPS](docs/PROMPTS.md#un-premier-fps).
3. Pour travailler avec un assistant, ouvre le dépôt à la racine avec [CLAUDE.md](CLAUDE.md) ou [AGENTS.md](AGENTS.md).

## Reprendre le projet en 2 minutes

1. Télécharge le ZIP et décompresse-le, ou clone le dépôt avec les commandes ci-dessous.
2. Ouvre **index.html** dans un navigateur récent. Le fichier fonctionne hors ligne, même copié seul. Les flèches changent de jeu et Entrée lance la sélection.
3. Pour modifier un jeu, édite ses sources puis reconstruis à la racine avec Python 3. Recharge la page après chaque compilation.

```sh
git clone https://github.com/Sambel/crash-club.git
cd crash-club
python3 build.py
```

Sous Windows, utilise `py -3 build.py`. Le jeu et la compilation fonctionnent sans installation npm, sans serveur et sans clé API. La compilation produit aussi `Pixel-Club.html`, une copie transportable de `index.html`.

**Premier changement à essayer** — Dans [glide.js](glide.js), repère `const thrust` et remplace la vitesse du turbo de 155 par 175. Reconstruis, ouvre Sky Bandits → Vol libre et maintiens Espace. Pour un premier changement visuel, essaie la [recette pour repeindre un avion](vendor/ply2d/README.md).

## Jeux et commandes

| Jeu | Pour commencer | Sources principales |
| --- | --- | --- |
| [Sky Bandits](https://sambel.github.io/crash-club/#sky) | Vol libre ou mission. Flèches pour piloter, Espace pour le turbo, Maj pour planer ou tirer, R pour le tonneau. | [sky.js](sky.js), [glide.js](glide.js), [lagoon.js](lagoon.js), [aircraft.js](aircraft.js) |
| [Super Strike](https://sambel.github.io/crash-club/#foot) | Football à six. Flèches, Maj pour sprinter, X pour passer ou changer, V pour lober, C pour charger un tir ou tacler. | [foot.js](foot.js), [foot.html](foot.html) |
| [HEAT](https://sambel.github.io/crash-club/#heat) | Place des renforts sur les +, lance la vague et protège le convoi jusqu’au pont. D appelle le drone, puis vise le sniper. | [heat.js](heat.js), [crew.js](crew.js), [heat-radio.js](heat-radio.js) |
| [Crash Club](https://sambel.github.io/crash-club/#miami) | Choisis le véhicule avec ← → et la carte avec M. Espace pour foncer puis exploser. En vol, J/L, I/K et U/O contrôlent les rotations. | [physics.js](physics.js), [city.js](city.js), [play.js](play.js) |
| [Salon GP](https://sambel.github.io/crash-club/#salon) | ↑ pour accélérer, ↓ en virage pour déraper, Espace pour bousculer. Reste à l’écran. | [salon.js](salon.js), [play.js](play.js) |
| [Pocket GP](https://sambel.github.io/crash-club/#pocket) | Trois tours. Flèches pour conduire, Espace pour déraper et Maj pour le turbo SOS quand il est proposé. | [pocket.js](pocket.js), [pocket.html](pocket.html) |

**Cartes Crash Club** — [Tokyo](https://sambel.github.io/crash-club/#tokyo) · [Times Square](https://sambel.github.io/crash-club/#times) · [Ocean Drive](https://sambel.github.io/crash-club/#miami) · [Autoroute](https://sambel.github.io/crash-club/#highway)

## Proposer une modification

Le dépôt est public. Pour contribuer sans accès en écriture, [crée un fork](https://github.com/Sambel/crash-club/fork), clone ta copie puis travaille sur une branche. Si tu as déjà cloné le dépôt d’origine, les commandes de [contribution](docs/DEVELOPPEMENT.md#partager-sa-modification) permettent de conserver ton travail.

- [Architecture, tests, audio et publication](docs/DEVELOPPEMENT.md)
- [Consignes pour Codex et les autres assistants](AGENTS.md)
- [Moteur Ply2D sur GitHub](https://github.com/danielwh2/ply2d) · [Version intégrée et exemples](vendor/ply2d/README.md)
- [Crédits et licences des ressources](CREDITS.md)
