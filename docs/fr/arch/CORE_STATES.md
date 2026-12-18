# Liste des états du core

## ⚠️ Statut du référentiel

Ce document définit le système de nommage et de structuration des états du core : les events et les CoreError.

⚠️ IMPORTANT :

* Les codes (`X00000`) ne sont **pas encore définitivement assignés**
* Les ranges définis sont **provisoires**
* Les associations event ↔ code sont **susceptibles de changer**
* Les events n’ont pas encore de code dans le code source : la colonne `code` de leur référentiel reste à `?????`

👉 La stabilisation complète sera effectuée dans :

* RFC-0001 (normalisation des codes et CoreError, statut : proposée, cible ≥ v0.2.0)

Les CoreError suivent la règle des deux régimes d’erreur décrite plus bas.

Ce document doit être considéré comme :
→ une **base de travail structurante**
→ et non un contrat final figé

Le fonctionnement interne des events (déclaration, émission, listeners) est décrit dans [EventsManager](./components/EventsManager.md) ; ce document n’en garde que les règles.

---

## Types d'events (kind)

Le `kind` ne dépend pas de l’origine de l’event : un event builtin comme un event custom peut être un `signal` ou un `message` (`lib/types/10-EventsTypes.ts`).

### signal

* Information technique
* Ne supporte pas l’i18n : pas de `template`
* Peut porter des `details` (liste de chaînes)

---

### message

* Texte traduisible : le `template` est **obligatoire**
* Peut porter des `values` (dictionnaire de chaînes), injectées dans la traduction
* Le texte traduit est calculé à l’émission (`_emit`, `lib/managers/01-EventsManager.ts`)

---

## Trigger (flow control)

Chaque event peut définir un flag `trigger`.

* `trigger: true` → l’event peut être utilisé par un engine en mode FED (Full Event Driven) pour piloter le flux d’exécution du runtime
* `trigger: false` ou absent → l’event n’est pas utilisé pour le contrôle de flow

---

### Règle fondamentale

Le contrôle du flow NE dépend PAS du `kind` (signal/message).

Un flow listener n’est appelé que si les trois conditions sont réunies (`_emit`, `lib/managers/01-EventsManager.ts`) :

* l’engine actif est `fed`
* l’event a `trigger: true`
* l’event n’est **pas terminal** (`error` ou `fatal`) : un event terminal ne pilote jamais le flow, même avec `trigger: true`

---

### Règle d’exécution

Un event avec `trigger: true` n’a d’effet que si un flow listener lui est attaché.

Aujourd’hui, seul `FedEngine` en enregistre, sur six events builtin : `runtimeInit`, `bootstrapReady`, `stageReady`, `globalsReady`, `modulesReady`, `runtimeReady` (`lib/engines/FedEngine.ts`).

Les hooks n’ont pas accès à `registerFlowListener` (`lib/services/ToolsService.ts`) : un `trigger: true` posé sur un event custom n’a donc aucun effet.

---

### ⚠️ IMPORTANT

Un event de type `message` peut également piloter le flow si `trigger: true` : `stageReady`, `globalsReady`, `modulesReady` et `runtimeReady` sont des messages.

Il ne doit pas être considéré uniquement comme un event d’affichage.

---

## Terminal Events (level)

Les events de niveau `error` et `fatal` sont des **TerminalEventsLevel**.

### Comportement

* Un event terminal n’est pas émis à l’endroit où il est levé : `throw()`, `signalThrow()` et `messageThrow()` lèvent une `CoreEventError` qui contient l’émission à faire (`lib/managers/01-EventsManager.ts`, `lib/helpers/CoreEventError.ts`)
* L’exception interrompt le flux en cours et remonte jusqu’à `cli.run()`, qui émet l’event puis termine le process avec le code de sortie 1 (`handleRuntimeError`, `CLI.ts`)
* Ce comportement est **indépendant** :

  * de `trigger`
  * du mode d’engine (std ou fed)

---

### Règle d’exécution

* Tant que l’exception remonte jusqu’à `cli.run()`, aucune étape du runtime ne s’exécute après la levée : seule l’émission de l’event terminal a lieu
* ⚠️ Limite du langage : une `CoreEventError` est une exception JavaScript ordinaire.
  * Un `try/catch` placé dans un hook, autour de `tools.signal.throw()`, de `tools.message.throw()` ou d’un outil qui lève un terminal, l’attrape :
  l’event n’est alors jamais émis, le process ne sort pas en code 1 et le runtime continue. Core ne détecte pas ce cas aujourd’hui
* Si cette émission échoue elle-même, le core bascule sur la CoreError `eventsFatalTerminalDispatch` (`CLI.ts`)

### Règle de contrat pour les hooks

