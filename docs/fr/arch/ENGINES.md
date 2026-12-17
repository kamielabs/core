# ⚙️ Engines

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

Un engine définit **comment** les phases du runtime sont enchaînées.

Il ne construit pas le runtime lui-même : il appelle les méthodes de phase de `RuntimeManager` (`setInit()`, `setBootstrap()`, …), puis exécute le **runner** final.

Leur rôle se limite à :

* appeler les phases dans le bon ordre
* exécuter le runner une fois le runtime prêt

---

## But

Les engines permettent de choisir une **stratégie d’exécution** du runtime :

* procédurale (`StandardEngine`)
* pilotée par les events (`FedEngine`)

> séparer l’enchaînement des phases de leur contenu.

Quelle que soit la stratégie, les phases, leur ordre et le runtime produit sont identiques.

---

## EnginesManager (sélecteur)

`EnginesManager` est le composant qui sélectionne et lance l’engine (`lib/managers/99-EnginesManager.ts`). Il est exposé dans le contexte interne sous `ctx.engine`.

À son initialisation (dernière de `_initContext`, `CLI.ts`), il :

* récupère le runner de `ModulesManager` (event fatal `engineUnknownRunner` s’il est absent)
* lit le setting `engine` et cherche l’engine dans le registre builtin `BUILTIN_ENGINES` (`lib/data/50-EnginesBuiltins.ts`) ; un nom inconnu émet l’event fatal `engineUnknown`
* instancie l’engine avec le contexte et le runner

`EnginesManager.run()` délègue ensuite l’exécution à l’engine instancié.

Il ne contient aucune logique d’enchaînement des phases.

---

## Sélection de l’engine

L’engine se choisit par le setting `engine` passé à `CLI.init()` (`lib/types/80-CLITypes.ts`) :

```ts
CLI.init({
  settings: { engine: 'std' } // 'std' | 'fed'
});
```

| Nom | Engine |
|---|---|
| `std` | `StandardEngine` (défaut) |
| `fed` | `FedEngine` |

---

## StandardEngine

`StandardEngine` enchaîne les phases de façon procédurale (`lib/engines/StandardEngine.ts`) :

```ts
await ctx.runtime.setInit();
await ctx.runtime.setBootstrap();
await ctx.runtime.setStage();
await ctx.runtime.setGlobals();
await ctx.runtime.setModules();
await ctx.runtime.setReady();
await runner();
```

Caractéristiques :

* simple, lisible, prévisible
* aucun listener de flow

---

## FedEngine (Full Event-Driven)

`FedEngine` enchaîne les phases par les events (`lib/engines/FedEngine.ts`).

Avant de démarrer, il enregistre des **flow listeners** auprès de `EventsManager`. Chaque listener lance la phase suivante quand l’event de fin de la phase précédente est émis :

| Event émis | Phase lancée |
|---|---|
| `runtimeInit` | `setBootstrap()` |
| `bootstrapReady` | `setStage()` |
| `stageReady` | `setGlobals()` |
| `globalsReady` | `setModules()` |
| `modulesReady` | `setReady()` |
| `runtimeReady` | runner |

Il appelle ensuite seulement `setInit()` : tout le reste découle des events.

### Rôle du flag `trigger`

Un event ne déclenche les flow listeners que si les trois conditions sont réunies (`lib/managers/01-EventsManager.ts`) :

* l’engine actif est `fed`
* l’event est déclaré avec `trigger: true`
* l’event n’est pas terminal (`error` ou `fatal`)

Les six events du tableau ci-dessus sont déclarés avec `trigger: true` (`lib/data/events/`).

---

## Runner

Le runner est fourni par `ModulesManager` (`lib/managers/70-ModulesManager.ts`).

Il :

1. vérifie les avertissements du parser ; s’il y en a, il arrête le runtime avec un event terminal d’usage (`parserUsage*`) qui indique la commande d’aide
2. récupère le hook de l’action résolue (event fatal `modulesMissingActionHook` s’il est absent)
3. exécute le hook `onBeforeAction`, s’il existe
4. exécute le hook d’action
5. exécute le hook `onAfterAction`, s’il existe

Les engines ne connaissent pas ce contenu : ils se contentent d’appeler le runner.

---

## Contrat des engines

Un engine doit :

* appeler les méthodes de phase de `RuntimeManager`, dans l’ordre
* ne jamais construire ou modifier le runtime lui-même
* exécuter le runner uniquement après `setReady()`

`RuntimeManager` reste le garant de l’ordre : toute transition invalide émet l’event fatal `runtimeInvalidTransition` (`lib/managers/80-RuntimeManager.ts`).

---

## Limitations actuelles

* seulement deux engines, builtin
* pas d’enregistrement d’engine custom
* les engines reçoivent le contexte interne complet, alors qu’ils n’ont besoin que des méthodes de phase et du runner (`lib/managers/99-EnginesManager.ts`)

---

## Évolutions futures

* support d’engines custom
* surface réduite pour les engines (méthodes de phase et runner uniquement)
* outils de debug pour le flow event-driven
* intégration avec le futur système de plugins
