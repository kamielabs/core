# Politique d'utilisation de l'IA

## Vue d'ensemble

Ce projet est développé avec des assistants et des agents IA.

Leur rôle s'étend progressivement, toujours sous le contrôle de l'auteur du projet.

---

## Un contrat qui évolue

Ce document décrit la pratique actuelle, pas une règle figée : il évolue avec les capacités des agents IA.

* **Version initiale (avril 2026)** : l'IA servait au raisonnement, à l'exploration et à la discussion d'architecture, sans produire de code. C'était adapté aux outils de l'époque.
* **Pratique actuelle** : des agents analysent le code, rédigent la documentation et proposent des modifications sous forme de patchs.

Toute extension de l'autonomie des agents est une décision explicite de l'auteur, consignée dans ce document.

---

## Principes

### 1. Responsabilité humaine

Tout ce qui entre dans le dépôt est relu, compris et validé par l'auteur avant d'être commité.

L'agent propose, l'humain décide.

### 2. Travail par petites étapes

Chaque modification porte sur un sujet borné, avec un diff lisible, validé avant de passer à l'étape suivante.

### 3. Pas d'auto-validation

Un agent ne valide jamais son propre travail : la relecture humaine précède chaque commit et chaque merge.

### 4. Preuves plutôt qu'affirmations

Chaque proposition cite ses sources (fichier, ligne, test).

Les faits, les hypothèses et les décisions sont distingués.

### 5. Frontières de contrôle

Commit, push, ouverture et merge des PR, tags et publication restent des actions humaines.

Elles ne sont pas déléguées aux agents.

---

## Sécurité

* Aucun secret ni donnée sensible n'est confié aux outils IA
* Aucune dépendance ni code externe n'est intégré sans vérification

---

## Langues

* La documentation est rédigée en français, langue de l'auteur (`docs/fr` fait foi, voir `DOCS_POLICY.md`).
* Les instructions destinées aux agents passent par `AGENTS.md`, à la racine du dépôt.
* `AGENTS.md` et les fichiers dont il dépend sont rédigés **uniquement en anglais** et ne sont pas traduits.

---

## Philosophie

L'IA augmente le travail de l'auteur, elle ne le remplace pas.

L'intégrité, la sécurité et le déterminisme du core restent maîtrisés et auditables.
