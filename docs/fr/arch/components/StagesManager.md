# 🧱 StagesManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`StagesManager` résout le **stage actif** : son fichier d’environnement, son dossier de locales et la valeur de ses options (`lib/managers/30-StagesManager.ts`).

Il est exposé dans le contexte interne sous `ctx.stages`.

Il :

* indexe les variables d’environnement des stages à l’initialisation
* résout le stage actif pendant la phase stage, appelé par `RuntimeManager.setStage()`
* exécute le hook de stage
* produit les facts du stage (`RuntimeStageFacts`)

---

## But

> donner au runtime une première configuration figée, choisie par le contexte d’exécution (développement, production, sandbox…), avant les globals et les modules.

Un stage porte une configuration persistante : un fichier d’environnement et des options. La langue de l’i18n est l’une de ces options (`lang`).

---

## Déclaration

Les stages sont déclarés dans l’option `stages` de `CLI.init()` et fusionnés avec le stage builtin par `buildStages()` (`lib/builders/StagesBuilder.ts`).

Le stage builtin s’appelle `default` (`lib/data/20-StagesBuiltins.ts`) :

| Propriété | Valeur |
|---|---|
| `file` | `.env` |
| `localesDir` | `locales/` |
| `options.lang` | env `NODE_CLI_LANG`, défaut `"en"` |

Chaque option de stage déclare une variable d’environnement (`env`, obligatoire) et une valeur par défaut (`default`) (`Option`, `lib/types/00-CLIBase.ts`).

Règles de déclaration (CoreError, à la construction) :

* étendre le stage `default` : on peut seulement **ajouter** des options. Redéclarer `file` donne `stagesDuplicateFile`, redéclarer une option builtin donne `stagesDuplicateProp`
* un stage custom doit déclarer un `file` (`stagesMissingFile`) et une option `lang` dont `env` vaut `NODE_CLI_LANG` (`stagesMissingLang`)
* la valeur par défaut d’une option doit être une chaîne, un nombre ou un booléen (`stagesInvalidDefault`)

À l’initialisation du manager (`init`, event fatal) : deux options d’un même stage ne peuvent pas partager une variable d’environnement (`stageDuplicateEnv`). Le dictionnaire est ensuite figé.

---

## Sélection du stage actif

Le stage actif est lu dans `process.env._NODE_CLI_STAGE`, directement par `StagesManager.resolve()`. Cette variable n’est pas dans `bootstrap.envs` (voir [BootstrapManager](./BootstrapManager.md)).

C’est un **choix de sécurité** (gardien) : un CLI transpilé fige cette lecture sur un stage précis (par exemple `release`), et l’environnement de l’utilisateur ne peut plus en injecter un autre.

* absente, vide, ou égale au setting `defaultStageName` : stage `default`
* sinon : le stage de ce nom (`default` compris) ; s’il n’existe pas, event error `stageMissing` (erreur d’utilisation)

`defaultStageName` ne renomme pas le stage builtin : il change le nom qui sélectionne `default` et le nom affiché (`getDisplayStageName`, `lib/helpers/CoreHelpers.ts`).

---

## Ordre de résolution des valeurs

Pour chaque option du stage actif (`_resolveOptionValue`) :

> `default` < fichier du stage < variable d’environnement

* `default` : la valeur déclarée, éventuellement remplacée par `setBuiltinStageDefaults()` pour le stage `default`
* **fichier du stage** : une valeur qui ne se convertit pas au type du défaut est **ignorée** avec un warning (`stageOptionInvalidFileType`). Le fichier est un état persistant : l’application doit pouvoir démarrer pour le réparer
* **variable d’environnement** (`process.env`) : une valeur invalide est fatale (`stageOptionInvalidType`), car elle vient de l’invocation courante

La conversion suit le type du défaut (`castEnvValue`, `lib/helpers/CoreHelpers.ts`) : les chaînes sont gardées telles quelles, les booléens et les nombres sont convertis.

Fichier du stage (`loadEnvFile`, `lib/helpers/CoreHelpers.ts`) :

* format `CLE=valeur` simple : lignes vides et commentaires `#` ignorés, pas de fonctionnalités dotenv avancées
* chemin résolu par `paths.resolve` en mode strict (alias `~`, variables `${VAR}`, voir [ToolsService](./ToolsService.md)) :
une variable inconnue dans le chemin lève une `Error` brute, hors des deux régimes d’erreur. **Trou à corriger**, voir « À faire »
* fichier absent : aucune valeur, sans erreur ni warning

---

## Résolution (phase stage)

`resolve()` (`lib/managers/30-StagesManager.ts`) :

1. sélection du stage actif
2. copie de sa déclaration
3. pour le stage `default` : application de `setBuiltinStageDefaults()` (fichier, dossier de locales, valeurs par défaut des options)
4. chargement du fichier du stage et résolution des options
5. création du draft (`name`, `file`, `localesDir`, `options`)
6. event `stageHooking`
7. validation interne : si `lang` est défini, ce doit être une chaîne (event fatal `stageMissingLang`)
8. hook de stage, s’il existe
9. gel des facts, effacement du draft

`RuntimeManager.setStage()` encadre cette résolution avec `stageInit` et `stageReady`, puis enchaîne l’i18n et l’initialisation du parser (voir [RuntimeManager](./RuntimeManager.md)).

Facts produits : `name`, `file`, `localesDir` (s’il est déclaré), `options`.

---

## Hooks

* `onBuiltinStage("default", hook)` ou `onCustomStage(stage, hook)` ; pour un même nom, le hook builtin est choisi en priorité
* le hook reçoit `options` : le **draft** du stage, passé par référence. Une modification est gardée dans les facts. Exemple : changer `options.lang` change la langue de l’i18n
* outils : `signal.*`, `events.get`, `paths.resolve`. Pas de messages : l’i18n n’est pas encore résolue
* la validation de `lang` (étape 7) est faite **avant** le hook : une valeur posée par le hook n’est pas revalidée

Le contexte complet est décrit dans [HOOKING](../HOOKING.md).

---

## Relations

* **RuntimeManager** : appelle `resolve()` et range les facts
* **I18nManager** : lit `options.lang` et `localesDir` du stage résolu
* **GlobalsManager** : relit le fichier du stage pour ses propres valeurs, et refuse une variable d’environnement partagée avec le stage actif (`globalsConflictEnv`)
* **EventsManager** : events de la phase stage

---

## Limitations actuelles

* le hook peut changer `lang` après sa validation (étape 7) : la valeur posée par le hook n’est pas revalidée

---

## À faire

* 🔴 **à corriger absolument** : `paths.resolve` en mode strict lève une `Error` brute (`resolvePathEnvVars`, `lib/helpers/CoreHelpers.ts`).
C’est un reliquat : elle doit lever une `CoreError` ou une `CoreEventError` selon le régime d’erreur du moment (voir [DESIGN_PRINCIPLES](../../design/DESIGN_PRINCIPLES.md))
* **contrôler à l’initialisation** qu’aucun stage custom ne porte le nom donné au stage par défaut (`defaultStageName`, par exemple `dev`) :
aujourd’hui un tel stage n’est jamais sélectionnable et rien ne le signale (warning en tête de `30-StagesManager.ts`)
* **supprimer complètement la notion de répertoire de travail** (`workingDir`, constante `WORKING_DIR_ENV`, code commenté dans `_coreStageHook` ; l’event `stageMissingWorkingDir` est déjà supprimé) :
elle vient de l’ancien modèle et n’existe plus
* **ajouter des traces de debug** sur la résolution des options (source retenue pour chaque valeur), TODO déjà présent dans le code
