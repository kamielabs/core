# 📚 Index de la documentation du Core

Ce document fournit un point d’entrée structuré vers l’ensemble de la documentation du Core.

---

## 🚀 Prise en main

- Ce projet est un projet sous workspace pnpm

- Installation
  - npm

  ```bash
  # Coming soon
  npm install @kamie-oss/core
  ```

  - depuis les sources git (attention la version peut-être cassée et en cours de dev)

  ```bash
  git clone https://github.com/kamielabs/core
  cd core
  pnpm install
  pnpm build
  # output in projects/core/dist
  ```

  - depuis l’archive d’un Release Candidate (voir [GIT_WORKFLOW](./GIT_WORKFLOW.md))

  ```bash
  pnpm add ./kamie-oss-core-<version>.tgz
  ```

- Utilisation de base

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

cli.hooks().onModuleAction("user", "create", async ({ tools }) => {
  await tools.console.info("User created");
});

await cli.run();
```

Plus d’exemples, du plus simple au plus complet : [EXAMPLES](./examples/EXAMPLES.md).

---

## 📦 Exemples

- [EXAMPLES](./examples/EXAMPLES.md)

---

## 🧱 Règles du Core

- [AI_USAGE](./AI_USAGE.md)
- [CONTRIBUTING](./CONTRIBUTING.md)
- [DEPENDENCIES](./DEPENDENCIES.md)
- [DESIGN_PRINCIPLES](./design/DESIGN_PRINCIPLES.md)
- [DOCS_POLICY](./DOCS_POLICY.md)
- [GIT_WORKFLOW](./GIT_WORKFLOW.md)
- [THIRD_PARTY_LICENSES](./THIRD_PARTY_LICENSES.md)

---

## 🏗️ Architecture du Core

- [LIFECYCLE](./arch/LIFECYCLE.md)
- [ENGINES](./arch/ENGINES.md)
- [HOOKING](./arch/HOOKING.md)
- [CORE_STATES](./arch/CORE_STATES.md)
- [NON_GOALS](./arch/NON_GOALS.md)

---

## ⚙️ Composants internes

### Concepts

#### 🔧 Service

Un service est une abstraction transverse qui expose des capacités (API, outils, accès aux données) sans participer directement à la construction du runtime.

- pas de cycle de vie structuré
- pas de phase
- pas de responsabilité sur la validité du core

#### ⚙️ Manager

Un manager est une brique fondamentale du core responsable de la déclaration, de la résolution ou du maintien d’une partie du runtime.

- peut exposer un DSL
- peut résoudre des données
- peut maintenir un état runtime
- intégré dans le cycle de vie du core (phases, orchestration)

#### 🔥 Règle absolue

> Tout ce qui construit ou garantit le runtime = Manager
> Tout ce qui aide ou expose = Service

### Liste des composants

#### Services

- [Dev API](./arch/components/DevApi.md) — Interface centralisée pour le développement
- [Snapshot API](./arch/components/SnapshotService.md) — Interface centralisée des déclarations du core
- [Tools API](./arch/components/ToolsService.md) — Interface des outils exposés au développeur
- [Core Console](./arch/components/CoreConsoleService.md) — Console interne du core

#### 🔷 Service spécial : Runtime

- [Runtime API](./arch/components/RuntimeService.md) — Construit la vue du runtime transmise à chaque hook (sans état ; l’orchestration appartient à RuntimeManager)

#### Managers

- [Channels](./arch/components/ChannelsManager.md) — Gestion de toutes les sorties (events et console)
- [Events](./arch/components/EventsManager.md) — Système d’événements du core
- [I18N](./arch/components/I18nManager.md) — Système d’internationalisation
- [Meta](./arch/components/MetaManager.md) — Gestion des données non traduisibles
- [Bootstrap](./arch/components/BootstrapManager.md) — Gestion de l’environnement d’exécution
- [Stages](./arch/components/StagesManager.md) — Gestion des profils d’exécution
- [Parser](./arch/components/ParserManager.md) — Gestion du parsing CLI
- [Globals](./arch/components/GlobalsManager.md) — Gestion des options globales
- [Modules](./arch/components/ModulesManager.md) — Gestion du système module/action
- [Runtime](./arch/components/RuntimeManager.md) — Orchestration de la construction du runtime

---

## 🧪 Tests

- [TEST_PLAN](./testing/TEST_PLAN.md)
