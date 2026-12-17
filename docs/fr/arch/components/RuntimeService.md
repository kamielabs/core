# 🧱 RuntimeService

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`RuntimeService` construit la **vue du runtime** transmise à chaque hook (`lib/services/RuntimeService.ts`).

Il est exposé dans le contexte interne sous `ctx.services.runtime`.

Il n’a aucun état : chaque appel construit une nouvelle vue à partir des managers.

Il n’orchestre rien : l’orchestration du runtime appartient à `RuntimeManager` (voir [RuntimeManager](./RuntimeManager.md)).

---

## But

> donner à chaque hook exactement ce qu’il doit voir du runtime, au moment où il s’exécute.

---

## Les vues

| Méthode | Utilisée par | Facts figés | Draft mutable | `app` |
|---|---|---|---|---|
| `stageContext()` | hook de stage (`StagesManager`) | bootstrap | stage | ✓ |
| `globalsContext()` | hook globals (`GlobalsManager`) | bootstrap, stage | globals | ✓ |
| `moduleContext()` | hook de module (`ModulesManager`) | bootstrap, stage, globals | module | ✓ |
| `actionContext()` | hooks before action, action et after action (runner de `ModulesManager`) | runtime complet | – | ✓ |

Ce sont les managers qui appellent `RuntimeService`, au moment d’exécuter leur hook (`lib/managers/30-StagesManager.ts`, `lib/managers/60-GlobalsManager.ts`, `lib/managers/70-ModulesManager.ts`).

---

## Ce qui est figé, ce qui ne l’est pas

* **le conteneur de la vue** est figé en surface (`Object.freeze`) : ses propriétés ne peuvent pas être remplacées
* **les facts des phases terminées** sont figés en profondeur par leur manager
* **le draft de la phase en cours** est le draft du manager lui-même, transmis par référence : le hook peut le modifier, et ses modifications deviennent les facts de la phase
* **`app`** n’est jamais figé

---

## Pourquoi c’est un service

`RuntimeService` ne construit ni ne garantit le runtime : il expose, pour les hooks, ce que les managers ont déjà construit.

---

## Relations

* **Managers de phase** : il lit leur draft (`getDraft()`) ou leurs facts (`getResolved()`)
* **RuntimeManager** : il lit le runtime complet (`getResolved()`) et `app` (`getApp()`)
* **ToolsService** et **SnapshotService** : construisent les autres parties du contexte des hooks (`tools`, `snapshot`)

Voir [HOOKING](../HOOKING.md) pour le contexte complet reçu par chaque hook.
