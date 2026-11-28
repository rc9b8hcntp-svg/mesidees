# Mes Idées

Un logiciel de cartes mentales pour Windows et Mac. Tout est gratuit : aucun compte, aucun abonnement, aucune connexion.

## Fonctionnalités

- Ajouter, modifier, déplacer (glisser-déposer) et supprimer des idées
- Une couleur par branche, notes sur chaque idée
- Replier les branches, zoom, recherche
- Annuler / rétablir
- Sauvegarde automatique, et fichiers `.idees` à ouvrir et enregistrer
- Export en image PNG, en SVG ou en texte (Markdown)
- Thème clair ou sombre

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