* Un hook ne doit **pas** avaler une `CoreEventError`
* Si un `catch` générique est nécessaire, il doit relancer l’erreur quand `err.name === 'CoreEventError'` (le nom est fixé par le constructeur, `lib/helpers/CoreEventError.ts`)
* La classe `CoreEventError` n’est pas exportée par le point d’entrée public (`ts/index.ts` n’exporte que `CLI` et `publicTypes`) : un test `instanceof` n’est donc pas possible côté application

---

### Objectif

Garantir :

* une terminaison déterministe du runtime
* une cohérence globale du système d’exécution
* l’absence d’états incohérents après erreur critique

---

## 🔒 Deux régimes d’erreur

Le core a deux façons de signaler une erreur (voir [DESIGN_PRINCIPLES §9](../design/DESIGN_PRINCIPLES.md)).

### CoreError

Arrêt immédiat et synchrone (`CoreError.panic`, `lib/helpers/CoreError.ts`), utilisé **uniquement** lorsque le système d’events n’est pas utilisable :

* avant la création de `EventsManager`
* pendant la construction synchrone (`CLI.init()` et les builders, `lib/builders/*`)
* lorsque l’émission d’un event terminal échoue elle-même (`eventsFatalTerminalDispatch`)

Une CoreError est la seule erreur que le core reformate (code, nom, source, message, sans stack trace). Toute autre erreur suit la règle des erreurs non gérées, plus bas.

Exception en vigueur : `channelsInvalidListenerLevel` est levée pendant l’exécution, quand un hook enregistre un listener de sortie avec un niveau supérieur à `info` (`_registerOutputListener`, `lib/managers/00-ChannelsManager.ts`).

---

### Event terminal

Partout ailleurs, une anomalie fatale passe par le **système d’events** :

* elle lève un event `error` ou `fatal`
* le flux d’exécution s’interrompt (voir Terminal Events)

---

### Erreurs non gérées par le core

Une erreur qui n’est ni une CoreError ni une `CoreEventError` (bug, erreur levée par du code applicatif dans un hook, erreur brute d’une dépendance) n’est **ni filtrée ni reformatée** :

* `handleCoreError` (`CLI.ts`) la relance telle quelle, après avoir affiché une description contextuelle si l’appelant en fournit une
* en construction (`CLI.init()`), elle sort de façon synchrone ; en exécution (`cli.run()`), elle rejette la promesse de `run()` (`handleRuntimeError`, `CLI.ts`)
* sans `catch` côté application, Node affiche l’erreur complète avec sa stack trace et termine le process avec le code 1

But : ne jamais masquer une erreur que le core ne sait pas qualifier ; le développeur garde toute l’information de diagnostic.

---

## 🚨 Règle d’évolution

Un nouveau CoreError n’est légitime que dans l’un des cas du régime CoreError.

En dehors de ces cas :

→ il s’agit d’un **problème de design**

→ la résolution DOIT passer par une **RFC**

---

## Historique : ParserIssue

Les ParserIssue (anomalies de parsing accumulées puis interprétées) n’existent plus : RFC-0004 est implémentée.

Le parser émet directement des events `warning` (`lib/helpers/ParserHelpers.ts`).

Les erreurs d’usage sont des events `error` (`parserUsage*`), émis par le runner (`lib/managers/70-ModulesManager.ts`).

Il reste deux commentaires périmés qui citent encore les ParserIssue (`ParserHelpers.ts:10`, `50-ParserManager.ts:26`), à corriger lors de la passe JSDoc.

---

## Events Codes - Référentiel

* `X` correspond à l'une de ces lettres: `T`, `D`, `I`, `W`, `E`, `F`
* le code est unique malgré que la lettre puisse être differente entre deux codes:
  * `T00001` et `F00001` <- interdit.
  * `T00001` et `F00002` <- autorisé
* c'est le nombre sur 5 digits qui doit être unique et non le code complet.

⚠️ Cette règle sera strictement appliquée lors de l’implémentation finale (RFC-0001)

| code class        | scope                          |
|-------------------|--------------------------------|
| X00001->X00009    | CLI Core                       |
| X00010->X00049    | Core Internals                 |
| X00050->X00099    | Engine Internals               |
| X00100->X00199    | EventsManager Internals        |
| X00200->X00299    | Bootstrap Phase                |
| X00300->X00399    | Stages Phase                   |
| X00400->X00499    | I18n Phase                     |
| X00500->X00599    | Parser Phase                   |
| X00600->X00699    | Globals Phase                  |
| X00700->X00799    | Modules Phase                  |
| X00800->X00899    | Runtime Phase                  |
| X00900->X00999    | Plugins Phase                  |
| X01000->X99998    | User Defined Events            |
| X99999            | Unknown Event                  |

---

## Events Names — Règles

* Tous les events (y compris les CoreError) doivent commencer par `core.`
* Le namespace `^core\..*$` est réservé exclusivement au core
* Chaque event doit suivre un pattern déterministe et cohérent
* Le naming suit une logique formelle et non linguistique.
  * L’ordre est toujours :
    state → detail
    Ex:
    * duplicate.key
    * missing.file
    * not.found.module

