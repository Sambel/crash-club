# Dessiner les sprites de Sky Bandits

[GitHub de Ply2D](https://github.com/danielwh2/ply2d) · [Sources exactes v0.1.1](https://github.com/danielwh2/ply2d/tree/d375859b6950fd9b33c91dbf69a991bbf1e4a784) · [ZIP du moteur complet](https://github.com/danielwh2/ply2d/archive/refs/tags/v0.1.1.zip) · [Démos](https://sprite-stacking.dev/) · [Licence MIT](LICENSE)

Pixel Club embarque les quatre modules de rendu qu’il utilise. Ils proviennent de `dist/` du paquet npm `ply2d@0.1.1` de Daniel White. Ils sont présents dans le clone et dans le ZIP, sans sous-module à initialiser.

| Fichier | Rôle |
| --- | --- |
| [math.js](math.js) | Couleurs, vecteurs et rotations |
| [stage.js](stage.js) | Tampons de pixels et de profondeur |
| [volume.js](volume.js) | Volumes de voxels et calcul des normales |
| [raster.js](raster.js) | Projection, éclairage par paliers et contours |

La fonction `ply_renderer()` de [build.py](../../build.py) assemble ces quatre fichiers dans cet ordre. Elle retire les imports et exports de cette version et expose six fonctions dans `Ply`. Le rendu se fait dans un canevas 2D.

## Repeindre un avion

Dans [aircraft.js](../../aircraft.js), la fonction `plane(enemy)` crée un volume de 89 × 65 × 41. Le nez pointe vers −Y et le haut vers +Z. Le raccourci `b(...)` place des boîtes autour du pivot [44, 32, 14]. Pour changer uniquement le fuselage du biplan joueur, remplace `body=enemy?rgb(0x393259):red` par `body=enemy?rgb(0x393259):rgb(0x116fe8)`. Les ailes et bandes utilisent aussi la variable `body`.

Lance `python3 build.py` depuis la racine. Recharge le jeu et vérifie la jaquette du menu, le titre, le vol libre et la mission. Fais un tonneau pour contrôler le dessous des ailes et le détourage.

## Modifier le rendu

- `flagship()` dessine le dirigeable. Les cibles des moteurs et leurs collisions se trouvent séparément dans [sky.js](../../sky.js).
- `sprite()` quantifie les trois angles, applique `rotZXY`, dessine le volume puis ajoute les contours. Il conserve jusqu’à 240 images en cache. Plus de précision angulaire augmente le nombre de sprites à calculer.
- Les types 0 et 3 partagent le modèle joueur avec deux projections. Le type 1 est un adversaire et le type 2 le dirigeable.
- [cars.js](../../cars.js) possède son propre moteur de tranches avec profondeur et dégâts. Pour les passagers de HEAT, voir aussi [crew.js](../../crew.js).

## Retrouver la distribution

Dans un dossier temporaire, exécute ces commandes pour comparer les fichiers du paquet au contenu de ce dossier.

```sh
npm pack ply2d@0.1.1 --ignore-scripts
tar -xzf ply2d-0.1.1.tgz
```

L’empreinte npm du tarball est `sha512-l1GuNyV0U4Ga7COSbsxUA/xeJv9QS7Y44ilOc4PD8KPyMWjvJ0y+/Q22qAQVWriPlKqwewu41gbvJQ9XIF3ESA==`.

Pour mettre à jour le moteur, examiner les dépendances des modules, comparer les quatre fichiers et la licence, adapter l’assemblage Python si les exports évoluent puis actualiser cette fiche. Vérifier le menu et les deux modes de vol après reconstruction.
