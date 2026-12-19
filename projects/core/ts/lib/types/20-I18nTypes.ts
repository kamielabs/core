import type {
	FinalChannels,
	FinalEvents,
	FinalGlobals,
	FinalModules,
	FinalStages,
	FinalTexts,
} from "@data";

import {
	CoreEventKind,
	CoreEventsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreChannelsShape,
} from "@types";

// -----------------------------------------------------
// TEXTS
// -----------------------------------------------------

/**
 * Application text declarations.
 *
 * Each key is a public business-text key and each value is its embedded
 * English source. Builtin and custom texts use the same flat shape.
 */
export type CoreTextsShape =
	Record<string, string>;

// -----------------------------------------------------
// INTERNAL TYPE HELPERS
// -----------------------------------------------------

/**
 * Extract string keys suitable for translation path construction.
 */
type StringKeyOf<T> =
	Extract<keyof T, string>;

/**
 * Produce one i18n key only when the declaration explicitly owns a string
 * description.
 *
 * This deliberately ignores optional `description` members inherited only
 * from a broad shape. Concrete declarations must retain their literal
 * structure through `as const satisfies ...`.
 */
type DescriptionI18nKey<
	TDeclaration,
	TPath extends string,
> =
	TDeclaration extends {
		readonly description: string;
	}
	? `${TPath}.description`
	: never;

/**
 * Project description keys from a dictionary of declarations.
 *
 * Each dictionary key becomes a canonical path segment.
 * Only entries explicitly declaring a description are included.
 */
type DictionaryDescriptionI18nKeys<
	TDictionary,
	TPath extends string,
> = {
	[K in StringKeyOf<TDictionary>]:
	DescriptionI18nKey<
		TDictionary[K],
		`${TPath}.${K}`
	>;
}[StringKeyOf<TDictionary>];

// -----------------------------------------------------
// EVENT KEYS
// -----------------------------------------------------

/**
 * Keys of every builtin or custom event that owns a translatable message.
 * Signal events are excluded by their discriminating `kind`.
 */
export type CoreEventI18nKey<
	TEvents extends CoreEventsShape,
> = {
	[K in StringKeyOf<FinalEvents<TEvents>>]:
	FinalEvents<TEvents>[K] extends {
		readonly kind: CoreEventKind.message;
	}
	? K
	: never;
}[StringKeyOf<FinalEvents<TEvents>>];

// -----------------------------------------------------
// BUSINESS TEXT KEYS
// -----------------------------------------------------

/**
 * Keys exposed to business hooks through the public text translator.
 *
 * This domain contains autonomous application texts only. It cannot address
 * event messages or Core-owned declarative descriptions.
 */
export type CoreTextI18nKey<
	TTexts extends CoreTextsShape,
> =
	StringKeyOf<FinalTexts<TTexts>>;

// -----------------------------------------------------
// CHANNEL DECLARATIVE KEYS
// -----------------------------------------------------

/**
 * Description keys for all builtin and custom channels.
 */
export type CoreChannelI18nKey<
	TChannels extends CoreChannelsShape,
> = DictionaryDescriptionI18nKeys<
	FinalChannels<TChannels>,
	"channels"
>;

// -----------------------------------------------------
// STAGE DECLARATIVE KEYS
// -----------------------------------------------------

/**
 * Project description keys for options declared by one stage.
 */
type StageOptionsI18nKeys<
	TStage,
	TStageName extends string,
> =
	TStage extends {
		readonly options: infer TOptions;
	}
	? DictionaryDescriptionI18nKeys<
		TOptions,
		`stages.${TStageName}.options`
	>
	: never;

/**
 * Description keys for options declared by builtin and custom stages.
 */
export type CoreStageI18nKey<
	TStages extends CoreStagesShape,
> = {
	[S in StringKeyOf<FinalStages<TStages>>]:
	StageOptionsI18nKeys<
		FinalStages<TStages>[S],
		S
	>;
}[StringKeyOf<FinalStages<TStages>>];

// -----------------------------------------------------
// GLOBAL DECLARATIVE KEYS
// -----------------------------------------------------

/**
 * Project the description key of one global CLI flag.
 *
 * Global CLI bindings are stored in arrays and have no stable dictionary
 * key. Their canonical long flag names are therefore used as path segments.
 */
