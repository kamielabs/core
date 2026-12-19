# TEST_PLAN.md

## Objectif

Ce document définit la stratégie de tests du runtime Core et l'état de la couverture pour la v0.1.0.

Les tests sont orientés comportement : ils exécutent la vraie CLI (`CLI.init()` puis `cli.run()`) et vérifient ce qu'un consommateur observe (hooks appelés, runtime résolu, sorties, codes de sortie).

Les tests unitaires des classes sont reportés après la v0.1.0 (voir « Stratégie future des tests unitaires »).

---

## État actuel

Version : v0.1.0-rc.7

Statut : couverture d'intégration complète pour la v0.1.0, hors tests unitaires

Chiffres : 29 fichiers, 205 tests (`pnpm check`)

Philosophie :

* Validation du runtime avant tout
* Validation des happy paths et des error paths
* Validation des comportements publics avant les détails d'implémentation
* Exécution réelle de la CLI
* Validation des sorties utilisateur
* Détection des régressions lors des refactors

---

## Outillage

* Vitest, lancé par `pnpm test` (`scripts/test.ts` : `pnpm build` puis `vitest run`). Les tests importent `@kamie-oss/core` depuis `dist/` : toujours construire avant de tester.
* `pnpm test <id>` lance un seul fichier par son préfixe (`pnpm test 00024`).
* `tests/lib/createRuntimeTest.ts` : `createRuntimeTests()` décrit une suite en tableau (déclaration `cli`, `setup` qui enregistre les hooks, lignes `args` / `envs` / `envFile` / `expectedExitCode` / `expectOutput` / `assert`).
* `tests/lib/helpers.ts` :
  * `loadCLI()` recharge le module Core à chaque test (`vi.resetModules()`), une instance par chargement ;
  * `withArgsAndEnv()` remplace `process.argv` et `process.env` le temps d'un test ;
  * `captureOutput()` capture `console.*` et transforme `process.exit()` en `ProcessExitError` ;
  * `withTempEnvFile()` écrit le fichier de stage dans un dossier temporaire unique et lance le test depuis ce dossier.
* Une `Error` JavaScript levée par un hook n'est pas gérée par Core : `cli.run()` rejette avec cette erreur, sans `process.exit()`. Ces cas s'écrivent avec `loadCLI()` / `withArgsAndEnv()` directement, pas avec `createRuntimeTests()`.

---

## Règles

* Un test fige le comportement actuel. Un défaut trouvé et non bloquant n'est pas corrigé pendant le gel de la v0.1.0 :
il est décrit dans `known_issues/` et le test qui le couvre cite la section (`// known_issues/0006 §1: ...`). Le corriger plus tard oblige à mettre à jour ce test.
* Les fixtures utilisent des noms génériques (`task`, `library`, `books`…), jamais le vocabulaire d'une application consommatrice.
* Les contrats de types sont vérifiés par `pnpm typecheck` : fonctions jamais exécutées, avec `@ts-expect-error` pour ce qui doit rester refusé (00015, 00018).

---

## Suites de tests implémentées

### Socle et exécution

* `00000.sanity` : l'infrastructure Vitest fonctionne.
* `00001.integration-happy-1` : exécution d'une action ; séparation des options globales, de module et d'action ; alias ; `=` dans une valeur ; groupe court terminé par une valeur ; `--` ; arrêt des flags au premier argument positionnel.
* `00002.integration-error-1` : action déclarée sans hook (event fatal `hook for module/action … doesn't exist`).
* `00006.cli-singleton` : une seule initialisation par chargement du module, nouvelle instance après rechargement.
* `00007.single-action-happy-1`, `00008.single-action-error-1` : module à action unique (argv vide, arguments bruts, `--`, global, `--version` prioritaire, flag inconnu avant tout positionnel).
* `00009.global-entry-happy-1` : entrées de module par mot-clé et par flag global, entrées builtin de `version`, globals de module insensibles à l'environnement.

### Parser et erreurs d'usage

* `00003.usage-error-1` : flag global, module, flag de module, action et flag d'action inconnus ; module ou action manquant ; valeur manquante, interdite ou séparée par un espace ; groupes courts invalides ; sélecteurs builtin concurrents.
* `00017.modules-flag-scope` : un flag appartient au module ou à l'action sélectionné, pas à un autre.
* `00024.cli-paths` : valeurs vides, positions de `--`, groupes courts de module ; flags globaux après le module ou l'action, flags répétés (global, module, action, forme courte et longue), valeur sur un flag preset, `--` à la place de l'action.

### Aide

* `00004.help-module-routes-happy-1`, `00005.help-module-routes-error-1` : toutes les routes de premier niveau et leurs erreurs.
* `00021.submodules-help` : aide des sous-modules (conteneurs, feuilles, actions, flags, aide complète).
* `00022.help-value-hints` : `valueHint` affiché tel quel dans toutes les vues d'aide.
* `00025.help-routes` : aide du module `version`, flags de module de premier niveau, flag d'action par forme courte, `--help <module>`, globale builtin, sélecteurs longs `--global=` et `--stage-env=`, sélecteurs combinés refusés.

### Stages, globals et i18n

