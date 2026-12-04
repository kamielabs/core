# Audit du runtime et de la refonte i18n

## Synthèse

Le runtime standard offre déjà le point d’intégration nécessaire. Il attend la résolution du stage, résout l’i18n, puis démarre le parser. La refonte peut utiliser cette frontière pour publier un catalogue immuable valable pour toute l’exécution. Les descriptions anglaises peuvent rester dans les déclarations de `CLI.init()`. Les traductions externes peuvent être associées aux identifiants canoniques de ces déclarations.

Le chantier en cours fournit une bonne partie du typage des clés. Le catalogue effectif, son chargement, le rendu des événements et la consommation des textes par les hooks et l’aide restent à raccorder. Le premier point à vérifier en exécution est la terminaison des événements, car une erreur de catalogue passerait par le même chemin.

Périmètre de la revue. Lecture du worktree courant, qui comporte des modifications préexistantes et des fichiers non suivis, avec comparaison ciblée du gestionnaire i18n à HEAD. Les constats reposent sur la lecture du code. Compilation, tests et build non exécutés dans cet audit documentaire.

## 1. Contrat d’exécution et points d’intégration

| Brique | Chemin observé | Conséquence pour l’i18n |
| --- | --- | --- |
| Bootstrap | Le moteur standard attend `setBootstrap()`. Le manager capture notamment une copie de `process.argv` et prépare les faits de démarrage. | L’accès aux chemins et les futures différences d’OS appartiennent à la couche d’environnement. Le format de catalogue peut rester indépendant de Node. |
| Stage | `setStage()` attend `StagesManager.resolve()`, enregistre le stage résolu, attend l’i18n puis initialise le parser. `stageReady` est émis après ces étapes. La définition builtin contient `default`, `.env`, `locales/` et `NODE_CLI_LANG` avec `en` par défaut. | Un stage résolu fournit une langue et une racine de catalogue. Faire de ce stage l’unique autorité pour la langue. La validation du stage exige une langue et un emplacement avant la résolution i18n. |
| Globals | `setGlobals()` attend le manager. Celui-ci résout les flags globaux via le parser et attend le hook global. | Les événements de parsing et de globals peuvent disposer de la langue fixée. Un global qui modifierait la langue pendant le parsing introduirait des sorties incohérentes dans une même exécution. |
| Modules | Le manager orchestre la sélection du module et de l’action et le parser avance par phases de flags, mots-clés et arguments. Le moteur attend `setReady()` puis le runner. | Les traductions doivent porter sur les données affichées. Les noms CLI, alias, flags, routes, valeurs et arguments restent des identifiants structurels. |

La règle gauche → droite porte sur la consommation des tokens et leur portée. Le catalogue peut être indexé avant le parsing à partir des déclarations. L’aide peut consulter ces index avec des arguments déjà collectés sans repositionner le curseur du parser principal. Toute localisation des descriptions doit conserver la relation entre la clé déclarative, la route canonique et le rendu d’usage.

La documentation décrit aussi un moteur FED. Le point d’intégration concret est dans le RuntimeManager, utilisé par les moteurs, ce qui évite d’ajouter une deuxième séquence i18n dans StandardEngine. Le cycle distingue la construction à `init()`, l’enregistrement des hooks, puis le runtime. Une source anglaise peut donc être recensée dès l’initialisation, alors que la locale active ne peut être choisie qu’après le stage.

Sources. [Cycle de vie](../docs/fr/arch/LIFECYCLE.md), [principes](../docs/fr/design/DESIGN_PRINCIPLES.md), [StandardEngine](../projects/core/ts/lib/engines/StandardEngine.ts), [RuntimeManager](../projects/core/ts/lib/managers/80-RuntimeManager.ts), [ParserManager](../projects/core/ts/lib/managers/50-ParserManager.ts), [stage builtin](../projects/core/ts/lib/data/20-StagesBuiltins.ts).

## 2. État du chantier i18n

