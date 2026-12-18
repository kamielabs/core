# 🧱 ModulesManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`ModulesManager` résout **ce que la commande demande d’exécuter** : le module, l’action, leurs flags et les arguments (`lib/managers/70-ModulesManager.ts`).

Il est exposé dans le contexte interne sous `ctx.modules`.

Il :

* valide et indexe l’arbre des modules à l’initialisation
* résout le module et l’action pendant la phase module, avec `ParserManager`
* exécute le hook de module
* fournit le **runner** que l’engine appelle à la fin du runtime

---

## But

> transformer la ligne de commande en une cible d’exécution unique : un module, une action, des options, des arguments.

---

## Deux modes d’application

Le dictionnaire `modules` de `CLI.init()` fixe le mode de l’application (`CoreModulesShape`, `lib/types/70-ModulesTypes.ts`) :

| Mode | Déclaration | Ligne de commande |
|---|---|---|
| **action unique** (`CoreSingleModulesShape`) | la clé réservée `__defaultModule__`, plus éventuellement des modules à entrée globale | `<script> [globals] [args…]` |
| **modulaire** (`CoreMultiModulesShape`) | des modules nommés, dont éventuellement des modules à entrée globale | `<script> [globals] module [sous-module…] [flags de module] [action] [flags d’action] [args…]` |

Dans les deux modes, les modules builtin `help` et `version` sont présents : ce sont des modules à entrée globale (`--help` / `-h`, `--version` / `-v`, `lib/data/40-ModulesBuiltins.ts`).

### Mode action unique

```mermaid
flowchart TD
    APP["CLI.init({ modules })"] --> SINGLE["__defaultModule__<br/>singleAction.__singleAction__<br/>pas de flags de module ni d’action"]
    APP --> HELP["help (builtin)<br/>entrée globale --help / -h"]
    APP --> VERSION["version (builtin)<br/>entrée globale --version / -v"]
    APP -. optionnel .-> GLOBAL["module custom à entrée globale<br/>defaultAction avec global"]
    APP --x|interdit| OTHER["tout autre module<br/>event fatal modulesConflictModule"]
```

Règle : si `__defaultModule__` est déclaré, **tout autre module doit avoir une entrée globale**, builtin compris. Sinon, `ModulesManager` émet l’event fatal `modulesConflictModule` à son initialisation (`_resolveIndexes`, `lib/managers/70-ModulesManager.ts`).

Exécution : la commande ne contient ni module ni action. Après les flags globaux, tous les tokens sont des arguments. Les modules à entrée globale restent accessibles par leur flag global (`--help`, `--version`, ou le flag d’un module custom).

### Mode modulaire

```mermaid
flowchart TD
    APP["CLI.init({ modules })"] --> ACTIONS["module à actions nommées<br/>actions"]
    ACTIONS --> A1["action nommée"]
    ACTIONS --> A2["action nommée"]
    APP --> DEFAULT["module à action par défaut<br/>defaultAction.__defaultAction__"]
    APP --> CONTAINER["container<br/>modules"]
    CONTAINER --> LEAF["sous-module feuille<br/>actions ou defaultAction"]
    CONTAINER --> NESTED["container de niveau 2<br/>modules"]
    NESTED --> LEAF3["sous-module feuille de niveau 3"]
    APP --> HELP["help / version (builtin)<br/>entrée globale"]
    APP -. optionnel .-> GLOBAL["module custom à entrée globale<br/>defaultAction avec global"]
```

---

## Formes de modules

Un module est déclaré dans l’option `modules` de `CLI.init()`. Sa forme fixe ce qu’il peut contenir (`lib/types/70-ModulesTypes.ts`) :

| Forme | Contient | Alias | Groupe | Flags de module | Sélection |
|---|---|---|---|---|---|
| actions nommées (`ActionsModule`) | `actions` | ✓ | ✓ | ✓ | `module action` |
| action par défaut (`DefaultActionModule`) | `defaultAction.__defaultAction__` | ✓ | ✓ | – | `module` |
| action par défaut avec entrée globale (`DefaultGlobalActionModule`) | `defaultAction.__defaultAction__` avec `global` | – | ✓ | – | `module` ou son flag global |
| action unique (`SingleActionModule`, clé `__defaultModule__`) | `singleAction.__singleAction__` | – | – | – | aucune : toute la commande est cette action |
| container (`ContainerModule`) | `modules` (sous-modules) | ✓ | ✓ | – | `module sous-module …` |

