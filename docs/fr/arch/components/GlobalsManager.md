# 🧱 GlobalsManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`GlobalsManager` résout les **options globales** : des valeurs transverses à toute la commande, lues dans le fichier du stage, l’environnement et les flags placés avant le module (`lib/managers/60-GlobalsManager.ts`).

Il est exposé dans le contexte interne sous `ctx.globals`.

Il :

* valide et indexe les globals à l’initialisation (variables d’environnement, flags, valeurs autorisées)
* résout leurs valeurs pendant la phase globals, appelé par `RuntimeManager.setGlobals()`
* exécute le hook globals
* produit les facts des globals (`RuntimeGlobalsFacts`)

---

## But

> donner à toute la commande des options transverses (verbosité, format de sortie, profil…), avec une seule règle de priorité, avant de choisir le module.

---

## Déclaration

Les globals sont déclarés par **groupes** dans l’option `globals` de `CLI.init()`, puis fusionnés par `buildGlobals()` (`lib/builders/GlobalsBuilder.ts`) :

| Groupe | Contenu |
|---|---|
| groupes custom | les globals du développeur |
| `core` (réservé) | les globals builtin et les entrées globales des modules builtin (`help`, `version`) |
| `actions` (réservé) | les entrées globales des modules custom (voir [ModulesManager](./ModulesManager.md)) |

Une option globale (`GlobalOption`, `lib/types/00-CLIBase.ts`) déclare :

* `env` : sa variable d’environnement
* `default` : sa valeur par défaut, qui fixe son type (chaîne, nombre ou booléen)
* `cli` (optionnel) : un ou plusieurs flags. Tous les flags d’une option écrivent la même valeur

Deux formes de flag, à ne pas confondre :

| Forme | Propriété déclarée | Sur la ligne de commande | Valeur obtenue | `choices` |
|---|---|---|---|---|
| **flag preset** | `value` : la valeur fixe que le flag pose | `--verbose` | toujours `value` (ici `true`) | interdit |
| **flag à saisie** | `valueHint` : un texte d’aide (`"FORMAT"`), jamais une valeur | `--format=json` | ce que l’utilisateur saisit | optionnel, ferme la liste des saisies acceptées |

Piège de vocabulaire : dans le code, `value` est la valeur **fixe** d’un flag preset, alors que le type `CLIFlagWithValue` et les commentaires « value flags » désignent les flags **à saisie** (`valueHint`) (`lib/types/00-CLIBase.ts`).
Cette doc dit toujours « preset » et « à saisie ».

Règles de déclaration (CoreError, à la construction) :

* un groupe custom ne peut pas s’appeler `core` ou `actions` (`globalsReservedNamespace`)
* un global custom doit déclarer `env` (`globalsMissingEnv`) et un `default` chaîne, nombre ou booléen (`globalsInvalidDefault`)
* une entrée globale de module doit déclarer un flag (`modulesMissingGlobalCli`) et aucune variable d’environnement (`modulesUnexpectedGlobalEnv`)

---

## Valeurs autorisées

Chaque option a un ensemble de valeurs **ouvert** ou **fermé** (`_resolveAllowedValues`) :

* pas de flag : ouvert, toute valeur convertible au type du défaut est acceptée
* flags preset uniquement : fermé, `default` plus les `value` des presets
* avec des flags à saisie : fermé seulement si **chaque** flag à saisie déclare `choices`. L’ensemble est alors `default`, les valeurs des presets et les `choices`. Sinon : ouvert

Un ensemble fermé s’applique à toutes les sources : fichier, environnement et CLI.

Erreurs de déclaration détectées à l’initialisation (events fatals) :

* `choices` sur un flag preset, ou un choix d’un autre type que `default` : `globalsInvalidChoices`
* une valeur de preset d’un autre type que `default` : `globalsInvalidPreset`

---

## Validation à l’initialisation

`init()` construit les index puis fige le dictionnaire (events fatals) :

* une variable d’environnement ne sert qu’à une seule option globale (`globalsDuplicateEnv`). Les entrées globales de modules n’ont pas de variable et ne sont pas indexées
* un nom de flag (long, court ou alias) ne sert qu’une fois (`globalsDuplicateFlag`)
* calcul des valeurs autorisées (voir plus haut)

---

## Ordre de résolution des valeurs

Pour chaque option (`_resolveGlobalsValues`) :

> `default` < fichier du stage < variable d’environnement < flag CLI

| Source | Lue dans | Valeur invalide |
|---|---|---|
| fichier du stage | le fichier du stage actif (`loadEnvFile`) | **ignorée** avec un warning (`globalsInvalidFileType`, `globalsInvalidFileValue`) : l’application doit pouvoir démarrer pour réparer son fichier |
| variable d’environnement | `bootstrap.envs` | arrêt du runtime (`globalsInvalidType`, `globalsInvalidValue`) |
| flag CLI | le contexte du parser | arrêt du runtime (`globalsInvalidValue`, ou `globalsInvalidType` pour une valeur non convertible) |

