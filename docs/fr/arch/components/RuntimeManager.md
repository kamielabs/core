# 🧱 RuntimeManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`RuntimeManager` orchestre la construction du runtime (`lib/managers/80-RuntimeManager.ts`).

Il est exposé dans le contexte interne sous `ctx.runtime`.

Il :

* impose l’ordre des phases (machine d’état)
* appelle la résolution de chaque manager, dans l’ordre
* émet les events de début et de fin de chaque phase
* assemble les facts figés de chaque phase, puis fige le runtime complet
* détient l’état applicatif `app`

Il ne contient aucune logique métier : chaque phase est résolue par son manager.

---

## But

> garantir qu’un runtime est construit dans un ordre unique, une seule fois, et figé à la fin.

---

## Pourquoi c’est un manager

`RuntimeManager` construit et garantit le runtime : il porte un état (la machine d’état, le draft, les facts résolus) et participe au cycle de vie.

C’est ce qui le distingue de `RuntimeService`, qui ne fait que construire des vues pour les hooks (voir [RuntimeService](./RuntimeService.md)).

---

## Méthodes de phase

Les méthodes de phase sont appelées par l’engine (voir [ENGINES](../ENGINES.md)) :

| Méthode | Manager(s) résolu(s) | Events émis | État atteint |
|---|---|---|---|
| `setInit()` | – | `runtimeInit` | `init` (état initial) |
| `setBootstrap()` | `BootstrapManager` | `bootstrapInit`, `bootstrapReady` | `bootstrap` |
| `setStage()` | `StagesManager`, puis `I18nManager`, puis initialisation de `ParserManager` | `stageInit`, `i18nInit`, `i18nReady`, `parserInit`, `stageReady` | `stage`, puis `i18n` |
| `setGlobals()` | `GlobalsManager` | `globalsInit`, `globalsReady` | `globals` |
| `setModules()` | `ModulesManager` | `modulesInit`, `modulesReady` | `module` |
| `setReady()` | finalisation de `ParserManager` | `parserReady`, `runtimeReady` | `ready` |

Les phases i18n et parser n’ont pas de méthode publique : elles sont déclenchées à l’intérieur de `setStage()` (`_setI18n`, `_setParser`).

---

## Machine d’état

```text
init → bootstrap → stage → i18n → globals → module → ready
```

* les transitions autorisées sont déclarées dans `_runtimeTransitions`
* chaque état n’autorise qu’un seul état suivant ; `ready` n’en autorise aucun
* une transition non autorisée émet l’event fatal `runtimeInvalidTransition` (détails : état courant, état demandé)

Lecture de l’état :

* `getState()` : libellé de l’état courant
* `isState(label)` : vérifie l’état courant

---

## Draft et facts

`RuntimeManager` possède son propre draft (`RuntimeFullDraft`).

À la fin de chaque phase, il y range les **facts figés** du manager de la phase (`getResolved()`), jamais son draft :

| Phase | Facts rangés |
|---|---|
| bootstrap | `bootstrap` |
| stage | `stage` |
| i18n | `i18n` |
| globals | `globals` |
| module | `module` |
| ready | `parser` |

À `setReady()` :

1. le parser est finalisé, puis ses facts sont rangés
2. `_completeDraft()` vérifie que les six facts sont présents ; sinon, event fatal `runtimeMissingResolved`
3. l’état passe à `ready`
4. les facts sont copiés puis figés en profondeur (`deepClone`, `deepFreeze`) ; une seconde finalisation émet l’event fatal `runtimeAlreadyResolved`
5. le draft est supprimé
6. l’event `runtimeReady` est émis

Accès :

* `getDraft()` : draft en cours ; event fatal `runtimeMissingDraft` après sa suppression
* `getResolved()` : runtime complet figé ; event fatal `runtimeMissingResolved` avant `setReady()`
* `isResolved()` : indique si le runtime est figé

---

## État applicatif `app`

`app` est fourni à `CLI.init()` (option `app`, `{}` par défaut, `CLI.ts`) et conservé par `RuntimeManager` (`getApp()`).

Il appartient à l’application :

* il est transmis à tous les hooks via leur vue `runtime`
* le core ne le fige jamais et ne le lit pas

---

## Relations

* **Engines** : appellent ses méthodes de phase, dans l’ordre
* **Managers de phase** : il appelle leur `resolve()` et lit leur `getResolved()`
* **EventsManager** : il émet les events de phase
* **RuntimeService** : lit `getResolved()` et `getApp()` pour construire les vues des hooks

---

## Limitations actuelles

* `init()` est vide
* `setInit()` ne change pas d’état : l’état `init` est l’état de départ
