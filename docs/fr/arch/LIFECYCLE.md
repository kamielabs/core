# Cycle de vie du Core

Ce document décrit le cycle de vie complet d’une instance du core, de sa construction jusqu’à l’exécution de l’action.

Les chemins de code cités sont relatifs à `projects/core/ts/`.

---

## Les trois temps

```mermaid
flowchart LR

A["CLI.init()<br/>construction"]
B["cli.hooks()<br/>enregistrement des hooks"]
C["cli.run()<br/>exécution"]

A --> B
B --> C
```

L’utilisation du core suit toujours trois temps, dans cet ordre :

* **Construction** : `CLI.init()` exécute les builders puis assemble le core, de façon synchrone (`CLI.ts`)
* **Enregistrement des hooks** : `cli.hooks()` retourne l’API développeur qui permet d’enregistrer les hooks (`lib/api/ApiService.ts`, voir [HOOKING](./HOOKING.md))
* **Exécution** : `cli.run()` initialise les composants, déroule les phases du runtime via l’engine, puis exécute l’action (`CLI.ts`)

Les hooks sont enregistrés au deuxième temps, mais exécutés pendant le troisième, chacun dans sa phase.

Une seule instance est autorisée par module CLI chargé : un second appel à `CLI.init()` lève la CoreError `instanceDuplicated` (`CLI.ts`).

---

## 1. Construction : `CLI.init()`

```mermaid
flowchart TD

A["CLI.init(options)"]

subgraph Builders
B1[buildTexts]
B2[buildEvents]
B3[buildChannels]
B4[buildStages]
B5[buildGlobals]
B6[buildModules]
end

subgraph Constructeur
C1[settings]
C2[providers]
C3[helpers]
C4[ChannelsManager]
C5[EventsManager]
C6["APIs, RuntimeManager, services,<br/>managers, EnginesManager"]
end

D[Instance CLI]

A --> B1 & B2 & B3 & B4 & B5 & B6
B1 & B2 & B3 & B4 & B5 & B6 --> C1
C1 --> C2 --> C3 --> C4 --> C5 --> C6 --> D
```

### Builders

Les builders fusionnent les déclarations builtin et custom, puis les valident (`CLI.ts`, `lib/builders/`) :

* textes, events, channels, stages, globals, modules
* les erreurs de déclaration sont des **CoreError** : le système d’events n’est pas encore utilisable

### Constructeur

Le constructeur assemble le contexte interne de façon **synchrone** (`CLI.ts`) :

1. application des settings
2. création des providers (fs, id, datetime, process)
3. création des helpers
4. création de `ChannelsManager`
5. création de `EventsManager`, qui s’initialise immédiatement dans son propre constructeur (`lib/managers/01-EventsManager.ts`)
6. instanciation des APIs (`CoreConsoleService`, `ApiService`), de `RuntimeManager`, des services (runtime, tools, snapshot), des managers, puis de `EnginesManager`

À ce stade, les composants sont **construits, pas initialisés**.

`CLI.init()` ne lance aucune initialisation asynchrone.

---

## 2. Enregistrement des hooks : `cli.hooks()`

`cli.hooks()` retourne l’`ApiService` (`CLI.ts`, `lib/api/ApiService.ts`).

Les hooks sont seulement enregistrés auprès des managers concernés : aucun n’est exécuté à ce moment.

Le détail des hooks est décrit dans [HOOKING](./HOOKING.md).

---

## 3. Exécution : `cli.run()`

`cli.run()` enchaîne deux étapes (`CLI.ts`) :

1. l’initialisation asynchrone des composants (`_initContext`)
2. l’exécution du runtime par l’engine sélectionné (`EnginesManager.run()`)

### Initialisation des composants

Ordre d’appel des `init()` (`CLI.ts`) :

1. APIs et services : `CoreConsoleService`, `RuntimeManager`, `ToolsService`, `SnapshotService`, `ApiService`
2. managers : Meta, Bootstrap, Stages, I18n, Parser, Globals, Modules
3. `EnginesManager` en dernier : il récupère le runner de `ModulesManager` et instancie l’engine choisi (`lib/managers/99-EnginesManager.ts`)

C’est ici que les managers valident leurs déclarations, construisent leurs index et figent leurs dictionnaires (par exemple `ModulesManager.init`, `lib/managers/70-ModulesManager.ts`).

`ChannelsManager` n’a pas d’initialisation : il est utilisable dès sa construction.

### Phases du runtime