type CLIFlagI18nKey<
	TFlag,
	TPath extends string,
> =
	TFlag extends {
		readonly long: infer TLong extends string;
		readonly description: string;
	}
	? `${TPath}.${TLong}.description`
	: never;

/**
 * Project description keys from either a single global CLI flag
 * or an array of global CLI flags.
 */
type CLIFlagsI18nKeys<
	TFlags,
	TPath extends string,
> =
	TFlags extends readonly unknown[]
	? CLIFlagI18nKey<TFlags[number], TPath>
	: CLIFlagI18nKey<TFlags, TPath>;

/**
 * Project the description of one global option and the descriptions
 * of its explicitly declared CLI bindings.
 */
type GlobalI18nKeys<
	TGlobal,
	TGroupName extends string,
	TGlobalName extends string,
> =
	| DescriptionI18nKey<
		TGlobal,
		`globals.${TGroupName}.${TGlobalName}`
	>
	| (
		TGlobal extends {
			readonly cli: infer TFlags;
		}
		? CLIFlagsI18nKeys<
			TFlags,
			`globals.${TGroupName}.${TGlobalName}.cli`
		>
		: never
	);

/**
 * Project all global option and CLI flag description keys
 * belonging to one global group.
 */
type GlobalGroupI18nKeys<
	TGroup,
	TGroupName extends string,
> = {
	[K in StringKeyOf<TGroup>]:
	GlobalI18nKeys<
		TGroup[K],
		TGroupName,
		K
	>;
}[StringKeyOf<TGroup>];

/**
 * Core-owned global declaration keys.
 *
 * This includes both the option description and every explicitly declared
 * CLI flag description within each global group.
 */
export type CoreGlobalI18nKey<
	TGlobals extends EffectiveGlobalsShape,
> = {
	[G in StringKeyOf<FinalGlobals<TGlobals>>]:
	GlobalGroupI18nKeys<
		FinalGlobals<TGlobals>[G],
		G
	>;
}[StringKeyOf<FinalGlobals<TGlobals>>];

// -----------------------------------------------------
// MODULE DECLARATIVE KEYS
// -----------------------------------------------------

/**
 * Project the description of one action and its declared options.
 *
 * Option dictionary keys are used as canonical path segments,
 * independently of their CLI flag names and aliases.
 */
type ActionI18nKeys<
	TAction,
	TPath extends string,
> =
	| DescriptionI18nKey<
		TAction,
		TPath
	>
	| (
		TAction extends {
			readonly options: infer TOptions;
		}
		? DictionaryDescriptionI18nKeys<
			TOptions,
			`${TPath}.options`
		>
		: never
	);

/**
 * Project action description keys within one declarative action branch.
 */
type ActionsContainerI18nKeys<
	TActions,
	TPath extends string,
> = {
	[A in StringKeyOf<TActions>]:
	ActionI18nKeys<
		TActions[A],
		`${TPath}.${A}`
	>;
}[StringKeyOf<TActions>];

/**
 * Project description keys for one module, its options,
 * its explicitly declared action branches and, for a
 * container, its sub-modules (under `<module>.modules.<name>`).
 */
type ModuleI18nKeys<
	TModule,
	TModuleName extends string,
> =
	| DescriptionI18nKey<
		TModule,
		`modules.${TModuleName}`
	>
	| (
		TModule extends {
			readonly options: infer TOptions;
		}
		? DictionaryDescriptionI18nKeys<
			TOptions,
			`modules.${TModuleName}.options`
		>
		: never
	)
	| (
		TModule extends {
			readonly actions: infer TActions;
		}
		? ActionsContainerI18nKeys<
			TActions,
			`modules.${TModuleName}.actions`
		>
		: never
	)
	| (
		TModule extends {
			readonly defaultAction: infer TDefaultAction;
		}
		? ActionsContainerI18nKeys<
			TDefaultAction,
			`modules.${TModuleName}.defaultAction`
		>
		: never
	)
	| (
		TModule extends {
			readonly singleAction: infer TSingleAction;
		}
		? ActionsContainerI18nKeys<
			TSingleAction,
			`modules.${TModuleName}.singleAction`
		>
		: never
	)
	| (
		TModule extends {
			readonly modules: infer TSubModules;
		}
		? {
			[S in StringKeyOf<TSubModules>]:
			ModuleI18nKeys<
				TSubModules[S],
				`${TModuleName}.modules.${S}`
			>;
		}[StringKeyOf<TSubModules>]
		: never
	);

