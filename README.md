# Mes Idées

Un logiciel de cartes mentales pour Windows et Mac. Tout est gratuit : aucun compte, aucun abonnement. Internet ne sert qu'à chercher les mises à jour sur GitHub.

## Fonctionnalités

- **Accueil** : nouvelles cartes à partir d'un modèle, cartes récentes avec aperçu
- **Modèles** : carte mentale, diagramme logique, accolade, organigramme, arbre, chronologie, arête de poisson (on peut changer à tout moment)
- **Plusieurs cartes en même temps** : les cartes ouvertes restent dans la barre latérale, pour passer de l'une à l'autre ; « Ouvrir » permet de choisir plusieurs fichiers d'un coup
- Ajouter, modifier, déplacer (glisser-déposer) et supprimer des idées
- **Style** : formes, couleurs, bordures, taille et alignement du texte, thèmes de couleurs, tracé des branches, police, fond de page
- **Liens, résumés et contours** : relier deux idées, résumer ou entourer une branche
- **Mode focus** : se concentrer sur une seule branche
- **Import XMind** : « Ouvrir » lit les fichiers `.xmind`
- **Mode exposé** : la carte est présentée branche par branche, en plein écran
- **Réglages** : démarrage, zoom, molette, orthographe, couleur principale, taille de l'interface, valeurs des nouvelles cartes, qualité des images, raccourcis clavier
- **Sauvegarde** : exporter et importer toutes ses cartes dans un seul fichier
- **Mise à jour** : chercher, télécharger et installer une nouvelle version depuis les réglages
- Notes sur chaque idée, branches repliables, zoom, recherche, annuler / rétablir
- Sauvegarde automatique, et fichiers `.idees` à ouvrir et enregistrer
- Export en image PNG, en SVG, en PDF ou en texte (Markdown)

## Les fichiers `.idees`

Une carte enregistrée porte l'extension `.idees`. Une fois le logiciel installé, ces fichiers ont leur propre icône et un double-clic les ouvre dans Mes Idées (Windows et macOS). Ce sont des fichiers texte au format JSON.

## Utiliser sans installer

Ouvre `src/index.html` dans un navigateur.

## Construire les installeurs

Onglet **Actions** → **Construire Mes Idées (Windows + macOS)** → **Run workflow**.
La release contient les `.msi` (x64, 32 bits, ARM64) et les `.dmg` (Apple Silicon, Intel).

Les installeurs ne sont pas signés avec un certificat payant : Windows et macOS peuvent afficher un avertissement au premier lancement.

## Développer

```
npm install
npm start
```