Conversion : les valeurs sont converties au type du défaut (`castEnvValue`, `lib/helpers/CoreHelpers.ts`).
Une valeur CLI saisie par l’utilisateur n’est convertie que pour une option booléenne ou numérique ; pour une option chaîne, elle est gardée telle quelle.

---

## Résolution (phase globals)

`resolve()` :

1. refus d’une variable d’environnement partagée avec le stage actif (event fatal `globalsConflictEnv`)
2. chargement du fichier du stage et des variables de `bootstrap.envs`
3. parsing des flags globaux par `ParserManager.resolveGlobals()`
4. résolution des valeurs, création du draft
5. event `globalsHooking`
6. hook globals, s’il existe
7. gel des facts, effacement du draft

`RuntimeManager.setGlobals()` encadre cette résolution avec `globalsInit` et `globalsReady`.

Facts produits : les valeurs groupées par groupe, `{ groupe: { option: valeur } }`. Une entrée globale de module vaut `true` quand son flag est passé.

Sur la ligne de commande, les flags globaux se placent **avant** le module : `<script> [globals] module …`.
Le parsing des globals s’arrête au premier token qui n’est pas un flag, à `--`, ou juste après le flag d’une entrée globale de module (voir [ParserManager](./ParserManager.md)).

---

## Hooks

* `onGlobals(hook)` : un seul hook globals
* le hook reçoit `options` : le **draft** des globals, passé par référence. Une modification est gardée dans les facts
* outils : la surface la plus complète avant les modules, messages compris, car l’i18n est déjà résolue : `signal.*`, `message.*`, `events.get`, `outputs.*`, `paths.resolve`, `i18n.*`, `console.*` (`globalsContext`, `lib/services/ToolsService.ts`)
* c’est le point naturel pour brancher un listener de sortie selon un global (format, verbosité)

Le contexte complet est décrit dans [HOOKING](../HOOKING.md).

---

## Relations

* **StagesManager** : fournit le stage actif, son fichier et ses variables d’environnement (pour le contrôle de conflit)
* **ParserManager** : lit les flags globaux à partir de l’index des flags
* **ModulesManager** : lit les entrées globales de modules dans les facts pour sélectionner un module
* **RuntimeManager** : appelle `resolve()` et range les facts

---

## Limitations actuelles

* les flags de module et d’action n’ont pas d’ensemble de valeurs ni de conversion de type : seuls les globals en ont (voir [ModulesManager](./ModulesManager.md))

---

## Groupes et noms d’option

Un groupe est **purement organisationnel** :

* il range les options dans la déclaration et dans les facts (`{ groupe: { option: valeur } }`), mais ce n’est pas un espace de noms.
* Sur la ligne de commande, les globals n’ont qu’un seul scope : le parser les lit à plat, par nom d’option (`applyFlag`, `lib/helpers/ParserHelpers.ts`).
* Un nom d’option est donc unique parmi **tous** les globals, quel que soit le groupe.
* Un même nom d’option déclaré deux fois **dans un même groupe** n’est pas un trou de Core mais une limite du langage :
  * un objet JavaScript ne garde qu’une clé, la dernière déclarée, avant même que Core ne lise la déclaration.
  * Seul TypeScript le signale (erreur TS1117, « An object literal cannot have multiple properties with the same name »).
  * Core ne peut pas le détecter.

---

## À faire

* **contrôler à l’initialisation** qu’un même nom d’option n’existe pas dans deux groupes. Aujourd’hui aucun contrôle ne l’interdit :
  * ni au build : `buildGlobals` (`lib/builders/GlobalsBuilder.ts`) fusionne les déclarations sans regarder les noms d’option ;
  * ni à l’indexation : `_resolveIndexes` (`lib/managers/60-GlobalsManager.ts`) refuse seulement une variable d’environnement en double (`globalsDuplicateEnv`) et un flag CLI en double (`globalsDuplicateFlag`), pas un nom d’option.
  * Le conflit n’apparaît qu’à l’exécution, quand les deux flags sont passés : le parser range les globals à plat par nom d’option (`resolveGlobals`, `lib/managers/50-ParserManager.ts`).
  Le second flag lève l’event `parserDuplicateFlag`, de niveau **warning** (`lib/data/events/ParserEvents.ts`), et sa valeur est ignorée (`applyFlag`, `lib/helpers/ParserHelpers.ts`).
* idée non tranchée, rien à faire : une forme de flag global **sans persistance** (préférence d’exécution à la demande). `env` reste obligatoire sur les globals custom, car c’est lui qui rend un global persistant
