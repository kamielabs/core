# 🪝 Hooks

Les hooks sont le moyen d’ajouter du comportement au core : ajuster le runtime pendant sa construction, puis exécuter le code métier des actions.

Les chemins de code cités sont relatifs à `projects/core/ts/`.

---

## Enregistrement

Les hooks s’enregistrent via l’API développeur, retournée par `cli.hooks()` (`CLI.ts`, `lib/api/ApiService.ts`), **entre** `CLI.init()` et `cli.run()`.

```ts
const cli = CLI.init({ /* déclarations */ });

cli.hooks().onModuleAction('user', 'create', async ({ options, args, tools }) => {
  // code métier
});

await cli.run();
```

L’API ne fait que transmettre chaque hook au manager concerné. Aucun hook n’est exécuté à l’enregistrement.

---

## Méthodes de l’API

| Méthode | Cible | Manager | Exécution |
|---|---|---|---|
| `setBuiltinStageDefaults(defaults)` | le stage builtin `default` | `StagesManager` | appliquée à la résolution du stage (n’est pas un hook) |
| `onBuiltinStage(stage, hook)` | un stage builtin | `StagesManager` | phase stage |
| `onCustomStage(stage, hook)` | un stage custom | `StagesManager` | phase stage |
| `onGlobals(hook)` | les options globales | `GlobalsManager` | phase globals |
| `onModule(module, hook)` | un module feuille | `ModulesManager` | phase module |
| `onBeforeAction(hook)` | toute action | `ModulesManager` | runner, avant l’action |
| `onModuleAction(module, action, hook)` | une action d’un module feuille | `ModulesManager` | runner |
| `onAfterAction(hook)` | toute action | `ModulesManager` | runner, après l’action |

(`lib/api/ApiService.ts`)

`setBuiltinStageDefaults()` remplace les valeurs par défaut du stage builtin : fichier d’environnement, dossier des locales et valeurs par défaut de ses options (`lib/managers/30-StagesManager.ts`).

---

## Moment d’exécution

```mermaid
flowchart LR

subgraph setStage
S1[résolution du stage] --> S2[hook de stage]
end

subgraph setGlobals
G1[parsing des flags globaux] --> G2[hook globals]
end

subgraph setModules
M1[résolution module / action] --> M2[hook de module]
end

subgraph runner
R1[onBeforeAction] --> R2[hook d'action] --> R3[onAfterAction]
end

setStage --> setGlobals --> setModules --> setReady --> runner
```

| Hook | Exécuté | Avant lui | Après lui |
|---|---|---|---|
| stage | dans `StagesManager.resolve()`, après le chargement du fichier d’environnement et la validation interne de la langue | bootstrap figé | facts du stage figés, puis i18n résolue |
| globals | dans `GlobalsManager.resolve()`, après le parsing des flags globaux | stage et i18n figés | facts globals figés |
| module | dans `ModulesManager.resolve()`, après la résolution du module, de l’action, des flags et des arguments | globals figés | facts module figés, puis `setReady()` |
| before action | dans le runner | runtime complet figé | hook d’action |
| action | dans le runner | before action | after action |
| after action | dans le runner | hook d’action | fin du core |

(`lib/managers/30-StagesManager.ts`, `lib/managers/60-GlobalsManager.ts`, `lib/managers/70-ModulesManager.ts`)

Le hook de module s’exécute pendant la phase module, avant l’event `modulesReady`, et non juste avant l’action.

---

## Ce que reçoit chaque hook

| Hook | `options` | `args` | `runtime` | `tools` | `snapshot` | `live` |
|---|---|---|---|---|---|---|
| stage | options du stage (draft) | – | vue stage | stage | ✓ | – |
| globals | options globales (draft) | – | vue globals | complets | ✓ | – |
| module | flags du module (draft) | – | vue module | complets | ✓ | – |
| before action | – | – | runtime figé | complets | ✓ | ✓ |
| action | flags de l’action | ✓ | runtime figé | complets | ✓ | ✓ |
| after action | – | – | runtime figé | complets | ✓ | ✓ |

### `runtime` : vue du runtime

Construite par `RuntimeService` au moment du hook (`lib/services/RuntimeService.ts`) :

| Vue | Facts figés | Draft mutable | `app` |
|---|---|---|---|
| stage | bootstrap | stage | ✓ |
| globals | bootstrap, stage | globals | ✓ |
| module | bootstrap, stage, globals | module | ✓ |
| action | runtime complet (bootstrap, stage, i18n, globals, module, parser) | – | ✓ |

### `tools` : capacités

Construites par `ToolsService` (`lib/services/ToolsService.ts`) :

* **stage** : `signal.*` (trace, debug, info, warn, throw), `events.get`, `paths.resolve`
* **globals, module et action** (« complets ») : en plus, `message.*`, `outputs.set/unset/reset` (listeners de sortie), `i18n.text`, `i18n.description`, `console.*`

Le hook de stage n’a pas de messages : i18n n’est pas encore résolue (voir [LIFECYCLE](./LIFECYCLE.md)).

### `snapshot` : déclarations

Les déclarations du core en lecture : meta, settings, events, channels, stages, globals, modules (`lib/services/SnapshotService.ts`).

### `live` : events émis

La liste des events émis jusque-là (`lib/managers/70-ModulesManager.ts`).

---

## Ce qu’un hook peut modifier

* le **draft de sa phase** : `options` et la partie draft de `runtime`. C’est le draft du manager lui-même, transmis par référence (`lib/services/RuntimeService.ts`) ; ses modifications deviennent les facts de la phase.
  * exemple : le hook de stage peut changer `options.lang` ; i18n utilise ensuite cette langue
* l’état applicatif **`app`**, à tout moment : le core ne le fige jamais

Il ne peut pas modifier :

* les facts des phases terminées (figés)
* les déclarations (snapshot figé)
* le runtime pendant les hooks d’action (entièrement figé)

---

## Règles

* **Un hook par cible** : un nouvel enregistrement sur la même cible remplace le précédent.
* **Builtin avant custom** : pour un même stage ou un même module, le hook builtin est choisi en priorité (`lib/managers/30-StagesManager.ts`, `lib/managers/70-ModulesManager.ts`).
* **Actions builtin** : les actions de `help` et `version` sont enregistrées par le core lui-même à l’initialisation de `ModulesManager`.
* **Hook d’action obligatoire** : si l’action résolue n’a pas de hook, le runner émet l’event fatal `modulesMissingActionHook`.
* **Sous-modules** : les hooks de module et d’action s’adressent aux modules feuilles, par leur chemin pointé (`onModule("workspaces.exclusions", …)`). Un container n’a pas de hook.
* **Erreurs de parsing** : si le parser a relevé des avertissements, le runner arrête le runtime avec un event d’usage avant `onBeforeAction` : aucun hook d’action n’est exécuté.
* **Terminer depuis un hook** : `tools.signal.throw` ou `tools.message.throw` lève un event terminal (voir [LIFECYCLE](./LIFECYCLE.md#terminaison)).

---

## Évolutions futures

* `onPlugin()` : point d’extension prévu pour le futur système de plugins (`lib/api/ApiService.ts`)
