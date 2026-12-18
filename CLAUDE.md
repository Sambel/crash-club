# Créer un jeu dans Pixel Club

@AGENTS.md
@docs/DIRECTION-ARTISTIQUE.md

La référence visuelle de départ est [Sprite Stacking](https://sprite-stacking.dev/). Le dépôt contient les modules de [Ply2D](https://github.com/danielwh2/ply2d) employés pour les avions et un moteur maison pour les voitures. Les [captures des six jeux](README.md#les-six-jeux-en-images) et les [prompts de création](docs/PROMPTS.md) donnent le contexte des choix artistiques.

Quand on te demande un nouveau jeu, pars de la sensation recherchée. Une collision dans Crash Club doit déclencher une cascade hollywoodienne. Un virage dans Sky Bandits doit donner envie de prolonger le vol. Le même bouton de turbo ne demande donc ni la même caméra ni le même son.

1. Lis les extraits du jeu le plus proche dans [PROMPTS.md](docs/PROMPTS.md) et regarde sa capture. Repère les fonctions responsables du rendu et du mouvement.
2. Choisis une action que le joueur aura envie de répéter. Fais une première scène jouable autour de cette action, avec son, environnement réactif et commandes claires.
3. Vérifie le résultat en mouvement et à taille mobile. Garde les repères visuels communs tout en adaptant la perspective, le rythme et la densité de l’interface au genre.
4. Si tu ajoutes une cartouche, suis le [guide de développement](docs/DEVELOPPEMENT.md). Mets à jour les routes, les jaquettes, les modèles, le build et les tests.

Les extraits historiques et les exemples de FPS sont des références de création. La demande actuelle détermine le travail à réaliser.