* `00010.stage-hooks-happy-1`, `00011.stage-hooks-error-1` : sources des options de stage (déclaration, fichier, environnement), ordre des hooks, sélection du stage par `_NODE_CLI_STAGE`, stage inconnu, stage custom sans fichier.
* `00014.globals-declaration-error-1` : globals de module avec env ou sans flag, global custom sans env.
* `00015.globals-values-happy-1`, `00016.globals-values-error-1` : conversion des valeurs (env, CLI, fichier de stage), presets, choices, erreurs de type et de valeur, défauts invalides.
* `00028.i18n-paths-engines` :
  * catalogue de langue complet chargé
  * repli sur la langue source pour chaque code d'erreur de catalogue
  * expansion de `${VAR}`, `$VAR` et `~` dans `localesDir` et dans le chemin du fichier de stage
  * moteurs `std` et `fed`
  * moteur inconnu.

### Modules et sous-modules

* `00018.submodules-types` : types des déclarations et des hooks de sous-modules (`pnpm typecheck`).
* `00019.submodules-declaration` : index par chemin pointé, erreurs de déclaration (profondeur, conteneur, noms, alias).
* `00020.submodules-cli` : lignes de commande à plusieurs niveaux et leurs erreurs.

### Sorties et events

* `00012.outputs-happy-1` : routage par canal, niveaux de la console, remplacement des listeners, historique rejoué, filtres de scope, valeurs de tout type, horodatage, aide et version via les consoles.
* `00013.outputs-error-1` : event terminal depuis une action, niveaux de listener refusés.
* `00023.builtin-events-scope` : tout event builtin est en scope `core`.

### Hooks

* `00026.hook-errors` : depuis chaque hook (stage, globals, module, before, action, after), un event terminal Core arrête le flux avec le code 1 ; une `Error` JavaScript est relancée telle quelle par `cli.run()` ; aucun hook suivant ne s'exécute.
* `00027.hook-contract` : modifications des brouillons globals et module conservées dans le runtime, contexte d'action gelé, ré-enregistrement d'un hook, hook enregistré pendant l'exécution, second `cli.run()`.

---

## Défauts connus figés par les tests

Décrits dans `known_issues/0005-post-v0.1-findings.md` (§1) et `known_issues/0006-rc7-tests-findings.md` (§1 à §8), tous reportés après la v0.1.0 :

* `--` à la place de l'action signalé comme hook manquant
* `{action}` brut dans l'usage d'un flag de module
* Libellés d'aide pour les actions sans flag et les actions par défaut
* Remplacement silencieux d'un hook ré-enregistré
* Aucune garde sur le cycle d'exécution (hook enregistré pendant l'exécution, second `cli.run()`)
* Event terminal avalé par un `try/catch` dans un hook (E7, documenté dans `CORE_STATES.md`, non testé)
* Variable inconnue dans le chemin du fichier de stage : `Error` brute (E4)
* Variable inconnue dans `localesDir` : signalée comme catalogue introuvable

---

## Stratégie future des tests unitaires

Les tests unitaires sont volontairement reportés après la v0.1.0.

Raison :

Plusieurs services internes vont encore évoluer durant les prochaines versions.

Créer une importante base de tests unitaires maintenant générerait un coût de maintenance inutile.

---

### Prérequis identifiés

#### Point d'entrée des tests

RFC-0012 : un point d'entrée `@kamie-oss/core/tests` (remplace `./dev`) exposera aux tests `CLI`, ses types et les classes nécessaires aux tests unitaires. Les tests actuels importent encore leurs types depuis les sources (`tests/lib/types.ts`).

#### Partial Contexts

Les services devront recevoir uniquement les dépendances dont ils ont réellement besoin.

Bénéfices :

* Mocking simplifié
* Isolation améliorée
* Réduction du couplage
* Tests unitaires plus simples

---

### Composants ciblés

#### ParserManager

* Résolution des routes
* Résolution des flags
* Résolution des alias
* Validation des règles du parser

#### EventsManager

* Création des événements
* Propagation
* Événements terminaux

#### SnapshotService

* Génération des snapshots
* Génération des index
* Cohérence interne

#### RuntimeService

* Vues contextuelles du runtime par hook

#### Module `help` (builtin)

* Résolution des routes d'aide
* Génération des usages
* Gestion des erreurs

---

## Philosophie de test

L'objectif n'est pas de maximiser le nombre de tests.

L'objectif est de maximiser la confiance dans le runtime.

Les tests doivent valider les contrats.

Les tests ne doivent pas imposer une implémentation.

Dans la mesure du possible :

* Tester les comportements
* Tester les sorties
* Tester les APIs publiques

Éviter les dépendances aux détails internes d'implémentation.

---

## Critères de validation de release

v0.1.0

Conditions :

* Tous les tests implémentés sont verts
* Validation TypeScript verte
* Validation ESLint verte
* Validation manuelle du runtime effectuée

Commande de référence :

```bash
pnpm build && pnpm check
```

Résultat attendu :

Tous les contrôles sont validés avec succès.

---

## Notes

De nouveaux tests seront ajoutés à mesure que de nouveaux cas d'usage, régressions ou besoins apparaîtront chez les consommateurs du Core.