Les actions nommées acceptent des alias et des flags ; l’action par défaut accepte des flags ; l’action unique n’accepte ni l’un ni l’autre. Chaque action peut déclarer `argsHint` pour l’aide.

### Modules à entrée globale

Un module à entrée globale (`DefaultGlobalActionModule`) expose un **flag global** qui sélectionne son module (`global` sur son action par défaut, `lib/types/70-ModulesTypes.ts`) :

* ce flag est collecté par le builder des globals (groupe `actions` pour les modules custom, `core` pour les builtin)
* il doit déclarer un flag CLI (CoreError `modulesMissingGlobalCli`) et ne peut pas déclarer de variable d’environnement (CoreError `modulesUnexpectedGlobalEnv`)
* c’est ce mécanisme qui sélectionne `help` par `--help` / `-h` et `version` par `--version` / `-v`

Contraintes :

* **uniquement une action par défaut** : ni `actions`, ni `singleAction`, ni flags de module, ni alias. L’action par défaut peut avoir ses propres flags (comme `help`)
* **uniquement à la racine** : jamais sous-module d’un container
* un container ne peut pas porter d’action par défaut, donc pas d’entrée globale

Ce qui détecte une forme interdite :

| Forme interdite | Détection |
|---|---|
| entrée globale sur un sous-module | CoreError `modulesInvalidSubModule` (`lib/builders/ModulesBuilder.ts`) |
| container avec `defaultAction`, `actions`, `options` ou `singleAction` | CoreError `modulesInvalidContainer` (`lib/builders/ModulesBuilder.ts`) |
| plusieurs formes d’action dans un même module (`actions` + `defaultAction`, etc.) | event fatal `modulesConflictAction` (`_validateActionContainer`, `lib/managers/70-ModulesManager.ts`) |
| alias ou flags de module sur un module à entrée globale | erreur de compilation uniquement (`DefaultGlobalActionModule` : `aliases?: never`, `options?: never`) ; aucun contrôle à l’exécution |

---

## Sous-modules

Un **container** regroupe des sous-modules (changelog `20261210.7.v0.1-rc.5-sub-modules`) :

* profondeur maximale : **3 niveaux** (`MODULES_MAX_DEPTH`, `lib/data/40-ModulesBuiltins.ts`)
* un container ne fait que router : pas de flags, pas d’action, pas d’entrée globale
* les sous-modules sont des modules feuilles (actions nommées ou action par défaut) ou, au deuxième niveau, des containers
* un sous-module ne peut pas avoir d’entrée globale ni d’action unique

Exemple : `wsc workspaces exclusions list`.

Règles :

* le **chemin pointé** est le nom du module au runtime : `workspaces.exclusions`
* les hooks s’enregistrent sur ce chemin : `onModule("workspaces.exclusions", …)`, `onModuleAction("workspaces.exclusions", "list", …)` ; un container n’a pas de hook
* les alias sont rattachés au parent : l’alias `ex` de `workspaces.exclusions` n’existe que sous `workspaces`
* sur la ligne de commande, chaque niveau est un mot ; un mot contenant `.` n’est jamais un module
* un container doit être suivi directement d’un sous-module : un flag entre deux niveaux est une erreur

---

## Où vivent les flags

```mermaid
flowchart LR
    AM["module à actions nommées"] --> AMF["flags de module ✓"]
    AM --> NA["action nommée"] --> NAF["flags d’action ✓"]
    DM["module à action par défaut"] --> DMF["flags de module ✗"]
    DM --> DA["action par défaut"] --> DAF["flags d’action ✓"]
    GM["module à entrée globale"] --> GMF["flags de module ✗"]
    GM --> GA["action par défaut + global"] --> GAF["flags d’action ✓"]
    SM["__defaultModule__"] --> SMF["flags de module ✗"]
    SM --> SA["action unique"] --> SAF["flags d’action ✗"]
    C["container"] --> CF["aucun flag ✗<br/>doit être suivi d’un sous-module"]
```

