# 🧱 EventsManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`EventsManager` est le système d’events du core (`lib/managers/01-EventsManager.ts`).

Il est exposé dans le contexte interne sous `ctx.events`.

Il :

* détient le dictionnaire des events déclarés (builtin et custom), figé
* crée les events runtime à l’émission, les stocke et les indexe
* traduit les messages à l’émission
* transmet chaque event à `ChannelsManager` pour la sortie
* déclenche les flow listeners (engine `fed`)
* porte le mécanisme des events terminaux

Il ne gère **pas** les sorties : les listeners de sortie, les channels et l’affichage appartiennent à `ChannelsManager` (voir [ChannelsManager](./ChannelsManager.md)).

---

## Construction

`EventsManager` est créé dans le constructeur de `CLI`, juste après `ChannelsManager` (`CLI.ts`).

Il s’initialise dans son propre constructeur, de façon synchrone : son dictionnaire est figé immédiatement.

Son utilisation suit les deux régimes d’erreurs du core (voir [DESIGN_PRINCIPLES](../../design/DESIGN_PRINCIPLES.md)) : pendant la construction synchrone, les erreurs restent des CoreError ; les events sont utilisables à partir de `cli.run()`.

---

## Déclaration d’un event

Un event est déclaré par une clé et une définition (`lib/types/10-EventsTypes.ts`) :

| Champ | Valeurs | Rôle |
|---|---|---|
| `name` | chaîne | identifiant canonique |
| `kind` | `signal`, `message` | type |
| `level` | `trace`, `debug`, `info`, `warning`, `error`, `fatal` | gravité |
| `phase` | `declarative`, `bootstrap`, `stage`, `i18n`, `parser`, `globals`, `modules`, `single`, `runtime` | moment du cycle de vie |
| `scope` | `core`, `app` | public visé (filtrage des sorties) |
| `template` | chaîne | texte source, **obligatoire pour un message**, interdit pour un signal |
| `label` | chaîne | indication de rendu optionnelle |
| `trigger` | booléen | event utilisable par le flow `fed` |

Les events custom sont déclarés via l’option `events` de `CLI.init()`. Un nom custom ne peut pas commencer par `core.` (CoreError, `lib/builders/EventsBuilder.ts`).

### Signal et message

* **signal** : information technique ; porte des `details` (liste de chaînes) ; ne dépend pas de l’i18n
* **message** : texte traduisible ; porte des `values` injectées dans la traduction ; le texte traduit est calculé **à l’émission** et stocké dans `event.message`

Émettre un message avant la résolution d’i18n provoque l’event fatal `i18nMissingResolved` (`lib/managers/40-I18nManager.ts`).

---

## Event runtime

À l’émission, l’event reçoit en plus (`_createEvent`) :

* `count` : rang d’émission
* `id` : identifiant unique (provider `id`, ULID)
* `ts` : timestamp (provider `datetime`)
* `origin` : `core` pour un event builtin, `app` pour un event custom
* `dispatched` : channels où l’event a été livré

Il est ajouté à l’historique, puis indexé par kind, phase, level, origin et scope.

---

## Émission

### Qui émet quoi

| Méthodes | Events | Niveaux |
|---|---|---|
| `emit()`, `warn()`, `throw()` | builtin (réservées au core) | trace à info, warning, error et fatal |
| `signalTrace/Debug/Info/Warn()` | signals custom | trace à warning |
| `messageTrace/Debug/Info/Warn()` | messages custom | trace à warning |
| `signalThrow()`, `messageThrow()` | custom terminaux | error et fatal |

Les hooks y accèdent via `tools.signal.*` et `tools.message.*` (`lib/services/ToolsService.ts`) : ils ne peuvent émettre que des events custom.

### Déroulé d’une émission (`_emit`)

1. lecture de la définition ; une clé inconnue émet l’event fatal `runtimeMissingEvent`
2. création de l’event runtime, avec `details` (signal) ou message traduit et `values` (message)
3. envoi à `ChannelsManager`, qui le livre aux listeners de sortie
4. si l’engine est `fed`, que l’event a `trigger: true` et qu’il n’est pas terminal : appel des flow listeners
5. retour de l’event runtime

---

## Events terminaux

Les niveaux `error` et `fatal` sont terminaux.

Ils ne s’émettent pas directement : `throw()`, `signalThrow()` et `messageThrow()` lèvent une `CoreEventError` qui contient l’émission à faire. L’erreur remonte jusqu’à `cli.run()`, qui émet l’event puis termine le process avec le code 1 (`CLI.ts`).

Un event terminal ne déclenche jamais de flow listener.

Voir [LIFECYCLE](../LIFECYCLE.md#terminaison).

---

## Flow listeners

Les flow listeners servent à l’engine `fed` à enchaîner les phases (voir [ENGINES](../ENGINES.md)) :

* `registerFlowListener(key, listener)`, `offFlowListener()`, `onceFlowListener()`
* `key` est une clé d’event ou `"*"` (tous les events)
* ils ne sont appelés que si les trois conditions de l’étape 4 sont réunies

Ce sont les seuls listeners gérés par `EventsManager`.

---

## Lecture de l’historique

* `getFilteredEvents(filters)` : filtres combinés (kind, phase, level, minLevel, scope, minScope, origin, nameContains, channel + dispatched), résultats dans l’ordre d’émission ; exposé aux hooks par `tools.events.get`
* `getLive()` : copie figée de l’historique et de ses index ; transmise aux hooks d’action sous `live.events`
* `get(id)`, `getAll()`, `getEventsByKind()`, `getEventsByPhase()`, `getEventsByLevel()`
* `getDict()`, `getEvents()` : dictionnaire déclaré

---

## Relations

* **ChannelsManager** : reçoit chaque event pour la sortie ; lit l’historique pour le replay
* **I18nManager** : traduit les messages à l’émission
* **FedEngine** : enregistre les flow listeners
* **CLI** : émet les events terminaux et termine le process
* **ToolsService** : expose l’émission custom et la lecture de l’historique aux hooks

---

## Limitations actuelles

* le code de sortie d’un event terminal est toujours 1
* pas de niveau `error` non terminal
