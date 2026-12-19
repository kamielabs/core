# 🧱 CoreConsoleService

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`CoreConsoleService` est la **sortie console par défaut** du core (`lib/api/CoreConsoleService.ts`).

Il est exposé dans le contexte interne sous `ctx.api.console` (`CLI.ts`), mais aucun code ne l’appelle comme une API : sa seule surface utile est `print`,
qu’il enregistre lui-même comme listener système du canal `default` à sa construction (`registerSystemListener`, `lib/api/CoreConsoleService.ts`).

> **À revoir : positionnement architectural.** Ce composant n’est ni un service de `ctx.services` ni vraiment une API.
C’est la console interne obligatoire du core, un listener système builtin. Son nom, son dossier (`lib/api/`),
sa place dans le contexte (`ctx.api.console`) et le fait qu’il s’enregistre lui-même au lieu d’être enregistré par `ChannelsManager` doivent passer en revue de positionnement architectural.
Rien ne change en v0.1.

Il ne fait que **mettre en forme** : il transforme une sortie (event ou sortie console) en texte. Le filtrage, le routage et l’affichage appartiennent à `ChannelsManager` (voir [ChannelsManager](./ChannelsManager.md)).

---

## Enregistrement

Dans son constructeur, il s’enregistre comme **listener système** du channel `default`, pour tous les events, avec le niveau et le scope des settings :

```ts
ctx.channels.registerSystemListener(this.print, {
  channel: "default", level, scope, events: "*"
});
```

Le niveau configuré ne peut pas dépasser `info` : sinon, la CoreError `channelsInvalidListenerLevel` est levée pendant `CLI.init()`.

Un listener runtime enregistré sur `default` le remplace entièrement (voir [ChannelsManager](./ChannelsManager.md#exclusivité-du-listener-runtime)).

---

## Settings

Lus dans `settings.console` à la construction (`CLI.ts`, `lib/types/80-CLITypes.ts`) :

| Setting | Défaut | Effet |
|---|---|---|
| `level` | `info` | niveau minimum affiché (`trace`, `debug` ou `info`) |
| `scope` | `app` | scope minimum affiché pour trace, debug et info |
| `colors` | `true` | couleurs ANSI selon le niveau |
| `showTS` | `false` | préfixe `[HH:mm:ss.sss]`, heure locale |
| `showEventLevel` | `false` | affiche le niveau de l’event |
| `showEventPhase` | `false` | affiche la phase de l’event |
| `showEventScope` | `false` | affiche le scope de l’event |
| `showEventOrigin` | `false` | affiche l’origine de l’event |

---

## Rendu

### Events

* **signal** : préfixe, puis nom de l’event, puis `(label)` et `[details]` s’ils existent
* **message** : préfixe, puis le message **déjà traduit** (`event.message`, traduit par `EventsManager` à l’émission)

Le préfixe contient, selon les settings : timestamp, scope, origine, niveau, phase.

### Sorties console

* la valeur est rendue avec `util.format(value)` : une chaîne reste telle quelle, toute autre valeur (y compris `undefined`) est rendue sous forme textuelle
* le timestamp est ajouté si `showTS` est actif et si l’appel n’a pas passé `prefix: false`

### Couleurs

| Niveau | Rendu |
|---|---|
| trace | gris |
| debug | cyan |
| info | sans couleur |
| warning | jaune |
| error | rouge |
| fatal | blanc sur fond rouge |

Le texte retourné est ensuite affiché par `ChannelsManager` dans la console native correspondant au niveau.

---

## Ce qu’il ne fait pas

* aucun filtrage (fait par `ChannelsManager`, selon les options du listener)
* aucune traduction (faite à l’émission par `EventsManager`)
* aucune écriture directe dans la console
* aucune décision sur le flow ou la terminaison

---

## Limitations actuelles

* format des signaux et des messages encore simple (TODO V0.2 dans le code)
* pas de format structuré (JSON…)

---

## Évolutions futures

* amélioration du rendu des `details` d’un signal
* distinction titre / description pour les messages
