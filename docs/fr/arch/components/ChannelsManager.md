# 🧱 ChannelsManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`ChannelsManager` gère **toutes les sorties** du core : les events et les sorties console (`lib/managers/00-ChannelsManager.ts`).

Il est exposé dans le contexte interne sous `ctx.channels`.

Il :

* connaît les channels déclarés
* gère, pour chaque channel, un listener système et un listener runtime
* filtre chaque sortie selon le listener actif
* livre la sortie au listener, puis affiche dans la console native ce que le listener retourne

Il ne décide pas du contenu des events ni du flow : c’est le rôle de `EventsManager`.

---

## But

> séparer l’émission d’une sortie de son rendu : le core émet, les listeners décident quoi afficher et où.

---

## Construction

`ChannelsManager` est le **premier manager créé**, avant `EventsManager`, dans le constructeur de `CLI` (`CLI.ts`).

Il n’a pas d’initialisation asynchrone : il est utilisable dès sa construction.

---

## Channels

Un channel est une destination de sortie nommée.

* le channel builtin `default` existe toujours (« Default Terminal Output », `lib/data/01-ChannelsBuiltins.ts`)
* l’application déclare ses propres channels via l’option `channels` de `CLI.init()` :

```ts
CLI.init({
  channels: {
    logs: { description: "Log file output" }
  }
});
```

* un channel custom ne peut pas reprendre le nom d’un channel builtin : CoreError `channelsDuplicateName` (`lib/builders/ChannelsBuilder.ts`)
* les channels sont fermés : aucun channel ne peut être ajouté pendant le runtime

---

## Listeners

Chaque channel accueille **au plus un listener par couche** :

| Couche | Enregistré par | Rôle |
|---|---|---|
| système | le core (`registerSystemListener`) | sortie par défaut ; `CoreConsoleService` sur `default` |
| runtime | l’application, depuis un hook (`tools.outputs.set`) | remplace la sortie du core sur ce channel |

Un nouvel enregistrement sur la même couche et le même channel **remplace** le précédent.

### Exclusivité du listener runtime

Quand un listener runtime est enregistré sur un channel, il est **le seul actif** sur ce channel :

* il reçoit les sorties qu’il accepte
* les sorties qu’il refuse sont **jetées** : elles ne retombent pas sur le listener système

`tools.outputs.unset(channel)` retire le listener runtime : le listener système redevient actif. `tools.outputs.reset()` retire tous les listeners runtime.

### Options d’un listener

`tools.outputs.set(handler, options)` (`lib/types/01-ChannelsTypes.ts`) :

| Option | Valeurs | Défaut | Effet |
|---|---|---|---|
| `channel` | un channel déclaré | `default` | channel ciblé |
| `level` | `trace`, `debug`, `info` | aucun | niveau minimum accepté |
| `scope` | `core`, `app` | `app` | scope minimum accepté |
| `events` | `"*"`, une clé d’event, ou une liste | `"*"` | events acceptés |
| `replayPastEvents` | `none`, `missing`, `full` | `none` | rejoue l’historique à l’enregistrement |

Règles de filtrage (`_acceptsOutput`) :

* **niveau** : une sortie sous le niveau du listener est refusée. Le niveau d’un listener ne peut pas dépasser `info` :
  * les sorties `info`, `warning`, `error` et `fatal` atteignent toujours le listener. Un niveau supérieur lève la CoreError `channelsInvalidListenerLevel`.
* **scope** : appliqué seulement aux niveaux `trace`, `debug` et `info`. À partir de `warning`, le scope est ignoré.
* **events** : appliqué seulement aux events ; les sorties console ne sont pas filtrées par nom.

Pour n’afficher rien, le handler retourne `undefined`.

### Replay de l’historique

À l’enregistrement d’un listener runtime :

* `none` : aucun replay
* `missing` : rejoue les events jamais livrés sur ce channel
* `full` : rejoue tout l’historique des events

Les events rejoués passent par les mêmes filtres que les sorties en direct, dans l’ordre d’émission.

---

## Contenu d’une sortie

Un listener reçoit un `OutputContent` (`lib/types/01-ChannelsTypes.ts`) :

* **un event** (signal ou message), avec toutes ses métadonnées (`kind`, `level`, `phase`, `scope`, `origin`, `ts`, `details` ou `message` et `values`…)
* **une sortie console** : `{ content, level, ts, prefix }`
  * `content` est la valeur passée par le développeur, de n’importe quel type, transmise **sans conversion ni copie**
  * `ts` est fixé à l’émission ; toutes les destinations d’un même appel reçoivent le même
  * `prefix: false` demande au rendu de ne pas ajouter de décoration de ligne (timestamp…)

Le handler retourne :

* une **chaîne** : elle est affichée dans la console native, selon le niveau (`console.debug` pour trace et debug, `console.info`, `console.warn`, `console.error` pour error et fatal)
* **`undefined`** : rien n’est affiché par le core

`ChannelsManager` n’interrompt jamais l’exécution à cause du niveau d’une sortie : un `consoleFatal` affiche, puis l’exécution continue. La terminaison appartient au système d’events (voir [LIFECYCLE](../LIFECYCLE.md#terminaison)).

---

## Sorties console

Les hooks (sauf stage) disposent de `tools.console.*` (`lib/services/ToolsService.ts`) :

* `trace`, `debug`, `info`, `log` (alias de `info`), `warn`, `error`, `fatal`
* signature : `(content, options?)`, avec `options.channel` et `options.prefix`

Choix des destinations (`options.channel`) :

| Valeur | Destinations |
|---|---|
| omis | tous les channels déclarés |
| un nom | ce channel |
| une liste | ces channels |
| liste vide | aucun |

---

## Ordre de dispatch

Pour une sortie envoyée à plusieurs channels, `ChannelsManager` livre dans l’ordre de déclaration des channels, **`default` en dernier** (`_dispatchContent`).

Les events sont toujours envoyés à tous les channels (`dispatchEvent`). Chaque livraison réussie est notée dans l’event (`dispatched[channel] = true`), ce qui sert au replay `missing`.

---

## Relations

* **EventsManager** : lui envoie chaque event émis (`dispatchEvent`) ; `ChannelsManager` lui demande l’historique pour le replay
* **CoreConsoleService** : listener système du channel `default`
* **ToolsService** : expose `outputs.*` et `console.*` aux hooks, par liaison directe aux méthodes de `ChannelsManager`