/**
 * Core-owned module declaration keys.
 *
 * The projection preserves every supported module branch independently:
 * - module descriptions;
 * - module-option descriptions;
 * - named actions and their option descriptions;
 * - default actions and their option descriptions;
 * - single actions and their option descriptions, where declared.
 *
 * Only explicitly declared descriptions produce translation keys.
 */
export type CoreModuleI18nKey<
	TModules extends CoreModulesShape,
> = {
	[M in StringKeyOf<FinalModules<TModules>>]:
	ModuleI18nKeys<
		FinalModules<TModules>[M],
		M
	>;
}[StringKeyOf<FinalModules<TModules>>];

// -----------------------------------------------------
// DECLARATIVE KEY DOMAIN
// -----------------------------------------------------

/**
 * Complete description key domain for Core declarations.
 *
 * Used by trDeclarations() and exposed to developer
 * hooks through tools.i18n.description() after
 * internationalization resolution.
 */
export type CoreDeclarativeI18nKey<
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
> =
	| CoreChannelI18nKey<TChannels>
	| CoreStageI18nKey<TStages>
	| CoreGlobalI18nKey<TGlobals>
	| CoreModuleI18nKey<TModules>;

// -----------------------------------------------------
// DECLARATION SOURCES
// -----------------------------------------------------

/**
 * Final declaration dictionaries used as source material
 * for the translatable description catalog.
 *
 * Event and standalone text declarations are handled separately.
 */
export type CoreI18nDeclarations<
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
> = {
	channels: FinalChannels<TChannels>;
	stages: FinalStages<TStages>;
	globals: FinalGlobals<TGlobals>;
	modules: FinalModules<TModules>;
};

// -----------------------------------------------------
// TRANSLATION DICTIONARIES
// -----------------------------------------------------

/**
 * Flat translation dictionary indexed by canonical translation keys.
 */
export type CoreTranslationsShape =
	Record<string, string>;

/**
 * Translation dictionaries organized by semantic domain.
 *
 * Each domain uses canonical flat keys.
 * Dictionary lookups may return undefined for unknown keys.
 *
 * External catalog completeness is enforced during validation.
 */
export type I18nTranslations = {
	readonly events: Readonly<Partial<CoreTranslationsShape>>;
	readonly declarations: Readonly<Partial<CoreTranslationsShape>>;
	readonly texts: Readonly<Partial<CoreTranslationsShape>>;
};

// -----------------------------------------------------
// RUNTIME FACTS
// -----------------------------------------------------

/**
 * Immutable internationalization facts resolved once
 * for the current execution.
 *
 * The active language and translation catalogs remain
 * unchanged after resolution.
 */
export type RuntimeI18nFacts = {
	readonly lang: string;
	readonly translations: I18nTranslations;
};

// -----------------------------------------------------
// CATALOG VALIDATION
// -----------------------------------------------------

/**
 * Structured rejection of a locale catalog whose content
 * does not conform to the source translation dictionaries.
 *
 * Section and key provide diagnostic context when applicable.
 */
export type CatalogRejection = {
	ok: false;
	code:
	| "invalid_catalog_shape"
	| "missing_translation_key"
	| "unknown_translation_key"
	| "invalid_translation_value"
	| "invalid_translation_placeholders";
	section?: keyof I18nTranslations;
	key?: string;
};

/**
 * Result of validating a locale catalog against the source
 * translation dictionaries.
 */
export type LocaleCatalogValidation =
	| {
		ok: true;
		translations: I18nTranslations;
	}
	| CatalogRejection;

/**
 * Result of loading and validating an external locale catalog.
 *
 * Includes both catalog validation failures and failures
 * occurring before content validation.
 */
export type ExternalCatalogResult =
	| LocaleCatalogValidation
	| {
		ok: false;
		code:
		| "invalid_language_code"
		| "missing_locales_dir"
		| "catalog_not_found"
		| "catalog_unreadable"
		| "invalid_catalog_json";
		section?: never;
		key?: never;
	};
