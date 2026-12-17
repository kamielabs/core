# 🧱 ToolsService

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`ToolsService` construit les **tools** transmis à chaque hook : les capacités que le développeur peut utiliser pendant le runtime (`lib/services/ToolsService.ts`).

Il est exposé dans le contexte interne sous `ctx.services.tools`.

Il n’a aucun état et aucune logique propre : chaque tool est une **liaison directe** à une méthode d’un composant du core (`EventsManager`, `ChannelsManager`, `I18nManager`, helpers). Le contrat d’un tool est celui de la méthode liée.

---

## But

> donner à chaque hook les capacités compatibles avec sa phase, et seulement celles-là.

---

## Tools par phase

| Tool | stage | globals | module | action (before, action, after) | Méthode liée |
|---|---|---|---|---|---|
| `signal.trace/debug/info/warn/throw` | ✓ | ✓ | ✓ | ✓ | `EventsManager.signal*` |
| `message.trace/debug/info/warn/throw` | – | ✓ | ✓ | ✓ | `EventsManager.message*` |
| `events.get` | ✓ | ✓ | ✓ | ✓ | `EventsManager.getFilteredEvents` |
| `paths.resolve` | ✓ | ✓ | ✓ | ✓ | `CoreHelpers.resolvePath` |
| `outputs.set/unset/reset` | – | ✓ | ✓ | ✓ | `ChannelsManager.setOutputListener` / `unsetOutputListener` / `resetOutputListeners` |
| `i18n.text`, `i18n.description` | – | ✓ | ✓ | ✓ | `I18nManager.trText` / `trDeclarations` |
| `console.trace/debug/info/log/warn/error/fatal` | – | ✓ | ✓ | ✓ | `ChannelsManager.console*` |

Le hook de stage ne reçoit que les tools qui ne dépendent pas de l’i18n : il s’exécute avant sa résolution (voir [LIFECYCLE](../LIFECYCLE.md)). Les autres hooks reçoivent la surface complète.

---

## Détail des tools

### `signal.*` et `message.*`

Émettent des events **custom** (déclarés via l’option `events` de `CLI.init()`), au niveau correspondant :

* `trace`, `debug`, `info`, `warn` : émission, l’exécution continue
* `throw` : event terminal (`error` ou `fatal`), le runtime s’arrête avec le code 1

Les events builtin du core ne sont pas accessibles.

Voir [EventsManager](./EventsManager.md).

### `events.get(filters)`

Lit l’historique des events émis, avec des filtres combinés (kind, phase, level, minLevel, scope, minScope, origin, nameContains, channel et dispatched). Résultats dans l’ordre d’émission.

### `paths.resolve(input, options?)`

Résout un chemin :

1. remplace les alias (`~` en début de chemin devient `${HOME}`, `lib/data/PathAliasesBuiltins.ts`)
2. remplace les variables d’environnement `${VAR}` et `$VAR`
3. normalise le chemin (`path.normalize`)

En mode strict (défaut), une variable inconnue lève une erreur.

### `outputs.*`

Gèrent les listeners runtime des channels : `set(handler, options)`, `unset(channel?)`, `reset()`.

Voir [ChannelsManager](./ChannelsManager.md).

### `i18n.text(key, options?)` et `i18n.description(key)`

* `text` : traduit un texte custom déclaré via l’option `texts` de `CLI.init()`, avec injection de `values`
* `description` : traduit la description d’une déclaration (channel, stage, global, module…)

### `console.*`

Envoient une valeur quelconque vers les channels, au niveau choisi : `(content, options?)`, avec `options.channel` et `options.prefix`.

Voir [ChannelsManager](./ChannelsManager.md#sorties-console).

---

## Ce que les tools ne font pas

* modifier le runtime : le hook modifie directement le draft de sa phase (voir [HOOKING](../HOOKING.md))
* changer le répertoire de travail : aucun tool ne le permet
* émettre des events builtin

---

## Relations

* **Managers** : appellent `ToolsService` au moment d’exécuter leur hook (`stageContext`, `globalsContext`, `moduleContext`, `actionContext`)
* **EventsManager**, **ChannelsManager**, **I18nManager**, **CoreHelpers** : fournissent les méthodes liées

Voir [HOOKING](../HOOKING.md) pour le contexte complet reçu par chaque hook.
