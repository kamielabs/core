# Dépendances

Ce document liste toutes les dépendances externes utilisées dans le projet,
ainsi que leur statut de validation et leurs contraintes.

Les dépendances d’exécution et l’outillage de développement suivent des politiques différentes.

---

## Philosophie

Ce projet suit une politique de dépendances stricte :

- Dépendances externes minimales
- Revue manuelle du code source avant toute intégration
- Verrouillage des versions (aucune mise à jour implicite)
- Préférence pour des bibliothèques déterministes et auditables

---

## Liste des dépendances

### ulid (v3.0.2)

- Source : <https://github.com/ulid/javascript>
- Licence : MIT

#### Utilisation

Utilisée pour générer des identifiants uniques dans le système d’événements.

#### Validation

Le code source de cette version a été revu manuellement afin de garantir :

- Absence de dépendances externes ou cachées
- Aucun comportement dynamique ou dangereux
- Implémentation JavaScript/Typescript pure
- Aucun effet de bord réseau ou système de fichiers
- La fonction interne `detectRoot()` utilise `any`
  - Portée : interne uniquement, non exposée
  - Aucune fuite de type vers le core
  - Aucun effet de bord ni mutation globale
    → Accepté

#### Politique

- La version est strictement verrouillée à `3.0.2`
- Aucune mise à jour automatique (`^` et `~` sont interdits)
- Toute mise à jour doit passer par :
  - une revue manuelle
  - une mise à jour de la validation dans ce document

---

## Dépendances d’exécution

### Node.js

- Environnement d’exécution
- Aucun code externe embarqué n’est utilisé en dehors des APIs standards

---

## Outillage de développement

L’outillage de développement n’est pas embarqué dans le package publié.

Il est déclaré dans les `devDependencies` (`package.json` racine et `projects/core/package.json`) :

- `typescript`, `tsup`, `tsx`, `vitest`, `@types/node`
- `eslint`, `@eslint/js`, `typescript-eslint`

### Politique

La politique stricte décrite plus haut (version épinglée, revue manuelle) s’applique aux dépendances d’exécution uniquement.

Pour l’outillage :

- **Avant la v0.1.0** : toujours la dernière version disponible (`^` autorisé)
  - Exception temporaire : TypeScript reste en 5.9 jusqu’à nouvelle décision
- **À la release** : les versions sont gelées, puis chaque mise à jour fait l’objet d’un patch dédié

---

## Résumé

Le projet limite volontairement sa surface de dépendances afin de garantir :

- Prédictibilité
- Sécurité
- Maintenabilité sur le long terme