| Surface | État constaté | Travail restant |
| --- | --- | --- |
| Déclarations | `CLI.init()` passe `options.texts` avec une assertion `FinalTexts`. La construction `buildTexts` est commentée. `BUILTIN_TEXTS` contient une entrée de travail. | Construire et valider les sources réellement disponibles. Une intersection de types ne fournit aucune entrée builtin à l’exécution. |
| Types | `CoreTranslationsShape` est une table plate chaîne → chaîne. Les types projettent des clés d’événement message, de texte métier et de description. | Aligner la projection TypeScript avec les clés effectivement collectées et exposer les types utiles par les exports publics. |
| Résolution | `I18nManager.resolve()` lit `stage.localesDir` puis publie uniquement `lang`. `init()` ne construit aucun index. | Raccorder lecture, validation, sélection du texte par clé et publication atomique du catalogue. |
| Consultation | `tr()` accepte une chaîne arbitraire et retourne une chaîne vide après vérification de phase. `_inject()` existe mais reste inutilisée. Son commentaire promet un diagnostic absent de l’implémentation. | Raccorder la consultation aux clés typées. Définir les règles d’interpolation et de diagnostic. |
| Formats | `I18nBuilder` emploie encore l’ancien modèle imbriqué par langue et les anciens symboles de messages. Les fichiers `en.ts` et `fr.ts` ont l’ancien format objet. `locales/events.ts` utilise un dictionnaire anglais plat de clés courtes. | Décider du format cible et des entrées historiques à migrer. Les incohérences de symboles et de format sont visibles par lecture, leur impact exact sur le typecheck reste à établir. |
| Hooks et sorties | Le chemin actif de dispatch passe par ChannelsManager, qui transmet `i18n.tr` aux sorties et au replay. | Raccorder le rendu d’événement à la clé effectivement disponible sur le payload. Donner aux hooks autorisés la consultation du texte métier, avec le type de clé correspondant. |

La projection des descriptions couvre les options de stage, les globals et leurs flags CLI, les modules et leurs options, les actions nommées et les conteneurs `defaultAction` et `singleAction`. Les flags globaux déclarés en tableau utilisent le flag long. Les options module/action utilisent la clé du dictionnaire. Deux cas à auditer avant de figer le format JSON. Les types de déclaration élargis peuvent masquer le caractère obligatoire de `description` et la projection des options de stage doit être comparée à l’imbrication effective sous chaque stage. Tester avec des déclarations concrètes avant de considérer l’union comme exhaustive.

Le diff historique de l’I18nManager décrit une résolution anglais de référence puis identifiant. Le RFC-0005 prescrit pour les événements la langue sélectionnée puis `event.name`, sans chaîne de langues. Le catalogue plat courant est indexé par des clés comme `parserUnknownModule`, tandis que la déclaration porte un nom comme `core.parser.unknown.module`. Ces trois états doivent être distingués. Pour les événements, la clé TypeScript d’émission et le nom public de l’événement ont des rôles distincts. Choisir une identité d’échange pour les catalogues et établir la conversion une fois. Le nom public est le candidat documenté par le RFC.

Sources. [CLI.init](../projects/core/ts/CLI.ts), [types i18n](../projects/core/ts/lib/types/20-I18nTypes.ts), [I18nManager](../projects/core/ts/lib/managers/40-I18nManager.ts), [I18nBuilder](../projects/core/ts/lib/builders/I18nBuilder.ts), [catalogue courant](../projects/core/ts/lib/data/locales/events.ts), [RFC-0005](../rfcs/RFC-0005-i18n-validation-and-fallback-strategy.md), [idée métadonnées](../ideas/idea-0001-static-metadata-i18n-layer.md).

## 3. Aide, version et sorties événementielles

**Aide.** Les handlers effectivement enregistrés par ModulesManager sont `helpAction()` et `versionAction()`. Les fichiers voisins `help.ts` et `version.ts` ne représentent pas ces chemins actifs. Les renderers d’aide consomment les descriptions du snapshot et contiennent des titres, usages, textes d’erreur et légendes en dur. Couvrir les deux familles. Les descriptions sont liées à leur déclaration, tandis que les titres, libellés et phrases propres au rendu sont des textes builtin. L’inventaire doit inclure l’aide générale, complète, les listes, les détails par portée et les erreurs de route. Les erreurs du parser fournissant un usage sont un autre parcours à valider, via les événements existants.

**Version.** Le handler actif lit les métadonnées du CLI et du core. Le nom du produit, les valeurs de version et le nom du paquet doivent rester littéraux. Les libellés « Version » et « Powered by » sont les éléments traduisibles. Préserver la sortie conditionnelle des champs optionnels.

