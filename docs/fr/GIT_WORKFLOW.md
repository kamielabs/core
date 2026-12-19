# Workflow Git — Préparation et publication d'un Release Candidate

## Vue d'ensemble

Ce document décrit le workflow officiel utilisé pour préparer et publier un Release Candidate (RC).

Le workflow repose sur des Pull Requests vers `main`, une par sujet, puis sur le tagging du RC une fois tous ses sujets mergés.

Principes :

* **une RC = un périmètre validé** : le nombre de RC découle des périmètres, il n'est pas fixé à l'avance
* **une branche et une PR par sujet** : un RC regroupe en général plusieurs PR
* **plusieurs commits par branche** : un commit par changement validé, une seule PR à la fin
* **un tag RC publié ne bouge plus** : un correctif découvert après le tag part dans le RC suivant

La publication finale (`v0.1.0`) n'est pas encore décrite ici : elle sera ajoutée lors de la préparation de la release.

---

## Règle Importante

Avant toute création de commit, de branche ou de Pull Request, toujours vérifier la branche actuellement utilisée.

Le workflow de release se termine volontairement sur :

```txt
main
```

Par conséquent, la branche de développement suivante doit toujours être créée explicitement.

Vérification recommandée :

```bash
git branch --show-current
```

ou :

```bash
git status
```

Ne jamais supposer la branche courante.

---

## Nommage des Branches

Format :

```txt
<type>/v<version>-rc.<N>-<sujet>
```

Types utilisés :

* `feat/` : nouvelle fonctionnalité (ex. `feat/v0.1.0-rc.5-sub-modules`)
* `fix/` : correction (ex. `fix/v0.1.0-rc.5-module-flags-scope`)
* `docs/` : documentation (ex. `docs/v0.1.0-rc.6-align`)
* `chore/` : préparation, outillage, maintenance (ex. `chore/v0.1.0-rc.5`)

---

## Workflow d'un Sujet

### 1. Vérifier la Branche Courante

```bash
git branch --show-current
```

---

### 2. Se Placer sur la Branche du Sujet

Nouvelle branche :

```bash
git switch -c fix/v0.1.0-rc.6-<sujet>
```

Branche existante :

```bash
git switch fix/v0.1.0-rc.6-<sujet>
```

---

### 3. Implémenter les Modifications

Effectuer les modifications nécessaires :

* code
* tests
* RFCs
* changelogs
* documentation

Tout changement de comportement ou d'API ajoute une entrée de changelog :

```txt
changelogs/core/<AAAAMMJJ>.<N>.v0.1-rc.<N>-<sujet>.md
```

La documentation pure (`docs/fr`) est écrite en français ; tout le reste du workflow (code, commits, changelogs, RFCs, known issues) est en anglais.

---

### 4. Vérifier

Depuis la racine du dépôt :

```bash
pnpm build && pnpm check
```

`pnpm check` enchaîne typecheck, lint et tests. Les tests lisent les types de `dist` : toujours reconstruire avant.

---

### 5. Préparer les Fichiers

```bash
git add -A
```

Contrôle avant commit :

```bash
git --no-pager diff --cached --check && git --no-pager diff --cached --stat
```

---

### 6. Créer le Commit

Commit court :

```bash
git commit -m "fix(core): resolve stage path expansion and defaults ordering"
```

Commit détaillé (ouvre l'éditeur) :

```bash
git commit
```

Format d'un message détaillé : une ligne de titre, puis des puces imbriquées par fichier, une idée par sous-puce.

```txt
fix(core): resolve stage path expansion and defaults ordering

- lib/managers/30-StagesManager.ts
  - expand paths before applying defaults
- changelogs/core/20261210.5.v0.1-rc.5-stage-file-values-non-fatal.md
  - new entry
```

Répéter les étapes 3 à 6 pour chaque changement validé du sujet.

---

### 7. Publier la Branche

Premier push :

```bash
git push -u origin fix/v0.1.0-rc.6-<sujet>
```

Pushs suivants :

```bash
git push
```

---

### 8. Créer la Pull Request

Une fois le sujet complet, créer une Pull Request vers :

```txt
main
```

Attendre la validation puis effectuer le merge.

---

## Publication du Release Candidate

Une fois toutes les Pull Requests du RC mergées :

---

### 9. Revenir sur Main

```bash
git switch main
```

---

### 10. Synchroniser Main

```bash
git pull --ff-only
```

Le dépôt local doit impérativement contenir le dernier commit de merge avant la création du tag.

---

### 11. Vérifier l'État du Dépôt

```bash
git status
```

Résultat attendu :

```txt
Sur la branche main
Votre branche est à jour avec 'origin/main'

rien à valider, la copie de travail est propre
```

La version du RC doit déjà figurer dans les deux fichiers qui la portent, mis à jour dans une PR du RC :

* `projects/core/package.json` (`version`)
* `projects/core/ts/lib/managers/10-MetaManager.ts` (version du core)

---

### 12. Créer le Tag de Release Candidate

Tag annoté :

```bash
git tag -a v0.1.0-rc.6 -m "Core v0.1.0-rc.6"
```

---

### 13. Publier le Tag

```bash
git push origin v0.1.0-rc.6
```

Un tag publié ne bouge plus : ne jamais utiliser `git tag -f` ni `git push -f` sur un tag RC.

---

### 14. Générer le Package

Depuis `projects/core`, à partir du commit taggé :

```bash
pnpm package
```

`pnpm package` lance `pnpm check` puis `pnpm pack`, et produit l'archive `kamie-oss-core-<version>.tgz`.

Le package est `private` : un RC n'est pas publié sur npm, l'archive s'installe directement dans les projets consommateurs.

---

## Résultat Final

L'état final du dépôt est :

```txt
main
↓
Pull Requests du RC mergées
↓
Commit taggé
↓
Release Candidate publiée
```

Le dépôt reste volontairement positionné sur :

```txt
main
```

après la publication du tag.

Ce comportement est voulu afin d'obliger la création explicite de la branche suivante.

---

## Cycle de Release Candidate Suivant

Lorsqu'un nouveau sujet commence :

```bash
git branch --show-current
git switch -c feat/v0.1.0-rc.7-<sujet>
```

Ne jamais continuer le développement directement sur :

```txt
main
```

Toujours créer une branche dédiée au sujet.

---

## Résumé Visuel

```txt
main
↓
git switch -c <type>/vX.Y.Z-rc.N-<sujet>
↓
changement → pnpm build && pnpm check → commit   (répété)
↓
push
↓
Pull Request → merge                             (une par sujet)
↓
git switch main
↓
git pull --ff-only
↓
git tag -a vX.Y.Z-rc.N
↓
git push origin <tag>
↓
pnpm package
↓
fin du cycle
```