Les phases sont pilotées par `RuntimeManager` (`lib/managers/80-RuntimeManager.ts`), appelé par l’engine (voir [ENGINES](./ENGINES.md)).

```mermaid
flowchart LR

A[setInit]
B[setBootstrap]
C[setStage]
D[setGlobals]
E[setModules]
F[setReady]
G[runner]

A --> B --> C --> D --> E --> F --> G
```

| Méthode | Ce qu’elle fait | Events émis |
|---|---|---|
| `setInit()` | démarre le runtime | `runtimeInit` |
| `setBootstrap()` | résout `BootstrapManager` (process, script, cwd, variables d’environnement) | `bootstrapInit`, `bootstrapReady` |
| `setStage()` | résout `StagesManager` (stage actif, fichier d’environnement, options, hook de stage), puis **i18n**, puis initialise le **parser** | `stageInit`, `i18nInit`, `i18nReady`, `parserInit`, `stageReady` |
| `setGlobals()` | résout `GlobalsManager` (parsing des flags globaux, valeurs, hook globals) | `globalsInit`, `globalsReady` |
| `setModules()` | résout `ModulesManager` (module, action, flags, arguments, hook de module) | `modulesInit`, `modulesReady` |
| `setReady()` | finalise le parser, vérifie que tous les facts sont présents, fige le runtime complet | `parserReady`, `runtimeReady` |

Après `setReady()`, l’engine appelle le **runner** fourni par `ModulesManager`, qui exécute les hooks d’action (voir [HOOKING](./HOOKING.md)).

### Machine d’état

`RuntimeManager` impose l’ordre des états (`lib/managers/80-RuntimeManager.ts`) :

```text
init → bootstrap → stage → i18n → globals → module → ready
```

* toute transition hors de cet ordre émet l’event fatal `runtimeInvalidTransition`
* `i18n` est un état à part entière, atteint à l’intérieur de `setStage()`
* le parser n’est pas un état : il est initialisé dans `setStage()`, avance pendant les phases globals et module, puis est finalisé dans `setReady()`

### Construction progressive du runtime

À chaque phase :

1. le manager de la phase construit un **draft mutable**, exposé au hook de cette phase
2. à la fin de la phase, le manager fige ses facts (`deepClone` puis `deepFreeze`)
3. `RuntimeManager` reçoit ces facts figés dans son propre draft

À `setReady()`, `RuntimeManager` vérifie la présence des six facts (bootstrap, stage, i18n, globals, module, parser), fige le runtime complet, puis supprime son draft.

L’état applicatif `app`, fourni à `CLI.init()`, n’est jamais figé par le core.

---

## Disponibilité des erreurs et des events

| Moment | Ce qui est disponible |
|---|---|
| Builders et constructeur (`CLI.init()`) | **CoreError** uniquement : le système d’events ne peut pas être utilisé dans une construction synchrone |
| À partir de `cli.run()` | **signals** (pas besoin d’i18n) |
| Après la résolution d’i18n, dans `setStage()` | **messages** (i18n requis) |

Conséquences :

* le **hook de stage** s’exécute avant i18n : il ne dispose que des signals (`lib/services/ToolsService.ts`)
* les hooks suivants (globals, module, action) disposent des signals et des messages
* émettre un message avant la résolution d’i18n provoque l’event fatal `i18nMissingResolved` (`lib/managers/40-I18nManager.ts`)

---

## Terminaison

Il n’existe pas de listener de terminaison.

Un event terminal (niveau `error` ou `fatal`) suit toujours le même chemin (`lib/managers/01-EventsManager.ts`, `CLI.ts`) :

1. `throw()`, `signalThrow()` ou `messageThrow()` lève une `CoreEventError`
2. l’erreur remonte jusqu’à `cli.run()`
3. `cli.run()` émet l’event (dispatch vers les channels)
4. le process se termine avec le code de sortie 1

Si l’émission de l’event terminal échoue elle-même, le core lève la CoreError `terminalEventDispatchFailed`.

Les events de niveau `error` ou `fatal` ne peuvent être émis que par ces méthodes : `emit()` et `warn()` sont limités aux niveaux trace à warning.

Un event terminal ne participe jamais au flow d’un engine.

---

## Évolutions futures

* **`cliCreator()`** : une couche de plus haut niveau, au-dessus de `CLI.init()`, est envisagée pour construire la configuration côté développeur. Elle n’existe pas aujourd’hui (`CLI.ts`).