**Matérialisation.** Deux intégrations sont possibles pour les descriptions. Une vue d’affichage résolue une fois préserve les chemins canoniques avec moins de travail au rendu. Une lookup par clé dans les renderers préserve directement la forme déclarative et limite les changements de snapshot, au prix de propager les chemins canoniques à chaque rendu. Je privilégie une vue d’affichage résolue si les snapshots publics doivent contenir les descriptions localisées. Si le snapshot est un contrat de données brutes, conserver ces données et fournir la vue séparément. Les index du parser doivent rester issus des déclarations canoniques.

**Événements.** `signal` transporte des détails et `message` peut transporter des valeurs d’interpolation. Le dispatch actif attend les canaux avant les éventuels listeners FED. Le replay reçoit également le traducteur. Un signal émis avant la résolution i18n et les diagnostics de chargement doivent rester affichables sans consultation du catalogue en cours de préparation. Rendre un texte statique dans l’aide ne nécessite aucune émission d’événement.

**Terminaison à vérifier en priorité.** Dans `01-EventsManager.ts`, les variantes terminales retournent l’appel à `_emit`, qui est asynchrone, via une assertion `as never`. ChannelsManager place le canal par défaut en dernier et prévoit la terminaison à la sortie. La signature seule ne garantit donc pas l’interruption immédiate du code appelant. Ce point préexistant affecte les erreurs de résolution i18n, la fiabilité du code de sortie et le risque de poursuite du flux. Le diagnostic du catalogue doit aussi éviter de rappeler récursivement un traducteur non prêt. Vérifier les gardes de profondeur et de répétition sur le chemin de dispatch actif, ainsi que l’isolation des exceptions des handlers de sortie.

Sources. [ModulesManager](../projects/core/ts/lib/managers/70-ModulesManager.ts), [helpAction](../projects/core/ts/lib/data/modules/helpAction.ts), [renderers](../projects/core/ts/lib/data/modules/help/renderers), [versionAction](../projects/core/ts/lib/data/modules/versionAction.ts), [EventsManager](../projects/core/ts/lib/managers/01-EventsManager.ts), [ChannelsManager](../projects/core/ts/lib/managers/00-ChannelsManager.ts), [RFC-0011](../rfcs/RFC-0011-runtime-event-delivery-tracking.md).

## 4. Contrat cible proposé pour les catalogues

1. Recenser à l’initialisation les déclarations et leur anglais. Garder les descriptions au point où module, action ou option sont déclarés. Garder les textes autonomes dans `texts`. Pour les événements, décider si l’anglais source reste dans un catalogue builtin dédié ou est attaché à la déclaration message. L’identité de l’événement reste indépendante du texte.
2. Utiliser un catalogue JSON externe par langue sous une racine explicite. Organiser les entrées par domaine ou prévoir des espaces réservés pour éviter une collision entre texte métier, description et événement. Fixer la résolution d’un chemin relatif à partir d’un fait explicite du runtime. L’ancrage exact de `localesDir` et la convention de nommage du fichier restent à décider.
3. Charger et valider la locale une fois après le stage, via un accès fichiers attendu. Vérifier l’objet JSON, le type chaîne des valeurs, les clés autorisées, les collisions d’identité et les paramètres interpolés. Définir si la chaîne vide signifie une entrée invalide ou une suppression volontaire. Les clés héritées du prototype ne doivent pas être considérées comme des entrées.
4. Publier ensemble la langue et les tables utilisables. Les consultations suivantes sont synchrones. Utiliser des interfaces typées par domaine et le même mécanisme d’interpolation. Exposer seulement les faits publiables dans les snapshots, et garder les tables et diagnostics internes si les consommateurs n’en ont pas besoin.
5. Générer hors runtime un catalogue anglais de référence à partir du même inventaire que celui utilisé pour valider les traductions. Un tri stable et une sortie reproductible permettent de comparer deux générations. Engager séparément le choix entre un catalogue unique par langue avec sections et des fichiers distincts pour builtin et application. Dans les deux cas, le RFC-0002 fournit la raison de garder la provenance et la protection des builtins explicites.

