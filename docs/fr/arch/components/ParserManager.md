# 🧱 ParserManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`ParserManager` lit la **ligne de commande brute** et la découpe en flags globaux, module, flags de module, action, flags d’action et arguments (`lib/managers/50-ParserManager.ts`).

Il est exposé dans le contexte interne sous `ctx.parser`.

Il ne décide pas des valeurs finales : il range ce qu’il lit. `GlobalsManager` et `ModulesManager` pilotent ses phases et en tirent les valeurs. La mécanique de lecture des tokens est dans `ParserHelpers` (`lib/helpers/ParserHelpers.ts`).

---

## But

> lire la commande en un seul passage, de gauche à droite, sans retour en arrière, avec des règles de position simples.

---

## Phases

Le parser avance dans des phases fixes ; chaque méthode vérifie la phase attendue, sinon event fatal `parserInvalidPhase` :

| Phase | Méthode | Appelée par | Moment |
|---|---|---|---|
| `init` → `globalFlags` | `resolve()` | `RuntimeManager` (`_setParser`, dans `setStage`) | après l’i18n : charge `bootstrap.script.args` |
| `globalFlags` → `module` | `resolveGlobals(flagIndex)` | `GlobalsManager.resolve()` | phase globals |
| `module` → … → `done` | `resolveModule(…)` | `ModulesManager.resolve()` | phase module, mode modulaire |
| `module` → `args` → `done` | `finalizeArgsPhase()` | `ModulesManager.resolve()` | phase module, mode action unique |
| `done` | `finalize()` | `RuntimeManager.setReady()` | fige les facts, puis event `parserReady` |

Après chaque phase, le parser publie une copie de son draft (`_setResolved`) : `getContext()` lit toujours cette copie, jamais le draft.

Facts produits (`RuntimeParserFacts`) : `context` (`globals`, `module`, `moduleOptions`, `action`, `actionOptions`, `args`) et `ignored` (réservé, toujours vide).

---

## Règles de position

```shell
<script> [flags globaux] module [sous-module…] [flags de module] [action] [flags d’action] [args…]
```

* les flags sont rattachés à leur **position** : avant le module, ce sont des globals ; après le module, des flags de module ; après l’action, des flags d’action. Il n’y a aucune réaffectation
* une phase de flags s’arrête au **premier token qui n’est pas un flag**. Tout ce qui suit le premier argument est un argument, même s’il commence par `-`
* seuls les flags du module et de l’action **sélectionnés** sont connus : un flag d’un autre module ou d’une autre action est inconnu
* un container doit être suivi directement de son sous-module (voir [ModulesManager](./ModulesManager.md))
* un module à action par défaut n’a pas de flags de module ni de mot d’action : les flags qui suivent sont ceux de l’action par défaut
* le flag d’une **entrée globale** de module (`--help`, `--version`, ou un module custom) arrête les flags globaux : les tokens suivants appartiennent à ce module
* mode action unique : après les flags globaux, tous les tokens sont des arguments

### Séparateur `--`

`--` termine la phase de flags en cours (`parseFlagsPhase`) :

* dans les flags globaux : la lecture continue avec le module. `cli --verbose -- module action` lit bien `module`
* dans les flags de module ou d’action : tout ce qui suit est un argument, sans plus chercher d’action. `cli module action -- --x` donne l’argument `--x`

---

## Syntaxe des flags

Un flag et sa valeur tiennent dans **un seul token** :

* longs : `--flag`, `--flag=valeur`
* courts : `-f`, `-f=valeur`
* groupe de courts : `-abc`, `-abf=valeur`. Seul le **dernier** flag du groupe peut prendre une valeur, et un flag à saisie (`valueHint`) doit être en dernier
* `--flag valeur` n’est pas supporté : le flag à saisie `--flag` manque de valeur, et `valeur` devient le token suivant (module, action ou argument)
* chaque flag a un nom long. Les flags de module et d’action sont rangés sous leur **nom long** ; les globals sous leur **nom d’option**

Valeur stockée (`resolveFlagStoredValue`) : un flag preset (`value`) stocke sa valeur fixe ; un flag à saisie (`valueHint`) stocke la chaîne saisie. Seuls les globals la convertissent ensuite (voir [GlobalsManager](./GlobalsManager.md)).

---

## Erreurs de parsing

Le parser ne s’arrête pas sur une erreur : il émet un **warning** et continue (`lib/helpers/ParserHelpers.ts`) :

* flag inconnu : `parserUnknownGlobalFlag`, `parserUnknownModuleFlag`, `parserUnknownActionFlag`
* valeur manquante ou inattendue : `parserMissingFlagValue`, `parserUnexpectedFlagValue`
* groupe de flags courts invalide : `parserInvalidShortGroup`
* flag passé deux fois : `parserDuplicateFlag`
* module, sous-module ou action manquant ou inconnu : `parserMissingModule`, `parserMissingSubModule`, `parserMissingAction`, `parserUnknownModule`, `parserUnknownSubModule`, `parserUnknownAction`

Le **runner** relit ces warnings avant l’action et arrête alors le runtime avec un event terminal d’usage, sans repli vers `help` (voir [ModulesManager](./ModulesManager.md)).

---

## Relations

* **BootstrapManager** : fournit les tokens bruts (`bootstrap.script.args`)
* **GlobalsManager** : fournit l’index des flags globaux et lit `context.globals`
* **ModulesManager** : fournit les index de modules, d’actions et de flags du module et de l’action sélectionnés, et lit le reste du contexte
* **RuntimeManager** : ouvre et ferme le cycle du parser (`resolve`, `finalize`)
* **EventsManager** : warnings de parsing

---

## Limitations actuelles

* pas de flag sur deux tokens (`--flag valeur`) : choix assumé, pour un parsing en un passage sans ambiguïté
* les arguments positionnels restent bruts (`string[]`) : aucune validation (voir [NON_GOALS](../NON_GOALS.md))
* les erreurs de parsing sont des warnings relus par le runner : le hook de module s’exécute donc **avant** l’arrêt d’usage
* les globals sont lus à plat, par nom d’option : le groupe est organisationnel, pas un espace de noms (voir [GlobalsManager](./GlobalsManager.md))
* `ignored` est réservé et n’est jamais rempli
