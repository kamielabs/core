# Exemples

Ce document présente les façons les plus courantes d’utiliser le core CLI, du plus simple au plus complet.

> Ces exemples reflètent la philosophie du core :
> configuration minimale, comportement déterministe, aucune magie cachée.

Chaque exemple est un fichier `mycli.ts` complet, exécuté tel quel avec `tsx` contre la version courante du core. Les sorties montrées sont les sorties réelles (couleurs retirées).

Pour le détail de chaque mécanisme, chaque exemple renvoie vers sa documentation de référence : ce document montre l’usage, il ne remplace pas ces fiches.

---

`⚠️ Avertissement` :
> Les identifiants internes tels que `__defaultModule__`, `__singleAction__` et `__defaultAction__`
> font partie du modèle interne du core.
> Une couche DX de plus haut niveau fournira une API plus ergonomique, ce document sera mis à jour en conséquence.

`📝 Note` :
> L’aide affiche la commande de lancement telle qu’elle est exécutée : `tsx mycli.ts` pour un fichier `.ts`, `node mycli.js` pour un fichier `.js` (`lib/data/modules/helpAction.ts`).

---

## Sommaire

1. [CLI minimal (sans configuration)](#1-cli-minimal-sans-configuration)
2. [Modules et actions](#2-modules-et-actions)
3. [Flags de module et d’action](#3-flags-de-module-et-daction)
4. [Modules à action par défaut](#4-modules-à-action-par-défaut)
5. [Sous-modules](#5-sous-modules)
6. [Mode action unique](#6-mode-action-unique)
7. [Globals](#7-globals)
8. [Stages](#8-stages)
9. [Events, messages et channels](#9-events-messages-et-channels)
10. [État applicatif et hooks autour de l’action](#10-état-applicatif-et-hooks-autour-de-laction)
11. [Découper la déclaration dans plusieurs fichiers](#11-découper-la-déclaration-dans-plusieurs-fichiers)

---

## 1. CLI minimal (sans configuration)

Le CLI fonctionne sans aucune déclaration : les modules builtin `help` et `version` sont toujours disponibles.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init();

await cli.run();
```

```bash
$ tsx mycli.ts --help
--------------------------------------------------------------------------------
Full Help:
  tsx mycli.ts help --full (-f)
--------------------------------------------------------------------------------
All Stage Envs Help:
  tsx mycli.ts help --stage-envs-all (-S)
--------------------------------------------------------------------------------
All Globals Help:
  tsx mycli.ts help --globals-all (-G)
--------------------------------------------------------------------------------
All Modules Help:
  tsx mycli.ts help --modules-all (-M)
--------------------------------------------------------------------------------
Staging Envs Help:
  tsx mycli.ts help --stage-env=<STAGE_ENV>
--------------------------------------------------------------------------------
Global Help:
  tsx mycli.ts help --global=<--globalFlag/GLOBAL_ENV>
--------------------------------------------------------------------------------
Module Help:
  tsx mycli.ts help <module>
--------------------------------------------------------------------------------
Module Flag Help:
  tsx mycli.ts help <module> <--flag>
--------------------------------------------------------------------------------
Action Help:
  tsx mycli.ts help <module> <action>
--------------------------------------------------------------------------------
Action Flag Help:
  tsx mycli.ts help <module> <action> <--flag>
--------------------------------------------------------------------------------

$ tsx mycli.ts --version
Powered by kamie-oss/core@0.1.0-rc.6

$ tsx mycli.ts
Module is missing
See help for the list of modules.
```

Sans module sur la ligne de commande, le CLI s’arrête avec le code 1.

---

## 2. Modules et actions

Un module regroupe des actions. Chaque action est implémentée par un hook, enregistré avec `cli.hooks().onModuleAction(module, action, hook)`.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  meta: { name: "mycli", version: "1.0.0" },
  modules: {
    user: {
      description: "Manage users",
      actions: {
        create: { description: "Create a user", argsHint: ["<login>"] },
        list: { description: "List users" }
      }
    }
  }
});

cli.hooks().onModuleAction("user", "create", async ({ args, tools }) => {
  await tools.console.info(`User ${args[0]} created`);
});

cli.hooks().onModuleAction("user", "list", async ({ tools }) => {
  await tools.console.info(["alice", "bob"]);
});

await cli.run();
```

```bash
$ tsx mycli.ts user create alice
User alice created

$ tsx mycli.ts user list
[ 'alice', 'bob' ]

$ tsx mycli.ts --version
mycli
Version: 1.0.0
Powered by kamie-oss/core@0.1.0-rc.6

$ tsx mycli.ts help user
--------------------------------------------------------------------------------
Module Help: user
Description: Manage users
--------------------------------------------------------------------------------
Details:
  Action: tsx mycli.ts help user <action>
--------------------------------------------------------------------------------
Actions:
  create: Create a user
  list: List users
--------------------------------------------------------------------------------
```

* `args` contient les arguments positionnels qui suivent l’action
* `tools.console.*` envoie n’importe quelle valeur vers les channels : chaîne, tableau, objet (voir [ChannelsManager](../arch/components/ChannelsManager.md#sorties-console))
* `meta` renseigne le nom et la version affichés par `version`

Une action déclarée sans hook enregistré arrête le CLI avec le code 1 quand elle est sélectionnée.

Voir [HOOKING](../arch/HOOKING.md) et [DevApi](../arch/components/DevApi.md).

---

## 3. Flags de module et d’action

Un module et chacune de ses actions peuvent déclarer leurs propres flags (`options`). Il existe deux formes de flag :

* **flag preset** (`value`) : le flag ne prend pas de saisie, il pose la valeur déclarée
* **flag à saisie** (`valueHint`) : le flag attend une valeur (`--flag=valeur`)

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  modules: {
    db: {
      description: "Manage databases",
      options: {
        host: { long: "host", short: "H", valueHint: "<HOST>", description: "Database host" }
      },
      actions: {
        backup: {
          description: "Back up a database",
          aliases: ["save"],
          argsHint: ["<database>"],
          options: {
            compress: { long: "compress", short: "c", value: true, description: "Compress the dump" },
            speed: { long: "fast", value: "fast", description: "Fast mode" },
            target: { long: "target", short: "t", valueHint: "<DIR>", description: "Output directory" }
          }
        }
      }
    }
  }
});

cli.hooks().onModuleAction("db", "backup", async ({ runtime, options, args, tools }) => {
  await tools.console.info({
    host: runtime.module.moduleOptions.host,
    options,
    args
  });
});

await cli.run();
```

```bash
$ tsx mycli.ts db --host=srv1 save -ct=/tmp/dumps app --fast
{
  host: 'srv1',
  options: { compress: true, target: '/tmp/dumps' },
  args: [ 'app', '--fast' ]
}

$ tsx mycli.ts db backup --fast
{ host: undefined, options: { fast: 'fast' }, args: [] }
```

* les flags du module se placent après le module, ceux de l’action après l’action
* le hook d’action reçoit ses flags dans `options` ; les flags du module sont dans `runtime.module.moduleOptions`
* dans le hook, les flags de module et d’action sont rangés sous leur nom long (`fast`), pas sous la clé de déclaration (`speed`) ; les globals, eux, sont rangés sous la clé de l’option (voir §7)
* les flags courts se groupent (`-ct=/tmp/dumps`) ; seul le dernier du groupe peut recevoir une valeur
* les actions acceptent des alias (`save`)
* l’analyse des flags s’arrête au premier argument positionnel : `--fast` après `app` reste un argument

Voir [ParserManager](../arch/components/ParserManager.md) et [ModulesManager](../arch/components/ModulesManager.md).

---

## 4. Modules à action par défaut

Un module peut n’avoir qu’une action implicite, `__defaultAction__`, sélectionnée dès que le module est sélectionné.

Avec `global`, cette action devient aussi accessible par un flag global (comme les builtin `--help` et `--version`).

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  modules: {
    status: {
      description: "Show the service status",
      defaultAction: {
        __defaultAction__: {
          options: {
            verbose: { long: "verbose", value: true }
          }
        }
      }
    },
    doctor: {
      description: "Diagnose the installation",
      defaultAction: {
        __defaultAction__: {
          global: {
            default: false,
            description: "Run the diagnosis",
            cli: { long: "doctor", short: "D", value: true }
          }
        }
      }
    }
  }
});

cli.hooks().onModuleAction("status", "__defaultAction__", async ({ options, tools }) => {
  await tools.console.info(options.verbose ? "Service up (verbose)" : "Service up");
});

cli.hooks().onModuleAction("doctor", "__defaultAction__", async ({ tools }) => {
  await tools.console.info("Everything looks fine");
});

await cli.run();
```

```bash
$ tsx mycli.ts status
Service up

$ tsx mycli.ts status --verbose
Service up (verbose)

$ tsx mycli.ts doctor
Everything looks fine

$ tsx mycli.ts --doctor
Everything looks fine

$ tsx mycli.ts -D
Everything looks fine
```

* une action par défaut peut déclarer des flags (`options`), pas d’alias
* le flag d’une action globale est toujours un flag preset ; il est collecté dans le groupe de globals réservé `actions`
* un module à action globale par défaut n’accepte pas d’alias

Voir [ModulesManager](../arch/components/ModulesManager.md).

---

## 5. Sous-modules

Un module conteneur (`modules`) regroupe des sous-modules, sur trois niveaux au plus. Le chemin du module s’écrit avec des points dans les hooks (`db.backup`) et avec des espaces sur la ligne de commande (`db backup`).

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  modules: {
    db: {
      description: "Manage databases",
      modules: {
        backup: {
          description: "Manage backups",
          actions: {
            run: { description: "Run a backup" },
            list: { description: "List backups" }
          }
        },
        replica: {
          modules: {
            sync: {
              defaultAction: { __defaultAction__: { description: "Sync the replica" } }
            }
          }
        }
      }
    }
  }
});

cli.hooks().onModuleAction("db.backup", "run", async ({ runtime, tools }) => {
  await tools.console.info(`${runtime.module.moduleName} / ${runtime.module.actionName}`);
});

cli.hooks().onModuleAction("db.replica.sync", "__defaultAction__", async ({ runtime, tools }) => {
  await tools.console.info(`${runtime.module.moduleName} / ${runtime.module.actionName}`);
});

await cli.run();
```

```bash
$ tsx mycli.ts db backup run
db.backup / run

$ tsx mycli.ts db replica sync
db.replica.sync / __defaultAction__

$ tsx mycli.ts help db
--------------------------------------------------------------------------------
Module Help: db
Description: Manage databases
--------------------------------------------------------------------------------
Details:
  Sub-module: tsx mycli.ts help db <sub-module>
--------------------------------------------------------------------------------
Sub-modules:
  backup: Manage backups
  replica [container]
--------------------------------------------------------------------------------
```

* un conteneur ne déclare que des sous-modules : ni actions, ni flags
* seuls les modules feuilles portent des actions et des hooks
* un sous-module ne peut pas avoir d’action globale par défaut : un flag global ne sélectionne qu’un module de premier niveau

Voir [ModulesManager](../arch/components/ModulesManager.md).

---

## 6. Mode action unique

Pour un CLI sans module, le module réservé `__defaultModule__` porte une seule action, `__singleAction__`. Il se déclare dans `modules`.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  meta: { version: "1.0.0" },
  modules: {
    __defaultModule__: {
      singleAction: {
        __singleAction__: { argsHint: ["<name>"] }
      }
    }
  }
});

cli.hooks().onModuleAction("__defaultModule__", "__singleAction__", async ({ args, tools }) => {
  await tools.console.info(`Hello ${args[0] ?? "world"}`);
});

await cli.run();
```

```bash
$ tsx mycli.ts
Hello world

$ tsx mycli.ts alice
Hello alice

$ tsx mycli.ts --version
Version: 1.0.0
Powered by kamie-oss/core@0.1.0-rc.6
```

* tous les arguments vont à l’action, sans analyse de flags ; seuls les flags globaux placés avant le premier argument sont lus
* l’aide passe par `--help` : `help` sans tirets est un argument comme un autre
* l’action unique n’accepte ni flags ni alias

Voir [ModulesManager](../arch/components/ModulesManager.md).

---

## 7. Globals

Les globals sont des options transverses, rangées par groupes. Chaque option déclare sa variable d’environnement (`env`), sa valeur par défaut et, si besoin, ses flags (`cli`, un flag ou une liste).

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  globals: {
    output: {
      format: {
        env: "MYCLI_FORMAT",
        default: "text",
        description: "Output format",
        cli: { long: "format", valueHint: "FORMAT", choices: ["text", "json"] }
      },
      color: {
        env: "MYCLI_COLOR",
        default: true,
        cli: { long: "no-color", value: false }
      }
    }
  },
  modules: {
    user: { actions: { list: {} } }
  }
});

cli.hooks().onModuleAction("user", "list", async ({ runtime, tools }) => {
  await tools.console.info(runtime.globals.output);
});

await cli.run();
```

```bash
$ tsx mycli.ts user list
{ format: 'text', color: true }

$ MYCLI_FORMAT=json tsx mycli.ts user list
{ format: 'json', color: true }

$ tsx mycli.ts --format=json --no-color user list
{ format: 'json', color: false }

$ tsx mycli.ts --format=xml user list
Invalid value "xml" for global option output.format (source: cli). Allowed: text, json
```

* priorité : flag, puis variable d’environnement, puis valeur par défaut
* les valeurs sont typées d’après la valeur par défaut (`true` donne un booléen)
* `choices` limite les valeurs d’un flag à saisie ; une autre valeur arrête le CLI avec le code 1
* les flags globaux se placent avant le module
* les valeurs sont lisibles dans tous les hooks suivants via `runtime.globals`

Voir [GlobalsManager](../arch/components/GlobalsManager.md).

---

## 8. Stages

Un stage est un environnement d’exécution (dev, prod…) avec ses propres options, lues depuis un fichier d’environnement et depuis les variables d’environnement. Le stage actif est choisi par la variable `_NODE_CLI_STAGE` ; sans elle, c’est le stage builtin `default`.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  stages: {
    default: {
      options: {
        apiUrl: { env: "MYCLI_API_URL", default: "http://localhost:3000" }
      }
    },
    prod: {
      file: "./prod.env",
      options: {
        lang: { env: "NODE_CLI_LANG", default: "en" },
        apiUrl: { env: "MYCLI_API_URL", default: "https://api.example.com" }
      }
    }
  },
  modules: {
    api: { actions: { ping: {} } }
  }
});

cli.hooks().onModuleAction("api", "ping", async ({ runtime, tools }) => {
  await tools.console.info(`${runtime.stage.name}: ${runtime.stage.options.apiUrl}`);
});

await cli.run();
```

```bash
$ tsx mycli.ts api ping
default: http://localhost:3000

$ _NODE_CLI_STAGE=prod tsx mycli.ts api ping
prod: https://api.example.com

$ echo "MYCLI_API_URL=https://staging.example.com" > prod.env
$ _NODE_CLI_STAGE=prod tsx mycli.ts api ping
prod: https://staging.example.com

$ MYCLI_API_URL=http://localhost:4000 _NODE_CLI_STAGE=prod tsx mycli.ts api ping
prod: http://localhost:4000
```

* priorité : variable d’environnement, puis fichier du stage, puis valeur par défaut
* le stage `default` lit `.env` ; un stage custom déclare son fichier (`file`), résolu depuis le dossier courant
* un fichier absent n’est pas une erreur
* un stage custom doit déclarer l’option `lang` avec l’env `NODE_CLI_LANG`, sinon le CLI refuse de démarrer
* les options sont lisibles via `runtime.stage.options`

Voir [StagesManager](../arch/components/StagesManager.md).

---

## 9. Events, messages et channels

Une application déclare ses propres events et channels :

* **signal** : un event sans texte, identifié par son nom
* **message** : un event avec un texte (`template`), complété par `values`
* **channel** : une destination de sortie en plus du channel `default`

```ts
import { CLI, CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";

const cli = CLI.init({
  events: {
    dbBackupStarted: {
      name: "db.backup.started",
      kind: CoreEventKind.signal,
      level: CoreLevel.info,
      phase: CoreEventPhase.runtime,
      scope: CoreEventScope.app
    },
    dbBackupDone: {
      name: "db.backup.done",
      kind: CoreEventKind.message,
      level: CoreLevel.info,
      phase: CoreEventPhase.runtime,
      scope: CoreEventScope.app,
      template: "Backup of {db} done"
    },
    dbBackupFailed: {
      name: "db.backup.failed",
      kind: CoreEventKind.message,
      level: CoreLevel.error,
      phase: CoreEventPhase.runtime,
      scope: CoreEventScope.app,
      template: "Backup of {db} failed"
    }
  },
  channels: {
    audit: { description: "Audit trail" }
  },
  modules: {
    db: { actions: { backup: { argsHint: ["<database>"] } } }
  }
});

cli.hooks().onModuleAction("db", "backup", async ({ args, tools }) => {
  const db = args[0] ?? "main";

  // Listener sur le channel audit : reçoit les events demandés
  await tools.outputs.set(event => {
    if ("kind" in event) return `[audit] ${event.name}`;
    return undefined;
  }, { channel: "audit", events: ["dbBackupStarted", "dbBackupDone", "dbBackupFailed"] });

  await tools.signal.info("dbBackupStarted");

  if (db === "broken") {
    await tools.message.throw("dbBackupFailed", { values: { db } });
  }

  await tools.message.info("dbBackupDone", { values: { db } });
});

await cli.run();
```

```bash
$ tsx mycli.ts db backup app
[audit] db.backup.started
db.backup.started
[audit] db.backup.done
Backup of app done

$ tsx mycli.ts db backup broken
[audit] db.backup.started
db.backup.started
[audit] db.backup.failed
Backup of broken failed
```

* la clé d’un event est son nom en camelCase : `db.backup.started` s’écrit `dbBackupStarted`
* `throw` émet un event terminal (`error` ou `fatal`) : le CLI s’arrête avec le code 1
* `tools.outputs.set` enregistre un listener sur un channel ; ce qu’il retourne est affiché, `undefined` n’affiche rien
* les events sont diffusés aux channels secondaires avant `default`

Voir [EventsManager](../arch/components/EventsManager.md), [ChannelsManager](../arch/components/ChannelsManager.md) et [CORE_STATES](../arch/CORE_STATES.md).

---

## 10. État applicatif et hooks autour de l’action

`app` est l’état propre à l’application, partagé par tous les hooks. Le core ne le fige jamais. `onBeforeAction` et `onAfterAction` encadrent l’action sélectionnée, quelle qu’elle soit.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  settings: { console: { level: "debug" } },
  app: { processed: 0 },
  modules: {
    files: { actions: { scan: { argsHint: ["<file...>"] } } }
  }
});

const hooks = cli.hooks();

hooks.onBeforeAction(async ({ runtime, tools }) => {
  await tools.console.info(`Scanning ${runtime.module.args.length} file(s)`);
});

hooks.onModuleAction("files", "scan", async ({ runtime, args, tools }) => {
  for (const file of args) {
    await tools.console.debug(`scan ${file}`);
    runtime.app.processed++;
  }
});

hooks.onAfterAction(async ({ runtime, tools }) => {
  await tools.console.info(`${runtime.app.processed} file(s) scanned`);
});

await cli.run();
```

```bash
$ tsx mycli.ts files scan a.txt b.txt
Scanning 2 file(s)
scan a.txt
scan b.txt
2 file(s) scanned
```

* `runtime.app` est typé d’après la valeur initiale déclarée
* par défaut, la console du core n’affiche pas les niveaux `trace` et `debug` ; `settings.console.level` change ce seuil

Voir [HOOKING](../arch/HOOKING.md#ce-quun-hook-peut-modifier) et [LIFECYCLE](../arch/LIFECYCLE.md).

---

## 11. Découper la déclaration dans plusieurs fichiers

Quand la déclaration grossit, chaque partie de `CLI.init()` peut être déclarée à part, dans son propre fichier.
Core exporte pour cela les types de déclaration (`ts/publicTypes.ts`) :

* `CoreEventsShape`
* `CoreChannelsShape`
* `CoreStagesShape`
* `CoreGlobalsShape`
* `CoreModulesShape`
* `CoreTextsShape`
* `CLISettings`

Chaque partie s’écrit `as const satisfies <type>` :

* `as const` garde les valeurs littérales (noms d’events, de modules, d’options) dont les hooks et les tools ont besoin pour le typage
* `satisfies` vérifie la déclaration dans son propre fichier, avec une erreur localisée (propriété inconnue, `template` sur un signal…)

```ts
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import type { CoreEventsShape } from "@kamie-oss/core";

export const appEvents = {
  dbBackupFailed: {
    name: "db.backup.failed",
    phase: CoreEventPhase.runtime,
    level: CoreLevel.error,
    kind: CoreEventKind.message,
    scope: CoreEventScope.app,
    template: "Backup of {db} failed"
  }
} as const satisfies CoreEventsShape;
```

```ts
import type { CoreModulesShape } from "@kamie-oss/core";

export const dbModule = {
  db: {
    description: "Manage databases",
    actions: {
      backup: { description: "Back up a database" }
    }
  }
} as const satisfies CoreModulesShape;

export const userModule = {
  user: {
    actions: {
      create: {}
    }
  }
} as const satisfies CoreModulesShape;

export const appModules = { ...dbModule, ...userModule } as const;
```

```ts
import { CLI } from "@kamie-oss/core";
import { appEvents } from "./events";
import { appModules } from "./modules";

export const cli = CLI.init({
  events: appEvents,
  modules: appModules
});

cli.hooks().onModuleAction("db", "backup", async ({ tools }) => {
  await tools.message.throw("dbBackupFailed", { values: { db: "main" } });
});

await cli.run();
```

Le résultat est typé exactement comme une déclaration écrite en ligne dans `CLI.init()`.

`⚠️ Avertissement` :
> Un spread de plusieurs constantes (`{ ...a, ...b }`) doit finir par `as const`.
> Sans lui, le spread perd le `readonly` des propriétés et le type obtenu n’est plus identique à la déclaration en ligne.

`📝 Note` :
> Les globals ont un niveau de plus que les autres domaines : Core leur ajoute le groupe réservé `actions`, collecté depuis les actions par défaut globales des modules.
> Le type à utiliser pour déclarer des globals est `CoreGlobalsShape`, comme pour les autres domaines.
> Les types internes `EffectiveGlobalsShape` (globals + groupe `actions`) et `FinalGlobals` (avec le groupe builtin `core`) ne sont pas exportés : ils acceptent des options de module, que `globals` refuse.

---

## Règles

* `__defaultModule__` ne cohabite qu’avec des modules à action globale par défaut ; tout autre module à côté de lui est refusé au démarrage
* un module ne peut pas définir à la fois `actions` et `__defaultAction__`
* `__singleAction__` est uniquement autorisé dans `__defaultModule__`
* un module conteneur ne déclare ni actions ni flags, et l’imbrication s’arrête à trois niveaux

---

## Notes

* Les modules intégrés (`help`, `version`) sont toujours disponibles
* Le CLI est entièrement fonctionnel sans aucune configuration
* `cli.run()` est asynchrone et doit toujours être attendu
* Les hooks peuvent être synchrones ou asynchrones
* **Les hooks doivent être enregistrés après CLI.init() et avant cli.run().**
