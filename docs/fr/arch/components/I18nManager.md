# 🧱 I18nManager

Les chemins de code cités sont relatifs à `projects/core/ts/`.

## Description

`I18nManager` choisit la **langue** de l’exécution, charge sa traduction et fournit les textes traduits : messages des events, descriptions des déclarations, textes du développeur (`lib/managers/40-I18nManager.ts`).

Il est exposé dans le contexte interne sous `ctx.i18n`.

Il :

* construit le dictionnaire source (anglais) à partir des déclarations
* résout la langue et charge son catalogue, dans la phase stage, appelé par `RuntimeManager`
* traduit à la demande, une fois résolu

---

## But

> traduire tout ce que le core et l’application affichent, avec une seule langue figée pour toute l’exécution, sans jamais échouer à l’affichage.

---

## Source de vérité : l’anglais déclaré

Le texte source est **l’anglais écrit dans les déclarations** de `CLI.init()`. Il n’y a pas de fichier `en.json` :

| Section | Contenu | Construite depuis |
|---|---|---|
| `events` | le `template` de chaque event de type message | `_resolveEventTranslations` |
| `declarations` | les `description` des channels, options de stage, globals et de leurs flags, modules, actions, options, sous-modules | `_resolveDescriptionsDeclarations` |
| `texts` | les textes du développeur (option `texts` de `CLI.init()`) | `_resolveTextTranslations` |

Clés de `declarations` : elles suivent l’arbre des déclarations.
Exemples:

* `globals.custom.profile.description`
* `globals.custom.profile.cli.profile.description`
* `modules.workspaces.actions.init.description`.

Un sous-module est rangé sous la branche `modules` de son container : `modules.workspaces.modules.exclusions.description`.

Un event message sans `template` est une erreur (event fatal `i18nInvalidCatalog`).

---

## Résolution de la langue

`resolve()` est appelé par `RuntimeManager._setI18n()`, dans `setStage()`, juste après le stage et avant l’initialisation du parser :

1. langue demandée : l’option `lang` du stage résolu (env `NODE_CLI_LANG`, défaut `"en"`). Vide : `"en"`
2. construction du dictionnaire source
3. langue `"en"` : le dictionnaire source est utilisé tel quel, sans lire de fichier
4. autre langue : chargement de `<localesDir>/<lang>.json`, avec le `localesDir` du stage (défaut `locales/`)
5. catalogue valide : il est utilisé
6. sinon : **repli sur l’anglais** source et warning `i18nFallbackUsed`, avec un code de raison
7. gel des facts (`lang`, `translations`)

`lang` dans les facts est la langue **réellement** utilisée : `"en"` après un repli.

---

## Format d’un catalogue

Un catalogue `<lang>.json` contient exactement les trois sections, chacune complète (`validateLocaleCatalog`, `lib/helpers/I18nHelpers.ts`) :

```json
{
  "events": { "<clé d’event>": "<message traduit, mêmes {placeholders}>" },
  "declarations": { "<chemin>.description": "<description traduite>" },
  "texts": { "<clé de texte>": "<texte traduit, mêmes {placeholders}>" }
}
```

Le catalogue est **tout ou rien** : la première erreur rejette tout le fichier et déclenche le repli. Codes de raison :

| Code | Cause |
|---|---|
| `invalid_language_code` | la langue ne respecte pas `lettres/chiffres`, séparés par `-` ou `_` |
| `missing_locales_dir` | le stage n’a pas de `localesDir` |
| `catalog_not_found`, `catalog_unreadable`, `invalid_catalog_json` | fichier absent, illisible ou JSON invalide |
| `invalid_catalog_shape` | pas exactement les sections `events`, `declarations`, `texts`, ou une section qui n’est pas un objet |
| `missing_translation_key` | une clé source manque |
| `unknown_translation_key` | une clé n’existe pas dans la source |
| `invalid_translation_value` | une valeur n’est pas une chaîne |
| `invalid_translation_placeholders` | les `{placeholders}` diffèrent de la source (sections `events` et `texts` seulement) |

Chaque application fournit donc un catalogue complet par langue, dans le `localesDir` de son stage.

---

## Traduction

Une fois résolu, le manager traduit par clé :

| Méthode | Utilisée par | Valeurs |
|---|---|---|
| `trEvent(key, { values })` | `EventsManager`, à l’émission d’un event message | oui |
| `trText(key, { values })` | outil `tools.i18n.text` | oui |
| `trDeclarations(key)` | outil `tools.i18n.description` (et l’aide builtin) | non |

* placeholders : `{nom}`, remplacés par `values` (`inject`, `lib/helpers/I18nHelpers.ts`). Un placeholder sans valeur reste tel quel dans le texte, sans event
* clé absente du dictionnaire : event fatal `i18nMissingTranslationKeys`. Les clés sont typées, donc ce cas ne vient que d’un appel non typé
* appel avant la résolution : event fatal `i18nMissingResolved`
* aucune traduction n’est disponible avant la phase i18n : le hook de stage n’a pas de messages (voir [HOOKING](../HOOKING.md))

---

## Relations

* **StagesManager** : fournit `lang` et `localesDir`
* **RuntimeManager** : appelle `resolve()` et range les facts i18n
* **EventsManager** : traduit les messages à l’émission
* **ToolsService** : expose `i18n.text` et `i18n.description` aux hooks, à partir de la phase globals

---

## Limitations actuelles

* l’i18n dépend du stage : aucune traduction n’existe avant la fin de la phase stage
* le catalogue est tout ou rien : une seule clé manquante fait perdre toute la langue (repli anglais)
* `tr()` existe mais n’est appelé nulle part (`lib/managers/40-I18nManager.ts`)
* `lib/data/locales/events.ts` (`BUILTIN_EN_EVENT_TRANSLATIONS`, repris dans `BUILTIN_TRANSLATIONS`) n’est utilisé nulle part : les textes source sont les `template` des events
* 7 events i18n sont déclarés mais jamais émis : `i18nMissingLang`, `i18nMissingBuiltinMessage`, `i18nTranslationsLoadFailed`, `i18nInvalidTranslationEntries`, `i18nUnknownTranslationKeys`, `i18nMissingResolvedTranslation`, `i18nMissingMessageValues` (`lib/data/events/I18nEvents.ts`), à traiter avec [CORE_STATES](../CORE_STATES.md)
