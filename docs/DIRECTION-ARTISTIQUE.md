# Direction artistique de Pixel Club

[Galerie des six jeux](../README.md#les-six-jeux-en-images) · [Prompts de création](PROMPTS.md) · [Guide du moteur](../vendor/ply2d/README.md)

**Des jouets minuscules qui ont du poids.** On reconnaît le pilote à quelques pixels de casque, on voit le fourgon pencher dans un virage et on peut suivre la trajectoire d’une aile dans l’écume. Ces détails donnent une échelle au monde et une conséquence aux gestes du joueur.

> « on misait sur le caractére hollywodien pour crash, là on mise sur la sensation de liberté et atmosphére »

Ce retour résume la méthode. Pour chaque jeu, choisir d’abord ce que l’on doit ressentir. Décider ensuite ce que font la caméra, le décor et le son pendant les deux secondes qui suivent une action.

## Les repères communs

- **Silhouette.** Partir de [Sprite Stacking](https://sprite-stacking.dev/). Grossir le détail qui fait comprendre le rôle de l’objet à la taille de jeu. Deux ailes étagées pour le biplan, une parabole pour le gel, un sac qui dépasse du fourgon pour le braquage.
- **Volume.** Distinguer face éclairée, flanc et dessous avec quelques aplats de cel shading. Poser un liseré sombre aux ruptures de silhouette. L’ombre au sol reste un repère quand le véhicule décolle. Conserver des pixels nets au changement d’échelle.
- **Échelle.** Choisir un objet de dimensions familières. Dans le salon, une seule brique de jeu géante suffit à faire comprendre la taille des voitures. Sur le lagon, le biplan prend de la hauteur quand son ombre s’éloigne et qu’une île entière entre dans le cadre.
- **Lisibilité.** Le joueur doit distinguer son personnage, la prochaine décision et le résultat de la précédente. Réserver les grandes mentions BD aux événements rares. Les commandes et les alertes courantes restent petites, proches de leur zone d’action.
- **Fluidité.** Enregistrer les décors ou les angles de sprite coûteux en cache. Séparer la simulation du dessin. Vérifier les changements rapides de direction et les retombées de particules sur un écran étroit.

### Couleurs et typographie

Quelques couleurs réellement utilisées, à reprendre selon les besoins du décor.

| Fonction | Couleurs de départ | Exemple |
| --- | --- | --- |
| Encre, fond et texte clair | `#101128` · `#FFFAF0` | [Menu](../arcade.html), ombres de titres et boutons |
| Action ou récompense | `#FFDF49` · `#FFDC47` | Lancer une partie, faire ressortir un gain |
| Nuit urbaine | `#161A35` · `#32F6E1` · `#FF4265` | [HEAT](../heat.js), chaussée sombre, gel et alertes |
| Eau et récifs | `#11479E` · `#079FD3` · `#67EFCF` | [Lagon](../lagoon.js), profondeur et hauts-fonds |
| Sujet chaud sur fond froid | `#F53436` · `#FFF1CC` | [Biplan](../aircraft.js), fuselage et bandes d’ailes |

Utiliser **Press Start 2P** pour un chiffre fort ou une action courte. **Barlow Condensed** laisse plus de place aux libellés, aux bulles et aux commandes. Associer une forme ou un mouvement à la couleur d’une alerte pour que sa direction reste évidente.

## Crash Club — une cascade hollywoodienne

[Voir le carambolage](images/crash-autoroute.jpg) · [Jouer sur l’autoroute](https://sambel.github.io/crash-club/#highway)

Le plan à réussir est celui où la voiture quitte le pont. Le bouchon et la station-service doivent être visibles assez tôt pour que le joueur choisisse où tomber.

1. **Avant.** La caméra recule avec la vitesse. Les chevrons donnent une trajectoire et les alertes laissent une fenêtre pour corriger.
2. **Impact.** Le temps ralentit. Le premier véhicule touché tourne et quitte le sol. La percussion sonore et le mouvement de caméra partent du même événement.
3. **Propagation.** Le souffle atteint les voisins, la tôle se déforme et d’autres collisions suivent. Le cadrage s’élargit avec la dispersion des épaves.
4. **Récompense.** Les montants apparaissent près des dégâts. Un passage de rang mérite son propre éclat BD. Le joueur doit voir ce qui lui a rapporté le plus.

**Essai.** Relancer la même approche en décalant la détonation. Le changement de trajectoire des véhicules doit se voir même en coupant le son et en ignorant le score.

Lire `collide`, `explode` et `wave` dans [physics.js](../physics.js), `crumple` dans [damage.js](../damage.js), puis [fx.js](../fx.js) et le cadrage dans [play.js](../play.js).

## HEAT — vivre une poursuite depuis le fourgon

[Voir l’interception](images/heat-drone.jpg) · [Jouer à HEAT](https://sambel.github.io/crash-club/#heat)

On doit deviner le braquage avant de lire l’objectif. Le tireur arrière, les sacs et les billets emportés par le vent racontent la fuite. Le renfort entre en dérapage, se met à hauteur du convoi et corrige sa trajectoire. Le passager fait partie de la silhouette du véhicule.

Sur une rafale, regarder le mouvement du tireur, le départ des coups, les impacts sur la carrosserie puis la réaction du poursuivant. Le gain ponctué par le bruit de caisse ferme cette séquence. Garder les ralentis pour les gros événements et les bulles pour les moments où un équipier aurait quelque chose à dire.

**Essai.** Masquer mentalement les noms des cartes. Peut-on reconnaître la spécialité d’un renfort, le danger qui arrive et la cible du drone pendant la même vague ?

Lire [crew.js](../crew.js) pour les passagers, [heat.js](../heat.js) pour les réactions, puis `droneShot` et `cashRegister` dans [audio.js](../audio.js).

## Sky Bandits — avoir envie de rester en l’air

[Voir le rase-mottes](images/sky-lagon.png) · [Décoller](https://sambel.github.io/crash-club/#sky)

Le moment à soigner est un virage libre au ras du lagon. L’aile s’incline, le nez pivote, puis l’inertie emporte l’avion. La caméra anticipe la direction tout en laissant apparaître une partie du sillage derrière soi. Après le virage, l’écume garde la mémoire de la courbe.

En montant, les embruns s’arrêtent, l’ombre s’éloigne et les nuages passent sous l’appareil. Le vent prend le relais du bruit de l’eau. Les oiseaux, voiliers et raies donnent des raisons de changer de cap. Le vol libre laisse de l’espace à cette découverte. La mission réintroduit cibles, anneaux et score.

**Essai.** Voler vingt secondes sans objectif. Plonger, faire un S, couper le turbo et remonter. Les yeux fermés pendant la lecture du son, peut-on repérer le passage près de l’eau ?

Lire `update`, `wake`, `vapour` et `createAmbience` dans [glide.js](../glide.js), `camera` dans [sky.js](../sky.js) et la génération des îles dans [lagoon.js](../lagoon.js).

## Trois autres rythmes

| Jeu | Sensation | Détail à tester |
| --- | --- | --- |
| [Salon GP](../salon.js) | La peur d’être lâché par le peloton | Entrer en drift, relâcher au bon moment et profiter du turbo pour revenir au contact. La caméra doit montrer le rival qu’on peut encore bousculer. |
| [Pocket GP](../pocket.js) | Se repérer dans une course miniature | Suivre le marqueur « TOI », retrouver la ligne à damiers puis écouter l’alarme accélérer en approchant du bord. |
| [Super Strike](../foot.js) | Sentir le poids du ballon et le moment de la frappe | Comparer une passe courte à un tir chargé. Jauge, bruit du pied, traînée, hauteur du ballon et réaction des tribunes doivent faire sentir la différence. |

## Transposer la DA à la première personne

Pour un FPS, le point de vue change. On peut conserver les volumes en pixels, les aplats de lumière, l’humour et la réaction des objets. [Ply2D](https://github.com/danielwh2/ply2d) permet de préparer plusieurs vues d’un objet. La scène à la première personne doit aussi gérer la perspective, la taille selon la distance et l’occlusion derrière les murs.

Essayer une pièce, un objet tenu en main et une cible mobile. À chaque déplacement, regarder comment le premier plan révèle le décor. À chaque impact, le matériau touché doit répondre. Pour une ambiance de casse, faire valser un panneau et laisser les pièces retomber. Pour une ambiance d’exploration, laisser la lumière et le son attirer le joueur vers un passage. Le [prompt d’essai](PROMPTS.md#un-premier-fps) propose une scène originale à adapter.
