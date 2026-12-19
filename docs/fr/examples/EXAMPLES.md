# Exemples

Ce document présente les façons minimales et les plus courantes d’utiliser le core CLI.

> Ces exemples reflètent la philosophie du core :
> configuration minimale, comportement déterministe, aucune magie cachée.

---

`⚠️ Avertissement` :
> Les identifiants internes tels que `__defaultModule__` et `__singleAction__`
> font partie du modèle interne du core.
> Une couche DX de plus haut niveau fournira une API plus ergonomique, ce document sera mis à jour en conséquence.

---

## 1. CLI minimal (sans configuration)

Le CLI fonctionne immédiatement avec les modules intégrés.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init();

async function main() {
  await cli.run();
}

main();
````

### Modules disponibles

```bash
$ cli --help

MODULES
  help
  version
```

---

## 2. Mode modules (par défaut)

Définissez un ou plusieurs modules avec des actions.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  modules: {
    user: {
      actions: {
        create: {}
      }
    }
  }
});

cli.hooks().onModuleAction('user', 'create', async () => {
    console.log('User created 👤')
})

async function main() {
    await cli.run();
}

main()
```

### Utilisation

```bash
$ cli user create
User created
```

---

## 3. Mode action unique

Définissez un module par défaut avec une seule action.

```ts
import { CLI } from "@kamie-oss/core";

const cli = CLI.init({
  __defaultModule__: {
        singleAction: {
             __singleAction__: {}
        }
    }
  }
});

cli.hooks().onModuleAction('__defaultModule__', '__singleAction__', async () => {
    console.log('Hello from single action')
})

async function main() {
    await cli.run();
}

main()
```

### Utilisation

```bash
$ cli
Hello from single action
```

---

## 4. Découper la déclaration dans plusieurs fichiers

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
// events.ts
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import type { CoreEventsShape } from "@kamie-oss/core";

export const appEvents = {
  backupFailed: {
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
// modules.ts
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

// Un fichier par module : on les réunit avec un spread, suivi de `as const`
export const appModules = { ...dbModule, ...userModule } as const;
```

```ts
// cli.ts
import { CLI } from "@kamie-oss/core";
import { appEvents } from "./events";
import { appModules } from "./modules";

export const cli = CLI.init({
  events: appEvents,
  modules: appModules
});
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

* `modules` et `__defaultModule__` ne peuvent pas être utilisés ensemble
* un module ne peut pas définir à la fois `actions` et `__defaultAction__`
* `__singleAction__` est uniquement autorisé dans `__defaultModule__`

---

## Notes

* Les modules intégrés (`help`, `version`) sont toujours disponibles
* Le CLI est entièrement fonctionnel sans aucune configuration
* `cli.run()` est asynchrone et doit toujours être attendu
* Les hooks peuvent être synchrones ou asynchrones
* **Les hooks doivent être enregistrés après CLI.init() et avant cli.run().**