* seuls les modules à actions nommées ont des **flags de module** (`ModuleWithOptions`)
* les actions nommées, les actions par défaut et les actions par défaut à entrée globale ont des **flags d’action** (`ActionWithOptions`)
* l’action unique n’a aucun flag : une application à action unique ne lit que des flags globaux
* un **container n’a jamais de flags** : il ne fait que router vers ses sous-modules (CoreError `modulesInvalidContainer`)
* les flags globaux sont gérés par `GlobalsManager`, hors de cet arbre

---

## Validation à l’initialisation

À la construction (builders, CoreError) :

* nom de module builtin réservé : `modulesReservedNamespace`
* nom ou alias vide ou contenant `.` : `modulesInvalidName`
* container invalide (flags, actions, entrée globale, ou aucun sous-module) : `modulesInvalidContainer`
* plus de trois niveaux : `modulesInvalidDepth`
* sous-module avec entrée globale ou action unique : `modulesInvalidSubModule`
* nom ou alias en doublon entre frères (builtin inclus au premier niveau) : `modulesDuplicateName`

À l’initialisation de `ModulesManager` (`init`, events fatals) :

* construction des index par chemin pointé (modules, alias, actions, flags de module, flags d’action)
* détection des flags en doublon et des conflits
* puis enregistrement des actions builtin `help` et `version`
* puis gel du dictionnaire.

---

## Résolution (phase module)

`resolve()` est appelé par `RuntimeManager.setModules()` :

1. **entrée globale** : si un flag global de module est actif, son module est sélectionné
2. sinon, **action unique** : si `__defaultModule__` existe, les tokens restants deviennent les arguments
3. sinon, **parsing standard** : module (et sous-modules), flags de module, action, flags d’action, arguments
4. création du draft
5. exécution du **hook de module** (event `modulesHooking`), qui peut modifier les flags du module
6. gel des facts

Les flags sont indexés pour le module et l’action **sélectionnés** uniquement : un flag d’un autre module ou d’une autre action est inconnu.

Facts produits :

* `moduleName` (chemin pointé pour un sous-module)
* `moduleOptions`
* `actionName` (`__defaultAction__` ou `__singleAction__` pour les formes implicites)
* `actionOptions`
* `args` : arguments positionnels bruts (`string[]`), jamais validés par le core (voir [NON_GOALS](../NON_GOALS.md))

---

## Runner

Le runner est appelé par l’engine après `setReady()` (voir [ENGINES](../ENGINES.md)) :

1. **erreurs de parsing** : s’il existe des avertissements du parser, le runtime s’arrête avec un event terminal d’usage:
  a) `parserUsageModule`
  b) `parserUsageAction`
  c) `parserUsage…Flag`
  d) `parserUsageSingle/Modular`
  e) `parserUsageAllModules`
  il indique la commande d’aide adaptée (`<script> help …` ou `<script> --help`)
2. récupération du hook d’action ; s’il n’existe pas, event fatal `modulesMissingActionHook`
3. `onBeforeAction`, s’il existe
4. hook d’action, avec les flags de l’action et les arguments
5. `onAfterAction`, s’il existe

Il n’y a pas de repli automatique vers `help` : une erreur de parsing arrête le runtime.

---

## Hooks

* hook de module : `onModule(path, hook)`, pendant la phase module
* hooks d’action : `onBeforeAction`, `onModuleAction(path, action, hook)`, `onAfterAction`, dans le runner
* pour un même module, le hook builtin est prioritaire sur le custom

Le contexte reçu par chaque hook est décrit dans [HOOKING](../HOOKING.md).

---

## Relations

* **ParserManager** : lit la ligne de commande (`resolveModule`, `finalizeArgsPhase`)
* **GlobalsManager** : fournit les flags globaux résolus, dont les entrées globales de modules
* **RuntimeManager** : appelle `resolve()` et range les facts
* **EnginesManager** : récupère le runner à son initialisation
* **EventsManager** : avertissements du parser et events d’usage

---

## Limitations actuelles

* le hook de module builtin est prévu mais aucun n’est enregistré
* pas de validation des arguments positionnels (choix assumé, voir [NON_GOALS](../NON_GOALS.md))
* pas de valeurs par défaut, de choix ni de contrôle de type pour les flags de module et d’action (les globals les ont)