---

### Format

```text
core.<context>.<state>[.detail]
```

---

### Définitions

* **context** : composant ou phase du runtime où se produit l’événement
  (bootstrap, stage, i18n, parser, globals, modules, runtime…)

* **state** : état ou action décrivant ce qui se produit
  (init, ready, missing, not_found, invalid, duplicate…)

* **detail** : précision optionnelle permettant de qualifier plus finement l’événement
  (file, message, keys…)

---

### Exemples

* `core.bootstrap.init`
* `core.bootstrap.ready`
* `core.stage.not.found`
* `core.stage.file.not.found`
* `core.i18n.missing.message`

---

### Les Contextes (CONTEXT)

* **cli** : cœur de la CLI (initialisation globale, instance, etc.)
* **events** : événements internes au `EventsManager` (validation, merge, etc.)
* **channels** : déclaration des channels et enregistrement des listeners de sortie (`ChannelsManager`)
* **bootstrap** : phase d’initialisation du core
* **stages**/**stage** : gestion des stages et gestion de la résolution d'un stage
* **i18n** : gestion des traductions internes
* **parser** : parsing de la CLI (`ParserManager`)
* **globals** : résolution des variables globales
* **modules/module/action** : gestion des modules et actions
* **plugins** : intégration des plugins
* **engine** . orchestration via les engines
* **runtime** : gestion globale du lifecycle via `RuntimeService`
* **unknown** : Cas non reconnu ou non géré par le système

---

### Les États (STATE)

> Si un état est suivi de `_<details>`, alors les détails sont obligatoires.

* **`init`** Début d’une phase ou initialisation d’un composant
* **`already.<details>`** Tentative de réexécution d’un état déjà atteint
* **`ready`** Fin réussie d’une phase ou d’un composant correctement initialisé
* **`hooking`** Exécution de hook d'une phase
* **`fallback.used`** Utilsation d'un fallback pour un composant donné
* **`conflict.<details>`** Élément en conflit avec une autre élément de la config ( ex: ENV STAGE VAR  = ENV GLOBAL VAR )
* **`missing.<details>`** Élément obligatoire absent (déclaration incomplète ou élément introuvable)
* **`unexpected.<details>`** Élément valide mais non attendu dans ce contexte
* **`duplicate.<details>`** Collision dans une structure à clés uniques
* **`invalid.<details>`** État global incohérent ou configuration invalide
* **`unknown.<details>`** Erreur ou objet/configuration impossible à classer (`_<DETAILS>` est optionnel)
* **`reserved.<details>`** Utilisation d’un espace réservé du core
* **`error.<details>`** Erreur non classifiée entraînant une interruption du flow (`_<DETAILS>` est optionnel)
* **`fatal.<details>`** Erreur critique non classifiée entraînant une interruption du flow (`_<DETAILS>` est optionnel)

> **error ou fatal** (même distinction que les niveaux `error` et `fatal`) :

* **fatal** : erreur qui ne peut pas être corrigée sans toucher au code, celui de l’application comme celui du core
* **error** : erreur d’utilisation du core, ou de l’application basée sur le core
* **`usage.<details>`** Erreur pendant le parsing qui affiche une aide d'utilisation contextuelle (`_<DETAILS>` est optionnel)

---

### Les Détails (DETAILS)

> Les DETAILS permettent de préciser le contexte exact de l’erreur ou de l’état.
> Ils sont utilisés en combinaison avec les états nécessitant une précision.

* **instance** Utilisé pour les informations autour de l'instance CLI
* **phase** Utilisé pour les erreurs de phase de parsing
* **env** Utilisé pour les ENV VAR dans 'stages' ou 'globals'
* **file** Utilisé pour les ressources fichiers (NOT_FOUND_FILE, MISSING_FILE)
* **prop** Utilisé pour les properties
* **key / keys** Utilisé pour les clés de dictionnaire (DUPLICATE_KEY, MISSING_KEYS)
* **builtin.message** Utilisé pour signaler qu'un message builtin est absent (cela ne doit jamais arriver en v stable)
* **namespace** Utilisé pour les conflits d’espace de nom (RESERVED_NAMESPACE)
* **draft / resolved** Utilisé pour les états internes de résolution des données
* **runner** Utilisé pour la résolution du runner dans le core
* **flag / flag.value / flag.in.scope** Utilisé pour le parsing CLI:
  * flag : flag inconnu ou invalide
  * flag.value : valeur manquante ou incorrecte
  * flag.in.scope : conflit dans un scope donné
* **short.group** Utilisé pour les erreurs liées aux groupes de flags courts
* **module / action** Utilisé pour les states liées aux modules et actions
* **action.hook** Utilisé pour les état liés à l'action
* **transition** Utilisé par le runtime service pour indiquer des erreurs de transition de phase du runtime
* **module.help** Utilisé pour les erreurs liées aux arguments du module builtin help
* **name** Utilisé pour les noms déclarés (event, channel, module)
* **lang** Utilisé pour l’option de langue d’un stage
* **default** Utilisé pour la valeur `default` d’une option (stage, global)
* **text** Utilisé pour les textes i18n
* **listener.level** Utilisé pour le niveau d’un listener de sortie
* **terminal.dispatch** Utilisé pour l’émission d’un event terminal
* **global.env / global.cli** Utilisé pour la variable d’environnement / le flag CLI de l’entrée globale d’un module
* **container** Utilisé pour les modules conteneurs (qui ne déclarent que des sous-modules)
* **depth** Utilisé pour la profondeur de l’arbre des modules
* **sub.module** Utilisé pour les sous-modules

---

### Notes

* Le naming doit rester **strictement cohérent** dans tout le core
* Aucun synonyme ne doit être introduit (ex : `success` ≠ `ready`)
* Les règles définies ici constituent un **contrat stable** du système

---

## Les noms de clé dans le dictionnaire — Events Keys

Les clés utilisées dans les dictionnaires d’events sont la représentation **interne et programmatique** des events.

Elles doivent être :

* simples à écrire
* cohérentes avec les noms d’events
* sans bruit inutile (pas de préfixe système)

---

### Format

```text
camelCase
```

---

### Règles

* Les clés doivent être écrites en **camelCase**
* Elles ne doivent **pas** contenir de `.`
* Elles ne doivent **pas** contenir le préfixe `core.`
* Elles doivent représenter la même information que le nom de l’event, sans le namespace

---

### Correspondance avec les noms d’events

Chaque clé doit être une **projection directe** du nom d’event associé.

#### Exemple

| Key                | Event Name                |
| ------------------ | ------------------------- |
| bootstrapInit      | core.bootstrap.init       |
| bootstrapReady     | core.bootstrap.ready      |
| stageNotFound      | core.stage.not.found      |
| stageFileNotFound  | core.stage.file.not.found |
| i18nMissingMessage | core.i18n.missing.message |

---

### Structure logique

Les clés suivent la même logique que les noms d’events :

```text
<context><State><Detail?>
```

* **context** : composant ou phase (bootstrap, stage, i18n…)
* **state** : état ou action (init, ready, missing, hooking…)
* **detail** : précision optionnelle (File, Message, Keys…)

---

### Bonnes pratiques

* Utiliser des noms courts mais explicites
* Respecter strictement la correspondance avec les noms d’events
* Éviter toute ambiguïté ou abréviation non standard
* Ne pas introduire de synonymes (ex : `done` au lieu de `ready`)

---

### Objectif

Les clés doivent permettre :

* une utilisation simple côté code (`events.bootstrapInit`)
* une correspondance immédiate avec le système d’events
* une cohérence globale entre code et référentiel

Elles constituent un **alias ergonomique** du nom d’event complet.

---

## CoreError — Référentiel

Source de vérité : le registre `_coreErrors` de `lib/helpers/CoreError.ts` (26 entrées). Ce tableau en est la copie exacte : clé, nom, code et source déclarée sont repris tels quels.

* **source déclarée** : le champ `source` du registre, affiché par `CoreError.panic`
* **levée par** : l’endroit réel du code qui lève l’erreur (fichier:ligne, sous `projects/core/ts/`)
* **régime** : le cas de la règle des deux régimes qui justifie la CoreError (voir « Deux régimes d’erreur ») :
  * `construction` (`CLI.init()` et builders, avant `EventsManager`), `dispatch terminal`, `exception` (exception en vigueur pendant l’exécution), `repli`

| key | name | code | source déclarée | levée par | régime | quand |
|-----|------|------|-----------------|-----------|--------|-------|
| cliDuplicateInstance | core.cli.duplicate.instance | F00001 | CLI.init | `CLI.ts:401` | construction | une seconde instance est créée dans le même module chargé |
| eventsReservedNamespace | core.events.reserved.namespace | F00100 | Builders.buildEvents | `lib/builders/EventsBuilder.ts:157` | construction | un event custom utilise le namespace réservé `core.` |
| eventsInvalidKey | core.events.invalid.key | F00101 | Builders.buildEvents | `lib/builders/EventsBuilder.ts:104`,`:133` | construction | la clé d’un event (builtin ou custom) ne correspond pas à son nom |
| eventsDuplicateKey | core.events.duplicate.key | F00102 | Builders.buildEvents | `lib/builders/EventsBuilder.ts:141` | construction | une clé d’event custom existe déjà |
| eventsDuplicateName | core.events.duplicate.name | F00103 | Builders.buildEvents | `lib/builders/EventsBuilder.ts:149` | construction | un nom d’event custom existe déjà |
| channelsDuplicateName | core.channels.duplicate.name | F00104 | Builders.buildChannels | `lib/builders/ChannelsBuilder.ts:65` | construction | un nom de channel custom existe déjà |
| eventsFatalTerminalDispatch | core.events.fatal.terminal.dispatch | F00105 | CLI.handleRuntimeError | `CLI.ts:363` (dans `handleRuntimeError`) | dispatch terminal | l’émission d’un event terminal échoue elle-même |
| channelsInvalidListenerLevel | core.channels.invalid.listener.level | F00106 | ChannelsManager._registerOutputListener | `lib/managers/00-ChannelsManager.ts:184` | exception | un listener de sortie est enregistré avec un niveau supérieur à `info` |
| stagesDuplicateFile | core.stages.duplicate.file | F00300 | Builders.buildStages | `lib/builders/StagesBuilder.ts:136` | construction | un stage redéclare l’option builtin `file` |
| stagesDuplicateProp | core.stages.duplicate.prop | F00301 | Builders.buildStages | `lib/builders/StagesBuilder.ts:148` | construction | une option de stage existe déjà dans les options builtin |
| stagesMissingFile | core.stages.missing.file | F00302 | Builders.buildStages | `lib/builders/StagesBuilder.ts:179` | construction | un stage custom ne déclare pas `file` |
| stagesMissingLang | core.stages.missing.lang | F00303 | Builders.buildStages | `lib/builders/StagesBuilder.ts:192` | construction | un stage custom ne déclare pas l’option `lang` |
| stagesInvalidDefault | core.stages.invalid.default | F00304 | Builders.buildStages | `lib/builders/StagesBuilder.ts:114` | construction | le `default` d’une option de stage n’est ni chaîne, ni nombre, ni booléen |
| i18nDuplicateText | core.i18n.duplicate.text | F00401 | Builders.buildTexts | `lib/builders/TextsBuilder.ts:10` | construction | un texte custom existe déjà comme texte builtin |
| globalsReservedNamespace | core.globals.reserved.namespace | F00600 | Builders.buildGlobals | `lib/builders/GlobalsBuilder.ts:110` | construction | un groupe de globals custom utilise un nom réservé |
| globalsMissingEnv | core.globals.missing.env | F00601 | Builders.buildGlobals | `lib/builders/GlobalsBuilder.ts:124` | construction | un global custom ne déclare pas de variable d’environnement |
| globalsInvalidDefault | core.globals.invalid.default | F00602 | Builders.buildGlobals | `lib/builders/GlobalsBuilder.ts:133` | construction | le `default` d’un global n’est ni chaîne, ni nombre, ni booléen |
| modulesReservedNamespace | core.modules.reserved.namespace | F00700 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:73` | construction | un module custom porte le nom d’un module builtin |
| modulesUnexpectedGlobalEnv | core.modules.unexpected.global.env | F00701 | Builders.buildGlobals | `lib/builders/GlobalsBuilder.ts:55` | construction | l’entrée globale d’un module déclare une variable d’environnement |
| modulesMissingGlobalCli | core.modules.missing.global.cli | F00702 | Builders.buildGlobals | `lib/builders/GlobalsBuilder.ts:62` | construction | l’entrée globale d’un module ne déclare pas de flag CLI |
| modulesInvalidName | core.modules.invalid.name | F00703 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:158` | construction | un nom ou un alias de module (ou de sous-module) est vide ou contient `.` |
| modulesInvalidContainer | core.modules.invalid.container | F00704 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:209`,`:217` | construction | un module conteneur déclare autre chose que des sous-modules, ou n’en déclare aucun |
| modulesInvalidDepth | core.modules.invalid.depth | F00705 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:224` | construction | des sous-modules sont déclarés au-delà de la profondeur maximale |
| modulesInvalidSubModule | core.modules.invalid.sub.module | F00706 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:196` | construction | un sous-module déclare une entrée globale ou une action unique |
| modulesDuplicateName | core.modules.duplicate.name | F00707 | Builders.buildModules | `lib/builders/ModulesBuilder.ts:165` | construction | un nom ou un alias de module est déjà pris par un module du même niveau |
| unknownError | core.unknown.error | F99999 | unknown | aucun appel direct | repli | utilisé par le constructeur de `CoreError` quand la clé reçue est inconnue |

---

## Events - Référentiel

Source de vérité : les déclarations builtin de `lib/data/events/*Events.ts` (94 events). Ces tableaux en sont la copie exacte : clé, nom, level, kind, phase, scope et trigger sont repris tels quels.

* **code** : pas encore de code dans le code source ; la lettre suit le level (`T` trace, `D` debug, `I` info, `W` warning, `E` error, `F` fatal), le nombre attend RFC-0001
* **trigger** : `oui` si la déclaration porte `trigger: true`, sinon `—`
* **émis par** : les endroits réels du code qui émettent ou lèvent l’event (fichier:ligne, sous `projects/core/ts/`)
* **payload** :
  * message : les `values` attendues par le `template` (placeholders `{…}`)
  * signal : `details` si l’émission en fournit, sinon `—`
* **statut** : `émis`, ou `jamais émis` quand aucun code ne l’émet

### Bootstrap (`lib/data/events/BootstrapEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| bootstrapAlreadyResolved | core.bootstrap.already.resolved | F????? | fatal | signal | bootstrap | app | — | `lib/managers/20-BootstrapManager.ts:83` | — | émis |
| bootstrapMissingResolved | core.bootstrap.missing.resolved | F????? | fatal | signal | bootstrap | app | — | `lib/managers/20-BootstrapManager.ts:91` | — | émis |
| bootstrapInit | core.bootstrap.init | T????? | trace | signal | bootstrap | core | — | `lib/managers/80-RuntimeManager.ts:301` | — | émis |
| bootstrapReady | core.bootstrap.ready | T????? | trace | signal | bootstrap | core | oui | `lib/managers/80-RuntimeManager.ts:305` | — | émis |

### Stages (`lib/data/events/StagesEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| stagesMissingDraft | core.stages.missing.draft | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:205` | — | émis |
| stagesAlreadyResolved | core.stages.already.resolved | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:189` | — | émis |
| stagesMissingResolved | core.stages.missing.resolved | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:215` | — | émis |
| stageInit | core.stage.init | T????? | trace | signal | stage | core | — | `lib/managers/80-RuntimeManager.ts:320` | — | émis |
| stageHooking | core.stage.hooking | T????? | trace | signal | stage | core | — | `lib/managers/30-StagesManager.ts:558` | — | émis |
| stageReady | core.stage.ready | T????? | trace | message | stage | core | oui | `lib/managers/80-RuntimeManager.ts:337` | values: `stage` | émis |
| stageDuplicateEnv | core.stage.duplicate.env | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:249` | details | émis |
| stageMissing | core.stage.missing | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:502`,`:512` | details | émis |
| stageMissingFile | core.stage.missing.file | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:523` | details | émis |
| stageMissingLocalesDir | core.stage.missing.locales.dir | F????? | fatal | signal | stage | app | — | aucun | — | jamais émis |
| stageMissingLang | core.stage.missing.lang | F????? | fatal | signal | stage | app | — | `lib/managers/30-StagesManager.ts:463` | details | émis |
| stageMissingWorkingDir | core.stage.missing.working.dir | F????? | fatal | signal | stage | app | — | aucun | — | jamais émis (code commenté) |
| stageOptionInvalidType | core.stage.option.invalid.type | E????? | error | signal | stage | app | — | `lib/managers/30-StagesManager.ts:324` | details | émis |
| stageOptionInvalidFileType | core.stage.option.invalid.file.type | W????? | warning | signal | stage | app | — | `lib/managers/30-StagesManager.ts:312` | details | émis |

### I18n (`lib/data/events/I18nEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| i18nAlreadyResolved | core.i18n.already.resolved | F????? | fatal | signal | i18n | core | — | `lib/managers/40-I18nManager.ts:125`,`:307` | — | émis |
| i18nMissingResolved | core.i18n.missing.resolved | F????? | fatal | signal | i18n | core | — | `lib/managers/40-I18nManager.ts:298`,`:382`,`:399`,`:432` | — | émis |
| i18nInit | core.i18n.init | T????? | trace | signal | i18n | core | — | `lib/managers/80-RuntimeManager.ts:362` | — | émis |
| i18nReady | core.i18n.ready | T????? | trace | signal | i18n | core | — | `lib/managers/80-RuntimeManager.ts:367` | — | émis |
| i18nInvalidCatalog | core.i18n.invalid.catalog | F????? | fatal | signal | i18n | app | — | `lib/managers/40-I18nManager.ts:200` | details | émis |
| i18nMissingLang | core.i18n.missing.lang | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nMissingBuiltinMessage | core.i18n.missing.builtin.message | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nTranslationsLoadFailed | core.i18n.translations.load.failed | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nInvalidTranslationEntries | core.i18n.invalid.translation.entries | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nMissingTranslationKeys | core.i18n.missing.translation.keys | F????? | fatal | signal | i18n | app | — | `lib/managers/40-I18nManager.ts:387`,`:405`,`:439` | details | émis |
| i18nUnknownTranslationKeys | core.i18n.unknown.translation.keys | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nMissingResolvedTranslation | core.i18n.missing.resolved.translation | F????? | fatal | signal | i18n | app | — | aucun | — | jamais émis |
| i18nMissingMessageValues | core.i18n.missing.message.values | W????? | warning | signal | i18n | app | — | aucun | — | jamais émis |
| i18nFallbackUsed | core.i18n.fallback.used | W????? | warning | signal | i18n | app | — | `lib/managers/40-I18nManager.ts:157` | details | émis |

### Parser (`lib/data/events/ParserEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| parserMissingDraft | core.parser.missing.draft | F????? | fatal | signal | parser | app | — | `lib/managers/50-ParserManager.ts:177` | — | émis |
| parserMissingResolved | core.parser.missing.resolved | F????? | fatal | signal | parser | app | — | `lib/managers/50-ParserManager.ts:211` | — | émis |
| parserInit | core.parser.init | T????? | trace | message | parser | core | — | `lib/managers/80-RuntimeManager.ts:349` | — | émis |
| parserInvalidPhase | core.parser.invalid.phase | F????? | fatal | message | parser | app | — | `lib/managers/50-ParserManager.ts:284`,`:341`,`:397`,`:713` | values: `currentPhase`, `method`, `neededPhase` | émis |
| parserUnknownGlobalFlag | core.parser.unknown.global.flag | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:129`,`:208`,`:234`,`:274`,`:319` | values: `flag` | émis |
| parserUnknownModuleFlag | core.parser.unknown.module.flag | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:132`,`:211`,`:237`,`:277`,`:322` | values: `flag` | émis |
| parserUnknownActionFlag | core.parser.unknown.action.flag | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:135`,`:214`,`:240`,`:280`,`:325` | values: `flag` | émis |
| parserDuplicateFlag | core.parser.duplicate.flag | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:429` | values: `flag`, `opt`, `scope` | émis |
| parserMissingFlagValue | core.parser.missing.flag.value | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:149`,`:294`,`:343` | values: `flag` | émis |
| parserUnexpectedFlagValue | core.parser.unexpected.flag.value | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:153`,`:255`,`:354` | values: `flag` | émis |
| parserInvalidShortGroup | core.parser.invalid.short.group | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:337` | values: `flag` | émis |
| parserMissingModule | core.parser.missing.module | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:565` | — | émis |
| parserMissingAction | core.parser.missing.action | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:567` | values: `module` | émis |
| parserUnknownModule | core.parser.unknown.module | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:574` | values: `module` | émis |
| parserMissingSubModule | core.parser.missing.sub.module | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:566` | values: `module` | émis |
| parserUnknownSubModule | core.parser.unknown.sub.module | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:575` | values: `module`, `subModule` | émis |
| parserUnknownAction | core.parser.unknown.action | W????? | warning | message | parser | app | — | `lib/helpers/ParserHelpers.ts:576` | values: `action`, `module` | émis |
| parserUsageSingle | core.parser.usage.single | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:916` | values: `helpCli` | émis |
| parserUsageModular | core.parser.usage.modular | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:916` | — | émis |
| parserUsageAllModules | core.parser.usage.all.modules | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:920` | — | émis |
| parserUsageModule | core.parser.usage.module | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:921`,`:923` | values: `helpCli`, `module` | émis |
| parserUsageAction | core.parser.usage.action | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:924` | values: `action`, `helpCli`, `module` | émis |
| parserUsageGlobalFlag | core.parser.usage.global.flag | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:933` | — | émis |
| parserUsageModuleFlag | core.parser.usage.module.flag | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:934`,`:936` | values: `action`, `flag`, `helpCli`, `module` | émis |
| parserUsageActionFlag | core.parser.usage.action.flag | E????? | error | message | parser | app | — | `lib/managers/70-ModulesManager.ts:937` | — | émis |
| parserReady | core.parser.ready | T????? | trace | message | parser | core | — | `lib/managers/80-RuntimeManager.ts:423` | — | émis |

### Globals (`lib/data/events/GlobalsEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| globalsMissingDraft | core.globals.missing.draft | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:195` | — | émis |
| globalsAlreadyResolved | core.globals.already.resolved | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:177` | — | émis |
| globalsMissingResolved | core.globals.missing.resolved | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:206` | — | émis |
| globalsDuplicateEnv | core.globals.duplicate.env | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:310` | details | émis |
| globalsConflictEnv | core.globals.conflict.env | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:708` | details | émis |
| globalsDuplicateFlag | core.globals.duplicate.flag | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:541`,`:559`,`:580`,`:597` | details | émis |
| globalsInvalidChoices | core.globals.invalid.choices | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:391`,`:402` | details | émis |
| globalsInvalidPreset | core.globals.invalid.preset | F????? | fatal | signal | globals | app | — | `lib/managers/60-GlobalsManager.ts:408` | details | émis |
| globalsInvalidType | core.globals.invalid.type | E????? | error | message | globals | app | — | `lib/managers/60-GlobalsManager.ts:479` | values: `expected`, `option`, `source`, `value` | émis |
| globalsInvalidValue | core.globals.invalid.value | E????? | error | message | globals | app | — | `lib/managers/60-GlobalsManager.ts:482` | values: `allowed`, `option`, `source`, `value` | émis |
| globalsInvalidFileType | core.globals.invalid.file.type | W????? | warning | message | globals | app | — | `lib/managers/60-GlobalsManager.ts:501` | values: `expected`, `option`, `source`, `value` | émis |
| globalsInvalidFileValue | core.globals.invalid.file.value | W????? | warning | message | globals | app | — | `lib/managers/60-GlobalsManager.ts:503` | values: `allowed`, `option`, `source`, `value` | émis |
| globalsInit | core.globals.init | T????? | trace | message | globals | core | — | `lib/managers/80-RuntimeManager.ts:381` | — | émis |
| globalsHooking | core.globals.hooking | T????? | trace | message | globals | core | — | `lib/managers/60-GlobalsManager.ts:256` | — | émis |
| globalsReady | core.globals.ready | T????? | trace | message | globals | core | oui | `lib/managers/80-RuntimeManager.ts:385` | — | émis |

### Modules (`lib/data/events/ModulesEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| modulesMissingDraft | core.modules.missing.draft | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:283` | — | émis |
| modulesAlreadyResolved | core.modules.already.resolved | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:301` | — | émis |
| modulesMissingResolved | core.modules.missing.resolved | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:316` | — | émis |
| modulesConflictModule | core.modules.conflict.module | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:375` | details | émis |
| modulesConflictAction | core.modules.conflict.action | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:488` | details | émis |
| moduleDuplicateFlag | core.module.duplicate.flag | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:579`,`:596`,`:608` | details | émis |
| actionDuplicateFlag | core.action.duplicate.flag | F????? | fatal | signal | modules | app | — | `lib/managers/70-ModulesManager.ts:654`,`:667`,`:680` | details | émis |
| modulesInit | core.modules.init | T????? | trace | message | modules | core | — | `lib/managers/80-RuntimeManager.ts:406` | — | émis |
| modulesHooking | core.modules.hooking | T????? | trace | message | modules | core | — | `lib/managers/70-ModulesManager.ts:1101` | — | émis |
| modulesReady | core.modules.ready | T????? | trace | message | modules | core | oui | `lib/managers/80-RuntimeManager.ts:410` | — | émis |
| modulesMissingActionHook | core.modules.missing.action.hook | F????? | fatal | message | modules | core | — | `lib/managers/70-ModulesManager.ts:977` | values: `action`, `module` | émis |

### Runtime (`lib/data/events/RuntimeEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| runtimeMissingDraft | core.runtime.missing.draft | F????? | fatal | signal | runtime | app | — | `lib/managers/80-RuntimeManager.ts:256` | — | émis |
| runtimeAlreadyResolved | core.runtime.already.resolved | F????? | fatal | signal | runtime | app | — | `lib/managers/80-RuntimeManager.ts:245` | — | émis |
| runtimeMissingResolved | core.runtime.missing.resolved | F????? | fatal | signal | runtime | app | — | `lib/managers/80-RuntimeManager.ts:221`,`:267` | details | émis |
| runtimeInvalidTransition | core.runtime.invalid.transition | F????? | fatal | signal | runtime | app | — | `lib/managers/80-RuntimeManager.ts:180` | details | émis |
| runtimeMissingEvent | core.runtime.missing.event | F????? | fatal | signal | runtime | app | — | `lib/managers/01-EventsManager.ts:547` | details | émis |
| runtimeInit | core.runtime.init | T????? | trace | signal | runtime | core | oui | `lib/managers/80-RuntimeManager.ts:287` | — | émis |
| runtimeErrorModuleHelp | core.runtime.error.module.help | E????? | error | message | runtime | app | — | aucun | values: `helpCli` | jamais émis |
| runtimeReady | core.runtime.ready | T????? | trace | message | runtime | core | oui | `lib/managers/80-RuntimeManager.ts:434` | — | émis |

### Engines (`lib/data/events/EngineEvents.ts`)

| key | name | code | level | kind | phase | scope | trigger | émis par | payload | statut |
|-----|------|------|-------|------|-------|-------|---------|----------|---------|--------|
| engineUnknown | core.engine.unknown | F????? | fatal | signal | runtime | app | — | `lib/managers/99-EnginesManager.ts:136` | — | émis |
| engineUnknownRunner | core.engine.unknown.runner | F????? | fatal | signal | runtime | app | — | `lib/managers/99-EnginesManager.ts:122` | — | émis |

### Constats sur les events (à traiter)

* **jamais émis** (10) :
  * `i18nMissingLang`
  * `i18nMissingBuiltinMessage`
  * `i18nTranslationsLoadFailed`
  * `i18nInvalidTranslationEntries`
  * `i18nUnknownTranslationKeys`
  * `i18nMissingResolvedTranslation`
  * `i18nMissingMessageValues`
  * `runtimeErrorModuleHelp`
  * `stageMissingLocalesDir`
  * `stageMissingWorkingDir`
  les 7 events i18n sont les reliques déjà relevées (E6) ; `stageMissingWorkingDir` n’est émis que dans du code commenté (`lib/managers/30-StagesManager.ts:470`)
* **level à revoir selon la règle error / fatal** :
  * `stageMissing` est `fatal`, alors que le stage est choisi par l’utilisateur (variable d’environnement `_NODE_CLI_STAGE`, `lib/managers/30-StagesManager.ts:493`) et qu’un stage inconnu se corrige sans toucher au code : c’est une erreur d’utilisation, donc `error`