Politique de repli proposée. Pour les descriptions et textes autonomes, utiliser la traduction présente puis l’anglais déclaré. Une description facultative absente reste absente. Pour les événements, arbitrer explicitement entre la politique du RFC-0005 (identifiant si traduction manquante) et la continuité de sortie en anglais. Si l’anglais embarqué devient un repli des événements, documenter cette évolution du RFC. Traiter distinctement une locale optionnelle absente et un fichier présent mais invalide. Un fichier absent peut conduire à la source anglaise avec un diagnostic selon la configuration. Un fichier invalide mérite un diagnostic explicite avec son chemin. L’arrêt ou la poursuite est une décision de contrat à confirmer. Vérifier la cohérence des paramètres d’interpolation entre l’anglais et la locale chargée.

Le générateur doit consommer des déclarations, sans dépendre d’un appel CLI métier ou d’un stage applicatif. Les builtins peuvent rester livrés avec le paquet, tandis que le fichier généré pour l’application vit dans ses sources de traduction. Le chargement peut s’appuyer sur les providers existants pour Node. Une future cible web/app pourra fournir un catalogue déjà disponible en mémoire ou par un adaptateur distinct, tout en réutilisant la validation et la résolution pure. Aucun travail de portage n’est requis pour établir ce contrat.

Sources. [RFC-0002](../rfcs/RFC-0002-builtins-customs-merge-removal.md), [RFC-0005](../rfcs/RFC-0005-i18n-validation-and-fallback-strategy.md), [RFC chemins](../rfcs/RFC-0009-path-resolution-and-environment-var-expansion.md), [providers](../projects/core/ts/lib/providers).

## 5. Ordre de reprise et critères de validation

1. Fixer le contrat des identifiants, de l’anglais source, du repli et des erreurs de catalogue. Relever les formats encore accessibles à des consommateurs avant de supprimer les anciens symboles. Vérifier la terminaison des diagnostics et l’affichage des signaux émis avant i18n.
2. Relier l’inventaire des déclarations à la résolution après stage. Vérifier l’identité entre projections TS et extraction runtime pour un stage builtin et un stage custom, les descriptions optionnelles et chaque variante d’action.
3. Restaurer un parcours événementiel de bout en bout avec interpolation. Couvrir un événement avant résolution, un message de parsing, un message métier, un terminal et le replay. Tester que les niveaux, les codes et les règles de dispatch restent stables pour deux langues.
4. Raccorder les textes métier et les parcours actifs d’aide et de version. Vérifier la version avec et sans métadonnées optionnelles. À ligne de commande identique, comparer le module, l’action, les flags, les arguments et le code de sortie entre deux stages identiques hors locale. Comparer également les erreurs de parsing et les routes d’aide pour confirmer que seuls les textes changent.
5. Vérifier la génération JSON avec deux sorties identiques, puis charger le résultat par le chemin runtime normal. Couvrir un catalogue partiel, absent, illisible, mal formé, une clé inconnue et une collision builtin/custom. Vérifier les paramètres manquants et les traductions vides selon le contrat retenu.

Les suites d’intégration et les parcours `00004.help-module-routes-happy-1` et `00005.help-module-routes-errors-1` constituent des points de départ. Les sorties anglaises attendues dans `tests/lib/outputs.ts` permettent de vérifier la continuité du rendu. Compiler et vérifier les exports publics avant de prendre les commentaires de types pour un contrat distribué. La stratégie de tests privilégie des parcours réels du runtime.

Sources. [plan de tests](../docs/fr/testing/TEST_PLAN.md), [tests](../projects/core/tests), [exports publics](../projects/core/ts/publicTypes.ts), [suivi des exports](../known_issues/0003-public-export-types-missing.md).

## Décisions à arbitrer avant implémentation

- L’identité JSON des événements et la compatibilité des anciennes clés.
- L’emplacement de la source anglaise des événements et son rôle dans le repli.
- Le périmètre exact des métadonnées au-delà de `description`, notamment les hints qui mêlent syntaxe et texte d’interface.
- La provenance des catalogues, les droits de surcharge builtin et l’ancrage de `localesDir`.
- La politique pour les catalogues invalides, les clés inconnues, les valeurs vides et les paramètres incohérents.
- Le contrat des snapshots et l’accès aux textes métiers depuis les différents hooks.
